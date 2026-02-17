import { useState, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { Camera, Upload, X, Image, Send, RefreshCw } from "lucide-react";

interface PaperHomeworkUploadProps {
  homework: {
    id: string;
    title: string;
    subject: string;
    description: string;
    max_marks: number;
  };
  studentId: string;
  open: boolean;
  onClose: () => void;
  onSubmitted: () => void;
}

export default function PaperHomeworkUpload({
  homework,
  studentId,
  open,
  onClose,
  onSubmitted,
}: PaperHomeworkUploadProps) {
  const [images, setImages] = useState<{ file: File; preview: string }[]>([]);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  const MAX_IMAGES = 5;

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    addFiles(files);
    e.target.value = "";
  };

  const addFiles = (files: File[]) => {
    const remaining = MAX_IMAGES - images.length;
    if (remaining <= 0) {
      toast.error(`Maximum ${MAX_IMAGES} images allowed`);
      return;
    }

    const validFiles = files.slice(0, remaining).filter((f) => {
      if (!f.type.startsWith("image/")) {
        toast.error(`${f.name} is not an image`);
        return false;
      }
      if (f.size > 5 * 1024 * 1024) {
        toast.error(`${f.name} is too large (max 5MB)`);
        return false;
      }
      return true;
    });

    const newImages = validFiles.map((file) => ({
      file,
      preview: URL.createObjectURL(file),
    }));

    setImages((prev) => [...prev, ...newImages]);
  };

  const removeImage = (index: number) => {
    setImages((prev) => {
      const updated = [...prev];
      URL.revokeObjectURL(updated[index].preview);
      updated.splice(index, 1);
      return updated;
    });
  };

  const handleSubmit = async () => {
    if (images.length === 0) {
      toast.error("Please upload at least one image of your homework");
      return;
    }

    setUploading(true);
    try {
      // Upload all images to storage
      const uploadedUrls: string[] = [];

      for (let i = 0; i < images.length; i++) {
        const file = images[i].file;
        const ext = file.name.split(".").pop() || "jpg";
        const path = `${studentId}/${homework.id}/${Date.now()}-${i}.${ext}`;

        const { error: uploadError } = await supabase.storage
          .from("homework-papers")
          .upload(path, file, { contentType: file.type });

        if (uploadError) throw uploadError;
        uploadedUrls.push(path);
      }

      // Create submission record
      const { data: subData, error: subError } = await supabase
        .from("homework_submissions")
        .insert({
          homework_id: homework.id,
          student_id: studentId,
          submission_type: "paper_upload",
          paper_image_urls: uploadedUrls,
          submitted_at: new Date().toISOString(),
        })
        .select()
        .single();

      if (subError) {
        if (subError.code === "23505") {
          toast.error("You've already submitted this homework");
        } else {
          throw subError;
        }
        return;
      }

      toast.success("Paper homework uploaded! AI grading will start shortly.");

      // Trigger AI grading
      supabase.functions
        .invoke("grade-homework", { body: { submission_id: subData.id } })
        .then(({ data }) => {
          if (data?.grade !== undefined) {
            toast.success(`AI graded: ${data.grade}/${data.max_marks}`);
          }
        })
        .catch(() => {});

      // Cleanup previews
      images.forEach((img) => URL.revokeObjectURL(img.preview));
      setImages([]);
      onSubmitted();
    } catch (err: any) {
      toast.error(err.message || "Failed to upload homework");
    } finally {
      setUploading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Upload Paper Homework</DialogTitle>
          <DialogDescription>
            {homework.title} — Take photos or upload images of your completed homework (max {MAX_IMAGES} images)
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {/* Upload buttons */}
          <div className="flex gap-2">
            <Button
              variant="outline"
              onClick={() => cameraInputRef.current?.click()}
              disabled={images.length >= MAX_IMAGES}
            >
              <Camera className="h-4 w-4 mr-2" /> Take Photo
            </Button>
            <Button
              variant="outline"
              onClick={() => fileInputRef.current?.click()}
              disabled={images.length >= MAX_IMAGES}
            >
              <Upload className="h-4 w-4 mr-2" /> Upload Image
            </Button>
            <input
              ref={cameraInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              className="hidden"
              onChange={handleFileSelect}
            />
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              multiple
              className="hidden"
              onChange={handleFileSelect}
            />
          </div>

          {/* Image previews */}
          {images.length > 0 ? (
            <div className="grid grid-cols-2 gap-2">
              {images.map((img, i) => (
                <Card key={i} className="relative overflow-hidden">
                  <img
                    src={img.preview}
                    alt={`Page ${i + 1}`}
                    className="w-full h-32 object-cover"
                  />
                  <Button
                    variant="destructive"
                    size="icon"
                    className="absolute top-1 right-1 h-6 w-6"
                    onClick={() => removeImage(i)}
                  >
                    <X className="h-3 w-3" />
                  </Button>
                  <div className="absolute bottom-1 left-1">
                    <Badge variant="secondary" className="text-xs">
                      Page {i + 1}
                    </Badge>
                  </div>
                </Card>
              ))}
            </div>
          ) : (
            <div className="border-2 border-dashed rounded-lg p-8 text-center text-muted-foreground">
              <Image className="h-8 w-8 mx-auto mb-2 opacity-50" />
              <p className="text-sm">No images yet. Take a photo or upload your paper homework.</p>
            </div>
          )}

          <p className="text-xs text-muted-foreground">
            {images.length}/{MAX_IMAGES} images • AI will read and grade your handwritten work
          </p>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={handleSubmit} disabled={uploading || images.length === 0}>
            {uploading ? (
              <RefreshCw className="h-4 w-4 animate-spin mr-2" />
            ) : (
              <Send className="h-4 w-4 mr-2" />
            )}
            Submit
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

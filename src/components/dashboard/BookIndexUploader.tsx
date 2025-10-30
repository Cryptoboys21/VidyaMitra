import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Upload, Camera, Loader2, CheckCircle2, AlertCircle } from "lucide-react";
import { toast } from "sonner";

interface BookIndexUploaderProps {
  onUploadComplete: () => void;
}

export default function BookIndexUploader({ onUploadComplete }: BookIndexUploaderProps) {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string>("");
  const [subject, setSubject] = useState<string>("");
  const [gradeLevel, setGradeLevel] = useState<string>("");
  const [uploading, setUploading] = useState(false);
  const [extracting, setExtracting] = useState(false);
  const [extractedData, setExtractedData] = useState<any>(null);
  const [extractionError, setExtractionError] = useState<string>("");

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 10 * 1024 * 1024) {
      toast.error("File too large. Maximum size is 10MB");
      return;
    }

    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const handleUpload = async () => {
    if (!selectedFile || !subject || !gradeLevel) {
      toast.error("Please fill all fields and select an image");
      return;
    }

    setUploading(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      // Upload image to storage
      const fileExt = selectedFile.name.split('.').pop();
      const fileName = `${user.id}/${Date.now()}.${fileExt}`;
      
      const { error: uploadError, data: uploadData } = await supabase.storage
        .from('textbook-indices')
        .upload(fileName, selectedFile);

      if (uploadError) throw uploadError;

      // Get public URL
      const { data: { publicUrl } } = supabase.storage
        .from('textbook-indices')
        .getPublicUrl(fileName);

      // Create textbook index record
      const { data: textbookIndex, error: insertError } = await supabase
        .from('textbook_indices')
        .insert({
          student_id: user.id,
          subject,
          grade_level: gradeLevel,
          image_url: publicUrl,
          processing_status: 'pending'
        })
        .select()
        .single();

      if (insertError) throw insertError;

      toast.success("Image uploaded! Processing...");
      setUploading(false);
      setExtracting(true);
      setExtractionError("");

      // Call extraction function
      const { data: extractResult, error: extractError } = await supabase.functions.invoke('extract-book-index', {
        body: { 
          textbookIndexId: textbookIndex.id,
          imageUrl: publicUrl
        }
      });

      if (extractError) {
        console.error('Extraction error:', extractError);
        setExtractionError(extractError.message || "Failed to extract chapters. Please try again with a clearer image.");
        toast.error("Extraction failed. Please try again.");
        setExtracting(false);
        return;
      }

      setExtractedData(extractResult.extracted);
      toast.success("Chapters extracted successfully!");
      setExtracting(false);
      
      // Wait a moment then notify completion
      setTimeout(() => {
        onUploadComplete();
      }, 2000);

    } catch (error: any) {
      console.error('Upload error:', error);
      const errorMessage = error.message || "Failed to upload textbook";
      setExtractionError(errorMessage);
      toast.error(errorMessage);
      setUploading(false);
      setExtracting(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Upload className="w-5 h-5" />
          Upload Your Textbook Index
        </CardTitle>
        <CardDescription>
          Upload a photo of your textbook's table of contents to get a personalized learning plan
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="subject">Subject</Label>
          <Select value={subject} onValueChange={setSubject}>
            <SelectTrigger>
              <SelectValue placeholder="Select subject" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="Math">Mathematics</SelectItem>
              <SelectItem value="Physics">Physics</SelectItem>
              <SelectItem value="Chemistry">Chemistry</SelectItem>
              <SelectItem value="Biology">Biology</SelectItem>
              <SelectItem value="Computer Science">Computer Science</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="grade">Grade Level</Label>
          <Select value={gradeLevel} onValueChange={setGradeLevel}>
            <SelectTrigger>
              <SelectValue placeholder="Select grade" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="9">Grade 9</SelectItem>
              <SelectItem value="10">Grade 10</SelectItem>
              <SelectItem value="11">Grade 11</SelectItem>
              <SelectItem value="12">Grade 12</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="file-upload">Textbook Index Page</Label>
          <div className="flex items-center gap-2">
            <Input
              id="file-upload"
              type="file"
              accept="image/*,.pdf"
              onChange={handleFileSelect}
              disabled={uploading || extracting}
            />
            <Button
              variant="outline"
              size="icon"
              onClick={() => document.getElementById('file-upload')?.click()}
              disabled={uploading || extracting}
            >
              <Camera className="w-4 h-4" />
            </Button>
          </div>
        </div>

        {previewUrl && (
          <div className="border rounded-lg p-4">
            <img 
              src={previewUrl} 
              alt="Preview" 
              className="w-full max-h-64 object-contain rounded"
            />
          </div>
        )}

        {extractedData && (
          <div className="bg-success/10 border border-success rounded-lg p-4 space-y-2">
            <div className="flex items-center gap-2 text-success">
              <CheckCircle2 className="w-5 h-5" />
              <span className="font-semibold">Extraction Complete!</span>
            </div>
            <p className="text-sm">
              Found {extractedData.chapters?.length || 0} chapters from "{extractedData.book_title}"
            </p>
          </div>
        )}

        {extractionError && (
          <div className="bg-destructive/10 border border-destructive rounded-lg p-4 space-y-2">
            <div className="flex items-center gap-2 text-destructive">
              <AlertCircle className="w-5 h-5" />
              <span className="font-semibold">Extraction Failed</span>
            </div>
            <p className="text-sm">{extractionError}</p>
            <Button 
              variant="outline" 
              size="sm"
              onClick={() => {
                setExtractionError("");
                setSelectedFile(null);
                setPreviewUrl("");
              }}
            >
              Try Again with Different Image
            </Button>
          </div>
        )}

        <Button 
          onClick={handleUpload} 
          disabled={!selectedFile || !subject || !gradeLevel || uploading || extracting}
          className="w-full"
        >
          {uploading && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
          {extracting && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
          {extracting ? "Extracting Chapters..." : uploading ? "Uploading..." : "Upload & Extract"}
        </Button>
      </CardContent>
    </Card>
  );
}
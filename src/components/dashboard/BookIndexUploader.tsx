import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Upload, Camera, Loader2, CheckCircle2, AlertCircle } from "lucide-react";
import { toast } from "sonner";
import { useTranslation } from '@/hooks/useTranslation';

interface BookIndexUploaderProps {
  onUploadComplete: () => void;
}

export default function BookIndexUploader({ onUploadComplete }: BookIndexUploaderProps) {
  const { t } = useTranslation();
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
        
        let errorMessage = "Failed to extract chapters. Please try again with a clearer image.";
        if (extractError.message?.includes('429')) {
          errorMessage = "Too many extraction requests. Please wait a moment and try again.";
        } else if (extractError.message?.includes('402')) {
          errorMessage = "AI service quota exceeded. Please contact support to add credits.";
        } else if (extractError.message?.includes('timeout')) {
          errorMessage = "Extraction timed out. Please try with a smaller or clearer image.";
        } else if (extractError.message?.includes('format')) {
          errorMessage = "Image format not supported. Please use JPG, PNG, or PDF.";
        }
        
        setExtractionError(errorMessage);
        toast.error(errorMessage);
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
      
      let errorMessage = "Failed to upload textbook";
      if (error.message?.includes('size') || error.message?.includes('quota')) {
        errorMessage = "Storage limit reached. Please contact support or delete old files.";
      } else if (error.message?.includes('network') || error.message?.includes('fetch')) {
        errorMessage = "Network error during upload. Please check your connection and try again.";
      } else if (error.message?.includes('authenticated')) {
        errorMessage = "Session expired. Please log in again.";
      } else if (error.message) {
        errorMessage = error.message;
      }
      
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
          {t('dashboard.uploadTextbook')}
        </CardTitle>
        <CardDescription>
          {t('dashboard.uploadTextbookDesc')}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="subject">{t('dashboard.subject')}</Label>
          <Select value={subject} onValueChange={setSubject}>
            <SelectTrigger>
              <SelectValue placeholder={t('dashboard.selectSubject')} />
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
          <Label htmlFor="grade">{t('dashboard.gradeLevel')}</Label>
          <Select value={gradeLevel} onValueChange={setGradeLevel}>
            <SelectTrigger>
              <SelectValue placeholder={t('dashboard.selectGrade')} />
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
          <Label htmlFor="file-upload">{t('dashboard.textbookIndexPage')}</Label>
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
              <span className="font-semibold">{t('dashboard.extractionComplete')}</span>
            </div>
            <p className="text-sm">
              {t('dashboard.foundChapters').replace('{count}', extractedData.chapters?.length || 0).replace('{title}', extractedData.book_title)}
            </p>
          </div>
        )}

        {extractionError && (
          <div className="bg-destructive/10 border border-destructive rounded-lg p-4 space-y-2">
            <div className="flex items-center gap-2 text-destructive">
              <AlertCircle className="w-5 h-5" />
              <span className="font-semibold">{t('dashboard.extractionFailed')}</span>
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
              {t('dashboard.tryAgainDifferentImage')}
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
          {extracting ? t('dashboard.extractingChapters') : uploading ? t('dashboard.uploading') : t('dashboard.uploadExtract')}
        </Button>
      </CardContent>
    </Card>
  );
}
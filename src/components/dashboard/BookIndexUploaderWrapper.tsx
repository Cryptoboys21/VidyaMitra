import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Upload, Loader2, CheckCircle2, AlertCircle, BookOpen } from "lucide-react";
import { toast } from "sonner";

interface BookIndexUploaderWrapperProps {
  onUploadComplete: (textbookIndexId: string, subject: string, chapters: any[]) => void;
  onClose: () => void;
}

const subjectOptions = [
  'Math', 'Physics', 'Chemistry', 'Biology', 'English', 'Hindi',
  'History', 'Geography', 'Economics', 'Computer Science', 
  'Accountancy', 'Business Studies', 'Social Science',
  'Environmental Studies', 'General Knowledge', 'Art Concepts'
];

const gradeLevelOptions = [
  { value: '1', label: 'Grade 1' },
  { value: '2', label: 'Grade 2' },
  { value: '3', label: 'Grade 3' },
  { value: '4', label: 'Grade 4' },
  { value: '5', label: 'Grade 5' },
  { value: '6', label: 'Grade 6' },
  { value: '7', label: 'Grade 7' },
  { value: '8', label: 'Grade 8' },
  { value: '9', label: 'Grade 9' },
  { value: '10', label: 'Grade 10' },
  { value: '11', label: 'Grade 11' },
  { value: '12', label: 'Grade 12' },
  { value: 'college', label: 'College' },
  { value: 'professional', label: 'Professional' },
];

export default function BookIndexUploaderWrapper({ onUploadComplete, onClose }: BookIndexUploaderWrapperProps) {
  const [step, setStep] = useState(1); // 1: Details, 2: Upload, 3: Processing
  const [subject, setSubject] = useState<string>("");
  const [gradeLevel, setGradeLevel] = useState<string>("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string>("");
  const [uploading, setUploading] = useState(false);
  const [extracting, setExtracting] = useState(false);
  const [extractedData, setExtractedData] = useState<any>(null);
  const [extractionError, setExtractionError] = useState<string>("");
  const [textbookIndexId, setTextbookIndexId] = useState<string>("");

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 10 * 1024 * 1024) {
      toast.error("File size must be less than 10MB");
      return;
    }

    if (!file.type.startsWith('image/')) {
      toast.error("Please select an image file");
      return;
    }

    setSelectedFile(file);
    const reader = new FileReader();
    reader.onloadend = () => {
      setPreviewUrl(reader.result as string);
    };
    reader.readAsDataURL(file);
  };

  const handleUpload = async () => {
    if (!selectedFile || !subject || !gradeLevel) {
      toast.error("Please fill all required fields");
      return;
    }

    try {
      setUploading(true);
      setExtractionError("");
      setStep(3);

      // Get session
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        toast.error("Please log in to upload");
        return;
      }

      // Upload image to storage
      const fileExt = selectedFile.name.split('.').pop();
      const fileName = `${session.user.id}/${Date.now()}.${fileExt}`;

      const { data: uploadData, error: uploadError } = await supabase.storage
        .from('textbook-indices')
        .upload(fileName, selectedFile);

      if (uploadError) throw uploadError;

      // Get public URL
      const { data: urlData } = supabase.storage
        .from('textbook-indices')
        .getPublicUrl(fileName);

      // Create textbook_indices record
      const { data: textbookData, error: textbookError } = await supabase
        .from('textbook_indices')
        .insert({
          student_id: session.user.id,
          subject: subject,
          grade_level: gradeLevel,
          image_url: urlData.publicUrl,
          processing_status: 'processing'
        })
        .select()
        .single();

      if (textbookError) throw textbookError;

      setTextbookIndexId(textbookData.id);
      setUploading(false);
      setExtracting(true);

      // Call edge function to extract book index
      const { data: extractData, error: extractError } = await supabase.functions.invoke('extract-book-index', {
        body: {
          textbookIndexId: textbookData.id,
          imageUrl: urlData.publicUrl,
          subject: subject,
          gradeLevel: gradeLevel
        }
      });

      if (extractError) throw extractError;

      if (!extractData.success) {
        throw new Error(extractData.error || 'Extraction failed');
      }

      // Get updated textbook with extracted chapters
      const { data: updatedTextbook, error: fetchError } = await supabase
        .from('textbook_indices')
        .select('extracted_chapters')
        .eq('id', textbookData.id)
        .single();

      if (fetchError) throw fetchError;

      const chapters = updatedTextbook?.extracted_chapters || extractData.chapters || [];
      setExtractedData({ chapters });
      setExtracting(false);

      toast.success("Textbook index extracted successfully!");
      onUploadComplete(textbookData.id, subject, Array.isArray(chapters) ? chapters : []);

    } catch (error: any) {
      console.error('Upload error:', error);
      setExtractionError(error.message || "Failed to process textbook");
      setUploading(false);
      setExtracting(false);
      toast.error(error.message || "Failed to upload textbook");
    }
  };

  const handleNextStep = () => {
    if (step === 1 && subject && gradeLevel) {
      setStep(2);
    }
  };

  return (
    <Card className="border-0 shadow-none">
      <CardContent className="p-0 space-y-6">
        {/* Step 1: Subject & Grade Selection */}
        {step === 1 && (
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="subject">Subject</Label>
              <Select value={subject} onValueChange={setSubject}>
                <SelectTrigger>
                  <SelectValue placeholder="Select subject" />
                </SelectTrigger>
                <SelectContent>
                  {subjectOptions.map((s) => (
                    <SelectItem key={s} value={s}>{s}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="gradeLevel">Grade Level</Label>
              <Select value={gradeLevel} onValueChange={setGradeLevel}>
                <SelectTrigger>
                  <SelectValue placeholder="Select grade" />
                </SelectTrigger>
                <SelectContent>
                  {gradeLevelOptions.map((g) => (
                    <SelectItem key={g.value} value={g.value}>{g.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <Button 
              className="w-full" 
              onClick={handleNextStep}
              disabled={!subject || !gradeLevel}
            >
              Continue
            </Button>
          </div>
        )}

        {/* Step 2: File Upload */}
        {step === 2 && (
          <div className="space-y-4">
            <div className="flex items-center gap-2 mb-4">
              <BookOpen className="h-5 w-5 text-primary" />
              <span className="font-medium">{subject} - Grade {gradeLevel}</span>
            </div>

            <div className="space-y-2">
              <Label>Upload Textbook Index Page</Label>
              <p className="text-sm text-muted-foreground">
                Take a clear photo of your textbook's table of contents / index page
              </p>
              
              <div className="border-2 border-dashed rounded-lg p-6 text-center hover:border-primary/50 transition-colors">
                <Input
                  type="file"
                  accept="image/*"
                  onChange={handleFileSelect}
                  className="hidden"
                  id="textbook-upload"
                />
                <label htmlFor="textbook-upload" className="cursor-pointer">
                  {previewUrl ? (
                    <div className="space-y-2">
                      <img 
                        src={previewUrl} 
                        alt="Preview" 
                        className="max-h-48 mx-auto rounded-lg object-contain"
                      />
                      <p className="text-sm text-muted-foreground">Click to change</p>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      <Upload className="h-8 w-8 mx-auto text-muted-foreground" />
                      <p className="text-sm text-muted-foreground">
                        Click to upload or drag and drop
                      </p>
                      <p className="text-xs text-muted-foreground">
                        PNG, JPG up to 10MB
                      </p>
                    </div>
                  )}
                </label>
              </div>
            </div>

            <div className="flex gap-2">
              <Button variant="outline" onClick={() => setStep(1)} className="flex-1">
                Back
              </Button>
              <Button 
                onClick={handleUpload} 
                disabled={!selectedFile || uploading}
                className="flex-1"
              >
                Upload & Extract
              </Button>
            </div>
          </div>
        )}

        {/* Step 3: Processing */}
        {step === 3 && (
          <div className="space-y-4 text-center py-8">
            {(uploading || extracting) && !extractionError && (
              <>
                <Loader2 className="h-12 w-12 animate-spin mx-auto text-primary" />
                <p className="font-medium">
                  {uploading ? "Uploading image..." : "Extracting chapters..."}
                </p>
                <p className="text-sm text-muted-foreground">
                  This may take a minute. Please wait...
                </p>
              </>
            )}

            {extractionError && (
              <Alert variant="destructive">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>
                  {extractionError}
                  <Button 
                    variant="link" 
                    className="p-0 h-auto ml-2" 
                    onClick={() => {
                      setStep(2);
                      setExtractionError("");
                    }}
                  >
                    Try again
                  </Button>
                </AlertDescription>
              </Alert>
            )}

            {extractedData && !extractionError && (
              <>
                <CheckCircle2 className="h-12 w-12 text-green-500 mx-auto" />
                <p className="font-medium">Extraction Complete!</p>
                <p className="text-sm text-muted-foreground">
                  Found {extractedData.chapters?.length || 0} chapters
                </p>
              </>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

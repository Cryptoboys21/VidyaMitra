import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Upload, Loader2, CheckCircle2, AlertCircle, BookOpen, GraduationCap, Sparkles } from "lucide-react";
import { toast } from "sonner";

interface BookIndexUploaderWrapperProps {
  onUploadComplete: (textbookIndexId: string, subject: string, chapters: any[]) => void;
  onReferenceSelected?: (referenceId: string, subject: string, chapters: any[]) => void;
  onClose: () => void;
}

interface StudentProfile {
  grade: string | number | null;
  board: string | null;
  state: string | null;
  education_level: string | null;
}

interface ReferenceTextbook {
  id: string;
  subject: string;
  book_title: string;
  publisher: string | null;
  total_chapters: number;
  topics_count: number;
  has_topics: boolean;
  ai_tutor_function: string | null;
}

export default function BookIndexUploaderWrapper({ 
  onUploadComplete, 
  onReferenceSelected,
  onClose 
}: BookIndexUploaderWrapperProps) {
  // Steps: 1: Subject Selection, 2: Upload Image, 3: Magic Processing
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState<StudentProfile | null>(null);
  const [availableReferences, setAvailableReferences] = useState<ReferenceTextbook[]>([]);
  
  const [selectedSubject, setSelectedSubject] = useState<string>("");
  const [selectedReference, setSelectedReference] = useState<ReferenceTextbook | null>(null);
  
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string>("");
  const [uploading, setUploading] = useState(false);
  const [extractionProgress, setExtractionProgress] = useState(0);
  const [extractedData, setExtractedData] = useState<any>(null);
  const [extractionError, setExtractionError] = useState<string>("");

  useEffect(() => {
    fetchProfileAndReferences();
  }, []);

  const fetchProfileAndReferences = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase.functions.invoke('get-available-references');
      
      if (error) throw error;
      
      if (data.success) {
        setProfile(data.student);
        setAvailableReferences(data.availableReferences || []);
      }
    } catch (error: any) {
      console.error('Error fetching references:', error);
      toast.error("Failed to load available textbooks");
    } finally {
      setLoading(false);
    }
  };

  const handleSubjectSelect = (value: string) => {
    setSelectedSubject(value);
    const reference = availableReferences.find(r => r.subject === value);
    setSelectedReference(reference || null);
    setStep(2); // Go to upload step
  };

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
    if (!selectedFile || !selectedSubject) {
      toast.error("Please select a file");
      return;
    }

    try {
      setUploading(true);
      setExtractionError("");
      setStep(3);
      setExtractionProgress(10);

      // Get session
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        toast.error("Please log in to upload");
        setStep(2);
        setUploading(false);
        return;
      }

      // Upload image to storage
      const fileExt = selectedFile.name.split('.').pop();
      const fileName = `${session.user.id}/${Date.now()}.${fileExt}`;

      setExtractionProgress(25);

      const { error: uploadError } = await supabase.storage
        .from('textbook-indices')
        .upload(fileName, selectedFile);

      if (uploadError) throw uploadError;

      setExtractionProgress(40);

      // Call magic-index-upload function (uses admin reference, not actual extraction)
      const { data, error } = await supabase.functions.invoke('magic-index-upload', {
        body: {
          subject: selectedSubject,
          imagePath: fileName
        }
      });

      setExtractionProgress(85);

      if (error) throw error;

      if (!data.success) {
        throw new Error(data.error || 'Failed to process textbook');
      }

      setExtractionProgress(100);
      
      const chapters = data.extracted?.chapters || [];
      setExtractedData({
        book_title: data.extracted?.book_title,
        chapters: chapters,
        total_chapters: data.extracted?.total_chapters
      });

      toast.success("Textbook index extracted successfully!");
      
      // Notify parent
      onUploadComplete(data.textbookIndexId, selectedSubject, Array.isArray(chapters) ? chapters : []);

    } catch (error: any) {
      console.error('Upload error:', error);
      setExtractionError(error.message || "Failed to process textbook");
      setUploading(false);
      toast.error(error.message || "Failed to upload textbook");
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  // No subjects available
  if (availableReferences.length === 0) {
    return (
      <Card className="border-0 shadow-none">
        <CardContent className="p-0 space-y-6">
          {profile && (
            <div className="flex items-center gap-3 p-3 bg-muted/50 rounded-lg">
              <GraduationCap className="h-5 w-5 text-primary" />
              <div className="flex-1">
                <p className="font-medium">Grade {profile.grade}</p>
                <p className="text-sm text-muted-foreground">{profile.board || 'CBSE'}</p>
              </div>
            </div>
          )}
          
          <Alert>
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>
              No textbooks available for Grade {profile?.grade} ({profile?.board}) yet.
              We're adding new subjects regularly. Please check back soon!
            </AlertDescription>
          </Alert>

          <Button variant="outline" onClick={onClose} className="w-full">
            Close
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="border-0 shadow-none">
      <CardContent className="p-0 space-y-6">
        {/* Profile Info Card */}
        {profile && (
          <div className="flex items-center gap-3 p-3 bg-muted/50 rounded-lg">
            <GraduationCap className="h-5 w-5 text-primary" />
            <div className="flex-1">
              <p className="font-medium">Grade {profile.grade}</p>
              <p className="text-sm text-muted-foreground">{profile.board || 'CBSE'}</p>
            </div>
          </div>
        )}

        {/* Step 1: Subject Selection */}
        {step === 1 && (
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="subject">Select Subject</Label>
              <Select value={selectedSubject} onValueChange={handleSubjectSelect}>
                <SelectTrigger>
                  <SelectValue placeholder="Choose a subject" />
                </SelectTrigger>
                <SelectContent>
                  {availableReferences.map((ref) => (
                    <SelectItem key={ref.id} value={ref.subject}>
                      <div className="flex items-center gap-2">
                        <Sparkles className="h-3 w-3 text-primary" />
                        <span>{ref.subject}</span>
                        <Badge variant="secondary" className="text-xs ml-2">Ready</Badge>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <p className="text-sm text-muted-foreground">
              <Sparkles className="h-3 w-3 inline mr-1 text-primary" />
              Upload your textbook index and we'll extract all chapters instantly!
            </p>
          </div>
        )}

        {/* Step 2: Upload Image */}
        {step === 2 && (
          <div className="space-y-4">
            <Button 
              variant="ghost" 
              size="sm" 
              onClick={() => { 
                setStep(1); 
                setSelectedSubject(""); 
                setSelectedFile(null);
                setPreviewUrl("");
              }}
              className="mb-2"
            >
              ← Change Subject
            </Button>

            <div className="flex items-center gap-2 mb-4 p-3 bg-primary/10 rounded-lg border border-primary/20">
              <BookOpen className="h-5 w-5 text-primary" />
              <div className="flex-1">
                <span className="font-medium">{selectedSubject}</span>
                {selectedReference && (
                  <p className="text-xs text-muted-foreground">
                    {selectedReference.book_title}
                  </p>
                )}
              </div>
              <Badge variant="outline">Grade {profile?.grade}</Badge>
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

            <Button 
              onClick={handleUpload} 
              disabled={!selectedFile || uploading}
              className="w-full"
            >
              <Sparkles className="h-4 w-4 mr-2" />
              Upload & Extract Chapters
            </Button>
          </div>
        )}

        {/* Step 3: Magic Processing */}
        {step === 3 && (
          <div className="space-y-6 text-center py-8">
            {uploading && !extractionError && !extractedData && (
              <>
                <div className="relative w-20 h-20 mx-auto">
                  <Sparkles className="h-20 w-20 text-primary animate-pulse" />
                  <div className="absolute inset-0 animate-ping opacity-20">
                    <Sparkles className="h-20 w-20 text-primary" />
                  </div>
                </div>
                <div className="space-y-2">
                  <h3 className="text-lg font-semibold">AI is analyzing your textbook...</h3>
                  <p className="text-sm text-muted-foreground">
                    Extracting chapters and topics from your index page
                  </p>
                </div>
                <Progress value={extractionProgress} className="w-64 mx-auto" />
                <p className="text-xs text-muted-foreground">
                  {extractionProgress < 40 ? "Uploading image..." : 
                   extractionProgress < 80 ? "Analyzing content..." : 
                   "Finalizing..."}
                </p>
              </>
            )}

            {extractionError && (
              <Alert variant="destructive" className="text-left">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>
                  {extractionError}
                  <Button 
                    variant="link" 
                    className="p-0 h-auto ml-2" 
                    onClick={() => {
                      setStep(2);
                      setExtractionError("");
                      setUploading(false);
                      setExtractionProgress(0);
                    }}
                  >
                    Try again
                  </Button>
                </AlertDescription>
              </Alert>
            )}

            {extractedData && !extractionError && (
              <div className="space-y-4">
                <div className="relative w-16 h-16 mx-auto">
                  <CheckCircle2 className="h-16 w-16 text-green-500" />
                </div>
                <div className="space-y-1">
                  <h3 className="text-lg font-semibold">Extraction Complete!</h3>
                  <p className="text-sm text-muted-foreground">
                    {extractedData.book_title || selectedSubject}
                  </p>
                </div>
                <div className="flex justify-center gap-4 text-sm">
                  <Badge variant="secondary" className="text-sm py-1 px-3">
                    <BookOpen className="h-3 w-3 mr-1" />
                    {extractedData.total_chapters || extractedData.chapters?.length || 0} Chapters
                  </Badge>
                </div>
                <Button onClick={onClose} className="mt-4">
                  Start Learning
                </Button>
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Upload, Loader2, CheckCircle2, AlertCircle, BookOpen, GraduationCap, Sparkles, ImageIcon } from "lucide-react";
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
  const [step, setStep] = useState(1); // 1: Subject Selection, 2: Reference or Upload, 3: Upload, 4: Processing
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState<StudentProfile | null>(null);
  const [availableReferences, setAvailableReferences] = useState<ReferenceTextbook[]>([]);
  const [genericSubjects, setGenericSubjects] = useState<string[]>([]);
  
  const [selectedSubject, setSelectedSubject] = useState<string>("");
  const [selectedReference, setSelectedReference] = useState<ReferenceTextbook | null>(null);
  const [selectionMode, setSelectionMode] = useState<'reference' | 'upload' | null>(null);
  
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string>("");
  const [uploading, setUploading] = useState(false);
  const [extracting, setExtracting] = useState(false);
  const [extractedData, setExtractedData] = useState<any>(null);
  const [extractionError, setExtractionError] = useState<string>("");
  const [textbookIndexId, setTextbookIndexId] = useState<string>("");
  const [selectingReference, setSelectingReference] = useState(false);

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
        setGenericSubjects(data.genericSubjects || []);
      }
    } catch (error: any) {
      console.error('Error fetching references:', error);
      toast.error("Failed to load available textbooks");
      // Fallback to generic subjects
      setGenericSubjects([
        'Math', 'Physics', 'Chemistry', 'Biology', 'English', 'Hindi',
        'History', 'Geography', 'Economics', 'Computer Science', 
        'Accountancy', 'Business Studies', 'Social Science',
        'Environmental Studies', 'General Knowledge', 'Art Concepts'
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleSubjectSelect = (value: string) => {
    setSelectedSubject(value);
    
    // Check if this subject has a reference
    const reference = availableReferences.find(r => r.subject === value);
    if (reference) {
      setSelectedReference(reference);
      setStep(2); // Show reference or upload choice
    } else {
      setSelectedReference(null);
      setSelectionMode('upload');
      setStep(3); // Go directly to upload
    }
  };

  const handleUseReference = async () => {
    if (!selectedReference) return;
    
    try {
      setSelectingReference(true);
      
      const { data, error } = await supabase.functions.invoke('select-reference-textbook', {
        body: { referenceId: selectedReference.id }
      });
      
      if (error) throw error;
      
      if (!data.success) {
        throw new Error(data.error || 'Failed to select reference');
      }
      
      toast.success(`${selectedReference.subject} added successfully!`);
      
      if (onReferenceSelected) {
        onReferenceSelected(selectedReference.id, selectedReference.subject, []);
      }
      onClose();
      
    } catch (error: any) {
      console.error('Error selecting reference:', error);
      toast.error(error.message || "Failed to add textbook");
    } finally {
      setSelectingReference(false);
    }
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
      setStep(4);

      // Get session
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        toast.error("Please log in to upload");
        return;
      }

      const gradeLevel = profile?.grade?.toString() || '10';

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
          subject: selectedSubject,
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
          subject: selectedSubject,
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
      onUploadComplete(textbookData.id, selectedSubject, Array.isArray(chapters) ? chapters : []);

    } catch (error: any) {
      console.error('Upload error:', error);
      setExtractionError(error.message || "Failed to process textbook");
      setUploading(false);
      setExtracting(false);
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
                  {/* Subjects with references first */}
                  {availableReferences.length > 0 && (
                    <>
                      <div className="px-2 py-1.5 text-xs font-semibold text-muted-foreground">
                        Official Textbooks Available
                      </div>
                      {availableReferences.map((ref) => (
                        <SelectItem key={ref.id} value={ref.subject}>
                          <div className="flex items-center gap-2">
                            <Sparkles className="h-3 w-3 text-primary" />
                            <span>{ref.subject}</span>
                            <Badge variant="secondary" className="text-xs ml-2">Ready</Badge>
                          </div>
                        </SelectItem>
                      ))}
                    </>
                  )}
                  
                  {/* Generic subjects */}
                  {genericSubjects.length > 0 && (
                    <>
                      <div className="px-2 py-1.5 text-xs font-semibold text-muted-foreground mt-2">
                        Upload Your Index
                      </div>
                      {genericSubjects.map((subj) => (
                        <SelectItem key={subj} value={subj}>
                          <div className="flex items-center gap-2">
                            <ImageIcon className="h-3 w-3 text-muted-foreground" />
                            <span>{subj}</span>
                          </div>
                        </SelectItem>
                      ))}
                    </>
                  )}
                </SelectContent>
              </Select>
            </div>

            {availableReferences.length > 0 && (
              <p className="text-sm text-muted-foreground">
                <Sparkles className="h-3 w-3 inline mr-1 text-primary" />
                Subjects marked "Ready" have official textbooks - start learning instantly!
              </p>
            )}
          </div>
        )}

        {/* Step 2: Reference or Upload Choice */}
        {step === 2 && selectedReference && (
          <div className="space-y-4">
            <Button 
              variant="ghost" 
              size="sm" 
              onClick={() => { setStep(1); setSelectedSubject(""); }}
              className="mb-2"
            >
              ← Change Subject
            </Button>

            <Card className="border-primary/50 bg-primary/5">
              <CardHeader className="pb-3">
                <div className="flex items-center gap-2">
                  <Sparkles className="h-5 w-5 text-primary" />
                  <CardTitle className="text-lg">{selectedReference.subject}</CardTitle>
                  <Badge variant="secondary">Official</Badge>
                </div>
                <CardDescription>
                  {selectedReference.book_title}
                  {selectedReference.publisher && ` • ${selectedReference.publisher}`}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex gap-4 text-sm">
                  <div className="flex items-center gap-1">
                    <BookOpen className="h-4 w-4 text-muted-foreground" />
                    <span>{selectedReference.total_chapters} chapters</span>
                  </div>
                  {selectedReference.has_topics && (
                    <div className="flex items-center gap-1">
                      <CheckCircle2 className="h-4 w-4 text-green-500" />
                      <span>{selectedReference.topics_count} topics</span>
                    </div>
                  )}
                </div>

                <div className="flex gap-2">
                  <Button 
                    className="flex-1" 
                    onClick={handleUseReference}
                    disabled={selectingReference}
                  >
                    {selectingReference ? (
                      <>
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        Adding...
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="h-4 w-4 mr-2" />
                        Use This Textbook
                      </>
                    )}
                  </Button>
                </div>
              </CardContent>
            </Card>

            <div className="relative">
              <div className="absolute inset-0 flex items-center">
                <span className="w-full border-t" />
              </div>
              <div className="relative flex justify-center text-xs uppercase">
                <span className="bg-background px-2 text-muted-foreground">or</span>
              </div>
            </div>

            <Button 
              variant="outline" 
              className="w-full"
              onClick={() => { setSelectionMode('upload'); setStep(3); }}
            >
              <Upload className="h-4 w-4 mr-2" />
              Upload My Own Index Instead
            </Button>
          </div>
        )}

        {/* Step 3: File Upload */}
        {step === 3 && (
          <div className="space-y-4">
            <Button 
              variant="ghost" 
              size="sm" 
              onClick={() => { 
                if (selectedReference) {
                  setStep(2);
                } else {
                  setStep(1); 
                  setSelectedSubject(""); 
                }
              }}
              className="mb-2"
            >
              ← Back
            </Button>

            <div className="flex items-center gap-2 mb-4 p-3 bg-muted/50 rounded-lg">
              <BookOpen className="h-5 w-5 text-primary" />
              <span className="font-medium">{selectedSubject}</span>
              <Badge variant="outline" className="ml-auto">Grade {profile?.grade}</Badge>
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
              Upload & Extract Chapters
            </Button>
          </div>
        )}

        {/* Step 4: Processing */}
        {step === 4 && (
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
                      setStep(3);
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

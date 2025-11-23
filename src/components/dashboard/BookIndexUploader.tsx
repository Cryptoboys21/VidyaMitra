import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Upload, Camera, Loader2, CheckCircle2, AlertCircle, BookOpen, ArrowRight } from "lucide-react";
import { toast } from "sonner";
import { useTranslation } from '@/hooks/useTranslation';

interface BookIndexUploaderProps {
  onUploadComplete: () => void;
}

interface ReferenceOption {
  id: string;
  book_title: string;
  publisher: string | null;
  edition: string | null;
  total_chapters: number;
  is_official: boolean;
  popularity_score: number;
  has_image: boolean;
}

export default function BookIndexUploader({ onUploadComplete }: BookIndexUploaderProps) {
  const { t } = useTranslation();
  const [step, setStep] = useState(1); // 1: Details, 2: Reference Select, 3: Upload, 4: Mapping Confirm
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string>("");
  const [subject, setSubject] = useState<string>("");
  const [gradeLevel, setGradeLevel] = useState<string>("");
  const [uploading, setUploading] = useState(false);
  const [extracting, setExtracting] = useState(false);
  const [extractedData, setExtractedData] = useState<any>(null);
  const [extractionError, setExtractionError] = useState<string>("");
  
  // Reference selection
  const [availableReferences, setAvailableReferences] = useState<ReferenceOption[]>([]);
  const [selectedReference, setSelectedReference] = useState<string>("");
  const [loadingReferences, setLoadingReferences] = useState(false);
  
  // Mapping confirmation
  const [mappingData, setMappingData] = useState<any>(null);
  const [textbookIndexId, setTextbookIndexId] = useState<string>("");

  useEffect(() => {
    if (subject && gradeLevel && step === 2) {
      loadAvailableReferences();
    }
  }, [subject, gradeLevel, step]);

  const loadAvailableReferences = async () => {
    try {
      setLoadingReferences(true);
      
      const { data: profile } = await supabase
        .from('profiles')
        .select('curriculum_type, state')
        .single();

      if (!profile?.curriculum_type) {
        setAvailableReferences([]);
        return;
      }

      const { data, error } = await supabase.rpc('get_available_references', {
        p_curriculum_type: profile.curriculum_type,
        p_grade_level: gradeLevel,
        p_subject: subject,
        p_state: profile.state || null
      });

      if (error) throw error;
      setAvailableReferences(data || []);
    } catch (error) {
      console.error('Error loading references:', error);
      setAvailableReferences([]);
    } finally {
      setLoadingReferences(false);
    }
  };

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
      
      const { error: uploadError } = await supabase.storage
        .from('textbook-indices')
        .upload(fileName, selectedFile);

      if (uploadError) throw uploadError;

      // Get public URL
      const { data: { publicUrl } } = supabase.storage
        .from('textbook-indices')
        .getPublicUrl(fileName);

      // Get profile for curriculum type
      const { data: profile } = await supabase
        .from('profiles')
        .select('curriculum_type')
        .single();

      // Create textbook index record
      const { data: textbookIndex, error: insertError } = await supabase
        .from('textbook_indices')
        .insert({
          student_id: user.id,
          subject,
          grade_level: gradeLevel,
          image_url: publicUrl,
          processing_status: 'pending',
          curriculum_type: profile?.curriculum_type || null
        })
        .select()
        .single();

      if (insertError) throw insertError;
      setTextbookIndexId(textbookIndex.id);

      toast.success("Image uploaded! Processing...");
      setUploading(false);
      setExtracting(true);
      setExtractionError("");

      // Call extraction function (will auto-trigger matching)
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
        }
        
        setExtractionError(errorMessage);
        toast.error(errorMessage);
        setExtracting(false);
        return;
      }

      setExtractedData(extractResult.extracted);
      toast.success("Chapters extracted successfully!");
      setExtracting(false);
      
      // Wait for auto-matching to complete, then fetch mapping data
      setTimeout(async () => {
        await loadMappingData(textbookIndex.id);
      }, 3000);

    } catch (error: any) {
      console.error('Upload error:', error);
      toast.error(error.message || "Failed to upload textbook");
      setUploading(false);
      setExtracting(false);
    }
  };

  const loadMappingData = async (indexId: string) => {
    try {
      // Fetch updated textbook index with mapping info
      const { data: textbook, error: textbookError } = await supabase
        .from('textbook_indices')
        .select('*, reference_textbook_id, mapping_confidence, mapping_status')
        .eq('id', indexId)
        .single();

      if (textbookError) throw textbookError;

      if (textbook.reference_textbook_id && textbook.mapping_status === 'mapped') {
        // Fetch reference textbook details
        const { data: reference, error: refError } = await supabase
          .from('curriculum_textbook_references')
          .select('*')
          .eq('id', textbook.reference_textbook_id)
          .single();

        if (refError) throw refError;

        // Fetch chapter mappings
        const { data: mappings, error: mappingsError } = await supabase
          .from('textbook_chapter_mapping')
          .select('*')
          .eq('student_textbook_id', indexId)
          .order('student_chapter_number', { ascending: true });

        if (mappingsError) throw mappingsError;

        setMappingData({
          textbook,
          reference,
          mappings: mappings || [],
          confidence: textbook.mapping_confidence
        });

        setStep(4); // Go to mapping confirmation
      } else {
        // No mapping found or low confidence
        toast.info("No matching reference found. You can still use your textbook!");
        setTimeout(() => onUploadComplete(), 2000);
      }
    } catch (error) {
      console.error('Error loading mapping:', error);
      // Continue anyway
      setTimeout(() => onUploadComplete(), 2000);
    }
  };

  const handleConfirmMapping = async () => {
    try {
      // Mark mapping as user-confirmed
      const { error } = await supabase
        .from('textbook_indices')
        .update({ user_confirmed: true })
        .eq('id', textbookIndexId);

      if (error) throw error;

      toast.success("Mapping confirmed! Your learning plan is ready.");
      onUploadComplete();
    } catch (error) {
      console.error('Error confirming mapping:', error);
      toast.error("Failed to confirm mapping");
    }
  };

  const handleManualReferenceSelect = async () => {
    if (!selectedReference || selectedReference === 'other') {
      setStep(3); // Skip to upload
      return;
    }

    // Pre-selected reference, show it for confirmation then proceed to upload
    toast.info("Reference textbook selected. Now upload your textbook index.");
    setStep(3);
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Upload className="w-5 h-5" />
          {step === 1 && "Step 1: Select Subject & Grade"}
          {step === 2 && "Step 2: Match Reference Textbook"}
          {step === 3 && "Step 3: Upload Index Page"}
          {step === 4 && "Step 4: Confirm Mapping"}
        </CardTitle>
        <CardDescription>
          {step === 1 && "Start by selecting your subject and grade level"}
          {step === 2 && "Does your textbook match any of these references?"}
          {step === 3 && "Upload a photo of your textbook's index page"}
          {step === 4 && "Review how your textbook maps to the curriculum"}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Step 1: Subject & Grade Selection */}
        {step === 1 && (
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="subject">{t('dashboard.subject')}</Label>
              <Select value={subject} onValueChange={setSubject}>
                <SelectTrigger>
                  <SelectValue placeholder={t('dashboard.selectSubject')} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Mathematics">Mathematics</SelectItem>
                  <SelectItem value="Physics">Physics</SelectItem>
                  <SelectItem value="Chemistry">Chemistry</SelectItem>
                  <SelectItem value="Biology">Biology</SelectItem>
                  <SelectItem value="Computer Science">Computer Science</SelectItem>
                  <SelectItem value="History">History</SelectItem>
                  <SelectItem value="Geography">Geography</SelectItem>
                  <SelectItem value="Economics">Economics</SelectItem>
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

            <Button 
              onClick={() => setStep(2)}
              disabled={!subject || !gradeLevel}
              className="w-full"
            >
              Next: Find Reference Textbook
              <ArrowRight className="w-4 h-4 ml-2" />
            </Button>
          </div>
        )}

        {/* Step 2: Reference Selection */}
        {step === 2 && (
          <div className="space-y-4">
            {loadingReferences ? (
              <div className="text-center py-8">
                <Loader2 className="w-8 h-8 animate-spin mx-auto mb-2" />
                <p className="text-sm text-muted-foreground">Loading reference textbooks...</p>
              </div>
            ) : availableReferences.length > 0 ? (
              <>
                <Alert>
                  <BookOpen className="h-4 w-4" />
                  <AlertTitle>Select Your Textbook</AlertTitle>
                  <AlertDescription>
                    Choosing a matching textbook helps us provide accurate learning guidance based on the complete curriculum.
                  </AlertDescription>
                </Alert>

                <RadioGroup value={selectedReference} onValueChange={setSelectedReference}>
                  <div className="space-y-3">
                    {availableReferences.map(ref => (
                      <div key={ref.id} className="flex items-center space-x-3 p-4 border rounded-lg hover:bg-secondary/50 cursor-pointer">
                        <RadioGroupItem value={ref.id} id={ref.id} />
                        <Label htmlFor={ref.id} className="flex-1 cursor-pointer">
                          <div className="flex items-start justify-between">
                            <div className="flex-1">
                              <div className="font-semibold">{ref.book_title}</div>
                              {ref.publisher && (
                                <div className="text-sm text-muted-foreground">
                                  {ref.publisher} {ref.edition && `• ${ref.edition}`}
                                </div>
                              )}
                              <div className="text-xs text-muted-foreground mt-1">
                                {ref.total_chapters} chapters
                              </div>
                            </div>
                            <div className="flex gap-2">
                              {ref.is_official && (
                                <Badge variant="secondary">Official</Badge>
                              )}
                              {ref.popularity_score > 50 && (
                                <Badge variant="outline">{ref.popularity_score}% students</Badge>
                              )}
                            </div>
                          </div>
                        </Label>
                      </div>
                    ))}

                    <div className="flex items-center space-x-3 p-4 border border-dashed rounded-lg hover:bg-secondary/50 cursor-pointer">
                      <RadioGroupItem value="other" id="other" />
                      <Label htmlFor="other" className="cursor-pointer">
                        <div className="font-medium">My textbook is different / Not listed</div>
                        <div className="text-sm text-muted-foreground">Upload your textbook index directly</div>
                      </Label>
                    </div>
                  </div>
                </RadioGroup>

                <div className="flex gap-2">
                  <Button variant="outline" onClick={() => setStep(1)}>
                    Back
                  </Button>
                  <Button 
                    onClick={handleManualReferenceSelect}
                    disabled={!selectedReference}
                    className="flex-1"
                  >
                    Next: Upload Index
                    <ArrowRight className="w-4 h-4 ml-2" />
                  </Button>
                </div>
              </>
            ) : (
              <>
                <Alert>
                  <AlertCircle className="h-4 w-4" />
                  <AlertTitle>No Reference Textbooks Found</AlertTitle>
                  <AlertDescription>
                    We don't have reference textbooks for this subject/grade yet. You can still upload your textbook and we'll help you learn!
                  </AlertDescription>
                </Alert>
                <Button onClick={() => setStep(3)} className="w-full">
                  Continue to Upload
                  <ArrowRight className="w-4 h-4 ml-2" />
                </Button>
              </>
            )}
          </div>
        )}

        {/* Step 3: Upload Index */}
        {step === 3 && (
          <div className="space-y-4">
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
                  <span className="font-semibold">Extraction Complete!</span>
                </div>
                <p className="text-sm">
                  Found {extractedData.chapters?.length || 0} chapters in "{extractedData.book_title}"
                </p>
                <p className="text-xs text-muted-foreground">
                  {extracting ? "Matching to curriculum..." : "Checking for matching reference..."}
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
                  Try Different Image
                </Button>
              </div>
            )}

            <div className="flex gap-2">
              <Button variant="outline" onClick={() => setStep(2)} disabled={uploading || extracting}>
                Back
              </Button>
              <Button 
                onClick={handleUpload} 
                disabled={!selectedFile || uploading || extracting}
                className="flex-1"
              >
                {uploading && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                {extracting && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                {extracting ? "Extracting Chapters..." : uploading ? "Uploading..." : "Upload & Extract"}
              </Button>
            </div>
          </div>
        )}

        {/* Step 4: Mapping Confirmation */}
        {step === 4 && mappingData && (
          <div className="space-y-4">
            <Alert className={mappingData.confidence >= 80 ? "border-success" : mappingData.confidence >= 60 ? "border-warning" : ""}>
              <CheckCircle2 className="h-4 w-4" />
              <AlertTitle>Mapping Confidence: {Math.round(mappingData.confidence)}%</AlertTitle>
              <AlertDescription>
                {mappingData.confidence >= 80 && "Excellent match! Your textbook closely matches our reference curriculum."}
                {mappingData.confidence >= 60 && mappingData.confidence < 80 && "Good match. Some chapters may differ slightly from the reference."}
                {mappingData.confidence < 60 && "Partial match. We'll use the reference as a guide but teach based on your specific textbook."}
              </AlertDescription>
            </Alert>

            <div className="grid grid-cols-2 gap-4 p-4 bg-secondary/20 rounded-lg">
              <div>
                <div className="text-sm text-muted-foreground mb-1">Your Textbook</div>
                <div className="font-semibold">{extractedData?.book_title || "Your Book"}</div>
                <div className="text-sm">{extractedData?.chapters?.length || 0} chapters</div>
              </div>
              <div>
                <div className="text-sm text-muted-foreground mb-1">Reference Curriculum</div>
                <div className="font-semibold">{mappingData.reference.book_title}</div>
                <div className="text-sm">{mappingData.reference.total_chapters} chapters</div>
              </div>
            </div>

            <Accordion type="single" collapsible>
              <AccordionItem value="chapter-mapping">
                <AccordionTrigger>View Chapter Mapping Details</AccordionTrigger>
                <AccordionContent>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Your Chapter</TableHead>
                        <TableHead>Maps to Reference</TableHead>
                        <TableHead>Match</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {mappingData.mappings.slice(0, 10).map((mapping: any) => (
                        <TableRow key={mapping.id}>
                          <TableCell>
                            Ch {mapping.student_chapter_number}: {mapping.student_chapter_title}
                          </TableCell>
                          <TableCell>
                            {mapping.reference_chapter_number ? 
                              `Ch ${mapping.reference_chapter_number}: ${mapping.reference_chapter_title}` 
                              : "No direct match"
                            }
                          </TableCell>
                          <TableCell>
                            {mapping.is_exact_match ? (
                              <CheckCircle2 className="w-4 h-4 text-success" />
                            ) : (
                              <span className="text-xs text-muted-foreground">
                                {Math.round(mapping.match_confidence)}%
                              </span>
                            )}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                  {mappingData.mappings.length > 10 && (
                    <p className="text-xs text-muted-foreground text-center mt-2">
                      Showing first 10 of {mappingData.mappings.length} chapters
                    </p>
                  )}
                </AccordionContent>
              </AccordionItem>
            </Accordion>

            <Button onClick={handleConfirmMapping} className="w-full">
              Confirm & Create Learning Plan
              <CheckCircle2 className="w-4 h-4 ml-2" />
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
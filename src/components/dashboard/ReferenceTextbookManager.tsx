import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Checkbox } from "@/components/ui/checkbox";
import { Progress } from "@/components/ui/progress";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { 
  BookOpen, 
  Plus, 
  Upload, 
  Search, 
  Trash2, 
  CheckCircle2,
  AlertCircle,
  FileUp,
  X,
  Eye,
  Loader2,
  ArrowRight,
  ArrowLeft,
  Sparkles,
  ImagePlus,
  Edit3,
  Check,
  AlertTriangle
} from "lucide-react";
import { 
  INDIAN_STATES, 
  UNION_TERRITORIES,
  getStateByName,
  isStateBoard
} from "@/lib/indianStatesBoards";

interface ReferenceTextbook {
  id: string;
  curriculum_type: string;
  state: string | null;
  grade_level: string;
  subject: string;
  sub_subject: string | null;
  book_title: string;
  publisher: string | null;
  edition: string | null;
  publication_year: number | null;
  isbn: string | null;
  chapters: any[];
  total_chapters: number;
  is_official: boolean;
  popularity_score: number;
  verified_at: string | null;
  created_at: string;
  ai_analysis_data: any;
  sub_subjects: string[] | null;
}

interface ChapterData {
  chapter_number: string;
  title: string;
  topics: string[];
  sub_topics?: { topic_number: string; title: string; page?: number }[];
  page_number?: number;
  exercises?: string[];
}

interface AIAnalysisResult {
  book_info: {
    title: string;
    publisher: string;
    isbn?: string;
    edition?: string;
    academic_year?: string;
  };
  chapters: ChapterData[];
  verification: {
    detected_subject: string;
    detected_grade: string;
    detected_board: string;
    confidence_scores: { subject: number; grade: number; board: number };
    matches_input: boolean;
  };
  enrichment: {
    official_publisher?: string;
    related_sub_subjects: string[];
    ai_suggested_topics: string[];
    academic_year?: string;
  };
}

// Build comprehensive curriculum list
const buildCurriculumOptions = () => {
  const options: { value: string; label: string; group: string; state?: string }[] = [];
  
  options.push({ value: 'CBSE', label: 'CBSE (Central Board)', group: 'National Boards' });
  options.push({ value: 'ICSE', label: 'ICSE (Council for Indian School Certificate)', group: 'National Boards' });
  options.push({ value: 'IB', label: 'IB (International Baccalaureate)', group: 'National Boards' });
  options.push({ value: 'Cambridge', label: 'Cambridge International', group: 'National Boards' });
  options.push({ value: 'NIOS', label: 'NIOS (National Institute of Open Schooling)', group: 'National Boards' });
  
  const regionMapping: Record<string, string> = {
    'North': 'North India', 'South': 'South India', 'East': 'East India',
    'West': 'West India', 'Central': 'Central India', 'Northeast': 'Northeast India'
  };
  
  INDIAN_STATES.forEach(state => {
    const group = regionMapping[state.region] || 'State Boards';
    options.push({ value: state.boardName, label: `${state.boardName} (${state.officialName})`, group, state: state.name });
  });
  
  UNION_TERRITORIES.forEach(ut => {
    if (ut.boardName !== 'CBSE' && ut.boardName !== 'Gujarat Board' && ut.boardName !== 'Kerala Board') {
      options.push({ value: ut.boardName, label: `${ut.boardName} (${ut.officialName})`, group: 'Union Territories', state: ut.name });
    }
  });
  
  options.push({ value: 'UPSC', label: 'UPSC (Civil Services)', group: 'Competitive Exams' });
  options.push({ value: 'MPSC', label: 'MPSC (Maharashtra State Services)', group: 'Competitive Exams' });
  
  return options;
};

const CURRICULUM_OPTIONS = buildCurriculumOptions();
const CURRICULUM_GROUPS = ['National Boards', 'North India', 'South India', 'East India', 'West India', 'Central India', 'Northeast India', 'Union Territories', 'Competitive Exams'];
const GRADE_LEVELS = ['9', '10', '11', '12', 'UPSC', 'MPSC'];

type WizardStep = 'metadata' | 'upload' | 'analyzing' | 'review';

export default function ReferenceTextbookManager() {
  const [references, setReferences] = useState<ReferenceTextbook[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterCurriculum, setFilterCurriculum] = useState<string>('all');
  const [filterGrade, setFilterGrade] = useState<string>('all');
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [selectedReference, setSelectedReference] = useState<ReferenceTextbook | null>(null);

  // Wizard state
  const [wizardStep, setWizardStep] = useState<WizardStep>('metadata');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  // Form state - Step 1: Metadata
  const [formData, setFormData] = useState({
    curriculumType: 'CBSE',
    state: '',
    gradeLevel: '10',
    subject: '',
  });

  // Step 2: Images
  const [uploadedImages, setUploadedImages] = useState<{ file: File; url: string }[]>([]);

  // Step 3 & 4: Analysis result (editable)
  const [analysisResult, setAnalysisResult] = useState<AIAnalysisResult | null>(null);
  const [editedBookInfo, setEditedBookInfo] = useState({
    title: '', publisher: '', isbn: '', edition: '', isOfficial: true
  });
  const [editedChapters, setEditedChapters] = useState<ChapterData[]>([]);
  const [editedSubSubjects, setEditedSubSubjects] = useState<string[]>([]);

  useEffect(() => {
    fetchReferences();
  }, []);

  const fetchReferences = async () => {
    try {
      const { data, error } = await supabase
        .from('curriculum_textbook_references')
        .select('*')
        .order('created_at', { ascending: false });
      if (error) throw error;
      setReferences((data || []) as ReferenceTextbook[]);
    } catch (error: any) {
      toast.error('Failed to load reference textbooks');
    } finally {
      setLoading(false);
    }
  };

  const uploadImage = async (file: File): Promise<string> => {
    const fileExt = file.name.split('.').pop();
    const fileName = `${crypto.randomUUID()}.${fileExt}`;
    const filePath = `references/${fileName}`;

    console.log('Uploading file to:', filePath);
    
    const { error: uploadError } = await supabase.storage
      .from('textbook-indices')
      .upload(filePath, file);

    if (uploadError) {
      console.error('Storage upload error:', uploadError);
      throw new Error(`Failed to upload image: ${uploadError.message}`);
    }

    const { data: { publicUrl } } = supabase.storage
      .from('textbook-indices')
      .getPublicUrl(filePath);

    return publicUrl;
  };

  const handleCurriculumChange = (value: string) => {
    const selectedOption = CURRICULUM_OPTIONS.find(opt => opt.value === value);
    setFormData(prev => ({ ...prev, curriculumType: value, state: selectedOption?.state || '' }));
  };

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;

    Array.from(files).forEach(file => {
      const reader = new FileReader();
      reader.onload = (event) => {
        setUploadedImages(prev => [...prev, { file, url: event.target?.result as string }]);
      };
      reader.readAsDataURL(file);
    });
  };

  const removeImage = (index: number) => {
    setUploadedImages(prev => prev.filter((_, i) => i !== index));
  };

  const handleAnalyze = async () => {
    if (uploadedImages.length === 0) {
      toast.error('Please upload at least one index page');
      return;
    }

    setWizardStep('analyzing');
    setIsAnalyzing(true);

    try {
      // Upload all images first
      toast.info(`Uploading ${uploadedImages.length} image(s)...`);
      const uploadedUrls: string[] = [];
      for (const img of uploadedImages) {
        const url = await uploadImage(img.file);
        uploadedUrls.push(url);
      }

      // Call analyze function
      toast.info('Analyzing with AI...');
      const { data, error } = await supabase.functions.invoke('analyze-reference-textbook', {
        body: {
          imageUrls: uploadedUrls,
          curriculumType: formData.curriculumType,
          gradeLevel: formData.gradeLevel,
          subject: formData.subject,
          state: formData.state
        }
      });

      if (error) throw error;

      if (!data.success) {
        throw new Error(data.error || 'Analysis failed');
      }

      const analysis = data.analysis as AIAnalysisResult;
      setAnalysisResult(analysis);

      // Initialize editable fields
      setEditedBookInfo({
        title: analysis.book_info.title || '',
        publisher: analysis.book_info.publisher || analysis.enrichment.official_publisher || '',
        isbn: analysis.book_info.isbn || '',
        edition: analysis.book_info.edition || '',
        isOfficial: true
      });
      setEditedChapters(analysis.chapters || []);
      setEditedSubSubjects(analysis.enrichment.related_sub_subjects || []);

      // Store uploaded URLs for saving
      setUploadedImages(prev => prev.map((img, i) => ({ ...img, url: uploadedUrls[i] || img.url })));

      toast.success(`Found ${analysis.chapters.length} chapters!`);
      setWizardStep('review');
    } catch (error: any) {
      console.error('Analysis error:', error);
      toast.error(error.message || 'Analysis failed');
      setWizardStep('upload');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleSave = async () => {
    if (!editedBookInfo.title) {
      toast.error('Book title is required');
      return;
    }

    setIsSaving(true);

    try {
      const imageUrls = uploadedImages.map(img => 
        img.url.startsWith('data:') ? '' : img.url
      ).filter(Boolean);

      const { data, error } = await supabase.functions.invoke('upload-reference-textbook', {
        body: {
          curriculumType: formData.curriculumType,
          state: formData.state || null,
          gradeLevel: formData.gradeLevel,
          subject: formData.subject,
          imageUrls,
          bookDetails: {
            title: editedBookInfo.title,
            publisher: editedBookInfo.publisher || null,
            edition: editedBookInfo.edition || null,
            isbn: editedBookInfo.isbn || null,
            isOfficial: editedBookInfo.isOfficial
          },
          chapters: editedChapters,
          subSubjects: editedSubSubjects.length > 0 ? editedSubSubjects : null,
          aiAnalysisData: analysisResult ? {
            verification: analysisResult.verification,
            enrichment: analysisResult.enrichment,
            processed_at: new Date().toISOString()
          } : null
        }
      });

      if (error) throw error;

      toast.success(`Reference textbook created with ${editedChapters.length} chapters!`);
      resetWizard();
      setIsAddDialogOpen(false);
      fetchReferences();
    } catch (error: any) {
      console.error('Save error:', error);
      toast.error(error.message || 'Failed to save');
    } finally {
      setIsSaving(false);
    }
  };

  const resetWizard = () => {
    setWizardStep('metadata');
    setFormData({ curriculumType: 'CBSE', state: '', gradeLevel: '10', subject: '' });
    setUploadedImages([]);
    setAnalysisResult(null);
    setEditedBookInfo({ title: '', publisher: '', isbn: '', edition: '', isOfficial: true });
    setEditedChapters([]);
    setEditedSubSubjects([]);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this reference textbook?')) return;
    try {
      const { error } = await supabase.from('curriculum_textbook_references').delete().eq('id', id);
      if (error) throw error;
      toast.success('Deleted');
      fetchReferences();
    } catch (error) {
      toast.error('Failed to delete');
    }
  };

  const updateChapter = (index: number, field: keyof ChapterData, value: any) => {
    setEditedChapters(prev => {
      const updated = [...prev];
      updated[index] = { ...updated[index], [field]: value };
      return updated;
    });
  };

  const addChapter = () => {
    setEditedChapters(prev => [...prev, {
      chapter_number: String(prev.length + 1),
      title: '',
      topics: []
    }]);
  };

  const removeChapter = (index: number) => {
    setEditedChapters(prev => prev.filter((_, i) => i !== index));
  };

  const filteredReferences = references.filter(ref => {
    const matchesSearch = !searchQuery || 
      ref.book_title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      ref.subject.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCurriculum = filterCurriculum === 'all' || ref.curriculum_type === filterCurriculum;
    const matchesGrade = filterGrade === 'all' || ref.grade_level === filterGrade;
    return matchesSearch && matchesCurriculum && matchesGrade;
  });

  const renderWizardProgress = () => {
    const steps = [
      { key: 'metadata', label: 'Book Info', icon: BookOpen },
      { key: 'upload', label: 'Upload Index', icon: Upload },
      { key: 'analyzing', label: 'AI Analysis', icon: Sparkles },
      { key: 'review', label: 'Review & Save', icon: Check }
    ];

    const currentIndex = steps.findIndex(s => s.key === wizardStep);

    return (
      <div className="flex items-center justify-between mb-6">
        {steps.map((step, index) => {
          const Icon = step.icon;
          const isActive = step.key === wizardStep;
          const isCompleted = index < currentIndex;

          return (
            <div key={step.key} className="flex items-center flex-1">
              <div className={`flex items-center gap-2 ${isActive ? 'text-primary' : isCompleted ? 'text-primary/60' : 'text-muted-foreground'}`}>
                <div className={`w-8 h-8 rounded-full flex items-center justify-center border-2 ${isActive ? 'border-primary bg-primary text-primary-foreground' : isCompleted ? 'border-primary/60 bg-primary/20' : 'border-muted'}`}>
                  {isCompleted ? <Check className="w-4 h-4" /> : <Icon className="w-4 h-4" />}
                </div>
                <span className="text-sm font-medium hidden sm:inline">{step.label}</span>
              </div>
              {index < steps.length - 1 && (
                <div className={`flex-1 h-0.5 mx-2 ${index < currentIndex ? 'bg-primary/60' : 'bg-muted'}`} />
              )}
            </div>
          );
        })}
      </div>
    );
  };

  const renderMetadataStep = () => (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-4">
        <div className="col-span-2">
          <Label>Curriculum / Board Type *</Label>
          <Select value={formData.curriculumType} onValueChange={handleCurriculumChange}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent className="max-h-[400px]">
              {CURRICULUM_GROUPS.map(group => {
                const groupOptions = CURRICULUM_OPTIONS.filter(opt => opt.group === group);
                if (groupOptions.length === 0) return null;
                return (
                  <SelectGroup key={group}>
                    <SelectLabel className="font-semibold text-primary">{group}</SelectLabel>
                    {groupOptions.map(opt => (
                      <SelectItem key={opt.value} value={opt.value}>{opt.label}</SelectItem>
                    ))}
                  </SelectGroup>
                );
              })}
            </SelectContent>
          </Select>
          {formData.state && <p className="text-xs text-muted-foreground mt-1">State: {formData.state}</p>}
        </div>

        <div>
          <Label>Grade Level *</Label>
          <Select value={formData.gradeLevel} onValueChange={(v) => setFormData(p => ({...p, gradeLevel: v}))}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              {GRADE_LEVELS.map(g => <SelectItem key={g} value={g}>{g}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>

        <div>
          <Label>Subject *</Label>
          <Input
            required
            value={formData.subject}
            onChange={(e) => setFormData(p => ({...p, subject: e.target.value}))}
            placeholder="e.g., Mathematics, Physics"
          />
        </div>
      </div>

      <div className="flex justify-end pt-4">
        <Button onClick={() => setWizardStep('upload')} disabled={!formData.subject}>
          Next: Upload Index <ArrowRight className="w-4 h-4 ml-2" />
        </Button>
      </div>
    </div>
  );

  const renderUploadStep = () => (
    <div className="space-y-4">
      <div className="border-2 border-dashed rounded-lg p-8 text-center bg-muted/30">
        <ImagePlus className="w-12 h-12 mx-auto mb-4 text-muted-foreground" />
        <Label htmlFor="index-upload" className="cursor-pointer">
          <div className="space-y-2">
            <p className="font-semibold text-lg">Upload Textbook Index Pages</p>
            <p className="text-sm text-muted-foreground">
              Upload one or more pages of the table of contents. AI will extract all chapters and topics.
            </p>
            <Button type="button" variant="outline" className="mt-2">
              <Upload className="w-4 h-4 mr-2" /> Select Images
            </Button>
          </div>
        </Label>
        <Input
          id="index-upload"
          type="file"
          accept="image/*"
          multiple
          className="hidden"
          onChange={handleImageSelect}
        />
      </div>

      {uploadedImages.length > 0 && (
        <div className="grid grid-cols-3 gap-3">
          {uploadedImages.map((img, index) => (
            <div key={index} className="relative group">
              <img
                src={img.url}
                alt={`Page ${index + 1}`}
                className="w-full h-32 object-cover rounded-lg border"
              />
              <Button
                variant="destructive"
                size="icon"
                className="absolute top-1 right-1 w-6 h-6 opacity-0 group-hover:opacity-100 transition-opacity"
                onClick={() => removeImage(index)}
              >
                <X className="w-3 h-3" />
              </Button>
              <Badge className="absolute bottom-1 left-1" variant="secondary">
                Page {index + 1}
              </Badge>
            </div>
          ))}
        </div>
      )}

      <div className="flex justify-between pt-4">
        <Button variant="outline" onClick={() => setWizardStep('metadata')}>
          <ArrowLeft className="w-4 h-4 mr-2" /> Back
        </Button>
        <Button onClick={handleAnalyze} disabled={uploadedImages.length === 0}>
          <Sparkles className="w-4 h-4 mr-2" /> Analyze with AI
        </Button>
      </div>
    </div>
  );

  const renderAnalyzingStep = () => (
    <div className="py-12 text-center space-y-6">
      <Loader2 className="w-16 h-16 mx-auto animate-spin text-primary" />
      <div>
        <h3 className="text-xl font-semibold mb-2">Analyzing Textbook Content</h3>
        <p className="text-muted-foreground">
          AI is extracting chapters, topics, and verifying content...
        </p>
      </div>
      <Progress value={45} className="w-64 mx-auto" />
    </div>
  );

  const renderReviewStep = () => (
    <div className="space-y-6">
      {/* Verification Status */}
      {analysisResult?.verification && (
        <Card className={analysisResult.verification.matches_input ? 'border-green-500/50 bg-green-500/5' : 'border-yellow-500/50 bg-yellow-500/5'}>
          <CardContent className="pt-4">
            <div className="flex items-start gap-3">
              {analysisResult.verification.matches_input ? (
                <CheckCircle2 className="w-5 h-5 text-green-500 mt-0.5" />
              ) : (
                <AlertTriangle className="w-5 h-5 text-yellow-500 mt-0.5" />
              )}
              <div className="flex-1">
                <h4 className="font-semibold mb-2">
                  {analysisResult.verification.matches_input ? 'Content Verified' : 'Review Required'}
                </h4>
                <div className="grid grid-cols-3 gap-4 text-sm">
                  <div>
                    <span className="text-muted-foreground">Subject:</span>
                    <div className="font-medium">{analysisResult.verification.detected_subject}</div>
                    <Badge variant="outline" className="mt-1">{analysisResult.verification.confidence_scores.subject}% confidence</Badge>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Grade:</span>
                    <div className="font-medium">{analysisResult.verification.detected_grade}</div>
                    <Badge variant="outline" className="mt-1">{analysisResult.verification.confidence_scores.grade}% confidence</Badge>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Board:</span>
                    <div className="font-medium">{analysisResult.verification.detected_board}</div>
                    <Badge variant="outline" className="mt-1">{analysisResult.verification.confidence_scores.board}% confidence</Badge>
                  </div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Book Info (Editable) */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <BookOpen className="w-4 h-4" /> Book Information
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div className="col-span-2">
              <Label>Title *</Label>
              <Input
                value={editedBookInfo.title}
                onChange={(e) => setEditedBookInfo(p => ({...p, title: e.target.value}))}
                placeholder="Book title"
              />
            </div>
            <div>
              <Label>Publisher</Label>
              <Input
                value={editedBookInfo.publisher}
                onChange={(e) => setEditedBookInfo(p => ({...p, publisher: e.target.value}))}
                placeholder="Publisher name"
              />
            </div>
            <div>
              <Label>Edition</Label>
              <Input
                value={editedBookInfo.edition}
                onChange={(e) => setEditedBookInfo(p => ({...p, edition: e.target.value}))}
                placeholder="e.g., 2024 Edition"
              />
            </div>
            <div>
              <Label>ISBN</Label>
              <Input
                value={editedBookInfo.isbn}
                onChange={(e) => setEditedBookInfo(p => ({...p, isbn: e.target.value}))}
                placeholder="ISBN number"
              />
            </div>
            <div className="flex items-center gap-2 pt-6">
              <Checkbox
                id="isOfficial"
                checked={editedBookInfo.isOfficial}
                onCheckedChange={(c) => setEditedBookInfo(p => ({...p, isOfficial: c as boolean}))}
              />
              <Label htmlFor="isOfficial" className="cursor-pointer">Official Textbook</Label>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Sub-subjects */}
      {analysisResult?.enrichment?.related_sub_subjects && analysisResult.enrichment.related_sub_subjects.length > 0 && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Related Sub-subjects (AI Detected)</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-2">
              {analysisResult.enrichment.related_sub_subjects.map((sub, i) => (
                <Badge
                  key={i}
                  variant={editedSubSubjects.includes(sub) ? "default" : "outline"}
                  className="cursor-pointer"
                  onClick={() => {
                    setEditedSubSubjects(prev => 
                      prev.includes(sub) ? prev.filter(s => s !== sub) : [...prev, sub]
                    );
                  }}
                >
                  {sub}
                </Badge>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Chapters (Editable) */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-base">Chapters ({editedChapters.length})</CardTitle>
            <Button size="sm" variant="outline" onClick={addChapter}>
              <Plus className="w-3 h-3 mr-1" /> Add Chapter
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <ScrollArea className="h-[250px] pr-4">
            <div className="space-y-3">
              {editedChapters.map((chapter, index) => (
                <Card key={index} className="bg-muted/30">
                  <CardContent className="pt-3 pb-2">
                    <div className="flex items-start gap-2">
                      <span className="text-sm font-medium text-muted-foreground min-w-[60px]">
                        Ch {chapter.chapter_number}:
                      </span>
                      <div className="flex-1 space-y-2">
                        <Input
                          value={chapter.title}
                          onChange={(e) => updateChapter(index, 'title', e.target.value)}
                          placeholder="Chapter title"
                          className="h-8"
                        />
                        <Textarea
                          value={chapter.topics?.join(', ') || ''}
                          onChange={(e) => updateChapter(index, 'topics', e.target.value.split(',').map(t => t.trim()).filter(Boolean))}
                          placeholder="Topics (comma-separated)"
                          className="min-h-[60px] text-sm"
                        />
                      </div>
                      <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => removeChapter(index)}>
                        <X className="w-4 h-4" />
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </ScrollArea>
        </CardContent>
      </Card>

      {/* Actions */}
      <div className="flex justify-between pt-2">
        <Button variant="outline" onClick={() => setWizardStep('upload')}>
          <ArrowLeft className="w-4 h-4 mr-2" /> Back
        </Button>
        <Button onClick={handleSave} disabled={isSaving || !editedBookInfo.title}>
          {isSaving ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Check className="w-4 h-4 mr-2" />}
          Save Reference Textbook
        </Button>
      </div>
    </div>
  );

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Reference Textbook Manager</CardTitle>
              <CardDescription>Train the platform by uploading textbook indices for AI analysis</CardDescription>
            </div>
            <Dialog open={isAddDialogOpen} onOpenChange={(open) => { setIsAddDialogOpen(open); if (!open) resetWizard(); }}>
              <DialogTrigger asChild>
                <Button><Plus className="w-4 h-4 mr-2" /> Add Reference</Button>
              </DialogTrigger>
              <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle>Add Reference Textbook</DialogTitle>
                  <DialogDescription>
                    Upload textbook index for AI extraction, verification, and enrichment
                  </DialogDescription>
                </DialogHeader>

                {renderWizardProgress()}

                {wizardStep === 'metadata' && renderMetadataStep()}
                {wizardStep === 'upload' && renderUploadStep()}
                {wizardStep === 'analyzing' && renderAnalyzingStep()}
                {wizardStep === 'review' && renderReviewStep()}
              </DialogContent>
            </Dialog>
          </div>
        </CardHeader>

        <CardContent className="space-y-4">
          {/* Filters */}
          <div className="flex gap-4">
            <div className="flex-1">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  placeholder="Search by title or subject..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>
            <Select value={filterCurriculum} onValueChange={setFilterCurriculum}>
              <SelectTrigger className="w-[200px]"><SelectValue placeholder="Curriculum" /></SelectTrigger>
              <SelectContent className="max-h-[400px]">
                <SelectItem value="all">All Curricula</SelectItem>
                {CURRICULUM_GROUPS.map(group => {
                  const groupOptions = CURRICULUM_OPTIONS.filter(opt => opt.group === group);
                  if (groupOptions.length === 0) return null;
                  return (
                    <SelectGroup key={group}>
                      <SelectLabel className="font-semibold text-xs">{group}</SelectLabel>
                      {groupOptions.map(opt => (
                        <SelectItem key={opt.value} value={opt.value}>{opt.value}</SelectItem>
                      ))}
                    </SelectGroup>
                  );
                })}
              </SelectContent>
            </Select>
            <Select value={filterGrade} onValueChange={setFilterGrade}>
              <SelectTrigger className="w-[120px]"><SelectValue placeholder="Grade" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Grades</SelectItem>
                {GRADE_LEVELS.map(g => <SelectItem key={g} value={g}>{g}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>

          {/* Table */}
          {loading ? (
            <div className="text-center py-8"><Loader2 className="w-6 h-6 animate-spin mx-auto" /></div>
          ) : filteredReferences.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">No reference textbooks found</div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Book Title</TableHead>
                  <TableHead>Curriculum</TableHead>
                  <TableHead>Grade</TableHead>
                  <TableHead>Subject</TableHead>
                  <TableHead>Chapters</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredReferences.map((ref) => (
                  <TableRow key={ref.id}>
                    <TableCell className="font-medium">
                      <div>
                        {ref.book_title}
                        {ref.is_official && <Badge variant="secondary" className="ml-2">Official</Badge>}
                      </div>
                      {ref.publisher && <div className="text-xs text-muted-foreground">{ref.publisher}</div>}
                    </TableCell>
                    <TableCell>
                      <div className="font-medium">{ref.curriculum_type}</div>
                      {ref.state && <Badge variant="outline" className="text-xs mt-1">{ref.state}</Badge>}
                    </TableCell>
                    <TableCell>{ref.grade_level}</TableCell>
                    <TableCell>
                      {ref.subject}
                      {ref.sub_subjects && ref.sub_subjects.length > 0 && (
                        <div className="flex gap-1 mt-1 flex-wrap">
                          {ref.sub_subjects.slice(0, 2).map((s, i) => (
                            <Badge key={i} variant="outline" className="text-xs">{s}</Badge>
                          ))}
                          {ref.sub_subjects.length > 2 && (
                            <Badge variant="outline" className="text-xs">+{ref.sub_subjects.length - 2}</Badge>
                          )}
                        </div>
                      )}
                    </TableCell>
                    <TableCell>{ref.total_chapters}</TableCell>
                    <TableCell>
                      {ref.ai_analysis_data ? (
                        <Badge variant="outline" className="gap-1 text-green-600">
                          <Sparkles className="w-3 h-3" /> AI Analyzed
                        </Badge>
                      ) : ref.verified_at ? (
                        <Badge variant="outline" className="gap-1">
                          <CheckCircle2 className="w-3 h-3" /> Verified
                        </Badge>
                      ) : (
                        <Badge variant="outline" className="gap-1">
                          <AlertCircle className="w-3 h-3" /> Pending
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-2">
                        <Button variant="ghost" size="sm" onClick={() => setSelectedReference(ref)}>
                          <Eye className="w-4 h-4" />
                        </Button>
                        <Button variant="ghost" size="sm" onClick={() => handleDelete(ref.id)}>
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* View Details Dialog */}
      <Dialog open={!!selectedReference} onOpenChange={() => setSelectedReference(null)}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{selectedReference?.book_title}</DialogTitle>
            <DialogDescription>{selectedReference?.publisher} • {selectedReference?.edition}</DialogDescription>
          </DialogHeader>

          {selectedReference && (
            <div className="space-y-4">
              {/* AI Analysis Badge */}
              {selectedReference.ai_analysis_data && (
                <Card className="border-primary/30 bg-primary/5">
                  <CardContent className="pt-4">
                    <div className="flex items-center gap-2 mb-2">
                      <Sparkles className="w-4 h-4 text-primary" />
                      <span className="font-semibold">AI Analyzed</span>
                    </div>
                    {selectedReference.ai_analysis_data.verification && (
                      <div className="grid grid-cols-3 gap-2 text-sm">
                        <div>Subject: <Badge variant="outline">{selectedReference.ai_analysis_data.verification.confidence_scores?.subject || 0}%</Badge></div>
                        <div>Grade: <Badge variant="outline">{selectedReference.ai_analysis_data.verification.confidence_scores?.grade || 0}%</Badge></div>
                        <div>Board: <Badge variant="outline">{selectedReference.ai_analysis_data.verification.confidence_scores?.board || 0}%</Badge></div>
                      </div>
                    )}
                  </CardContent>
                </Card>
              )}

              <div className="grid grid-cols-2 gap-4 text-sm">
                <div><span className="text-muted-foreground">Curriculum:</span> <div className="font-medium">{selectedReference.curriculum_type}</div></div>
                <div><span className="text-muted-foreground">Grade:</span> <div className="font-medium">{selectedReference.grade_level}</div></div>
                <div><span className="text-muted-foreground">Subject:</span> <div className="font-medium">{selectedReference.subject}</div></div>
                <div><span className="text-muted-foreground">Chapters:</span> <div className="font-medium">{selectedReference.total_chapters}</div></div>
              </div>

              {selectedReference.sub_subjects && selectedReference.sub_subjects.length > 0 && (
                <div>
                  <span className="text-sm text-muted-foreground">Sub-subjects:</span>
                  <div className="flex gap-1 mt-1 flex-wrap">
                    {selectedReference.sub_subjects.map((s, i) => <Badge key={i} variant="secondary">{s}</Badge>)}
                  </div>
                </div>
              )}

              <div>
                <h4 className="font-semibold mb-2">Chapters & Topics</h4>
                <ScrollArea className="h-[300px]">
                  <div className="space-y-2">
                    {selectedReference.chapters.map((chapter: any, index: number) => (
                      <Card key={index}>
                        <CardContent className="pt-4">
                          <div className="font-medium mb-2">Ch {chapter.chapter_number}: {chapter.title}</div>
                          {chapter.topics && chapter.topics.length > 0 && (
                            <ul className="list-disc list-inside text-sm text-muted-foreground space-y-1">
                              {chapter.topics.map((topic: string, i: number) => <li key={i}>{topic}</li>)}
                            </ul>
                          )}
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                </ScrollArea>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

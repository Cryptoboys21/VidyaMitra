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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Checkbox } from "@/components/ui/checkbox";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { 
  BookOpen, 
  Plus, 
  Upload, 
  Search, 
  Edit, 
  Trash2, 
  CheckCircle2,
  AlertCircle,
  FileUp,
  Save,
  X,
  Eye
} from "lucide-react";
import { 
  INDIAN_STATES, 
  UNION_TERRITORIES,
  getStatesGroupedByRegion, 
  getStateByName,
  NATIONAL_BOARDS,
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
}

// Build comprehensive curriculum list with all state boards directly
const buildCurriculumOptions = () => {
  const options: { value: string; label: string; group: string; state?: string }[] = [];
  
  // National boards
  options.push({ value: 'CBSE', label: 'CBSE (Central Board)', group: 'National Boards' });
  options.push({ value: 'ICSE', label: 'ICSE (Council for Indian School Certificate)', group: 'National Boards' });
  options.push({ value: 'IB', label: 'IB (International Baccalaureate)', group: 'National Boards' });
  options.push({ value: 'Cambridge', label: 'Cambridge International', group: 'National Boards' });
  options.push({ value: 'NIOS', label: 'NIOS (National Institute of Open Schooling)', group: 'National Boards' });
  
  // All state boards by region
  const regionMapping: Record<string, string> = {
    'North': 'North India',
    'South': 'South India', 
    'East': 'East India',
    'West': 'West India',
    'Central': 'Central India',
    'Northeast': 'Northeast India'
  };
  
  INDIAN_STATES.forEach(state => {
    const group = regionMapping[state.region] || 'State Boards';
    options.push({
      value: state.boardName,
      label: `${state.boardName} (${state.officialName})`,
      group: group,
      state: state.name
    });
  });
  
  // Union Territories with their own boards
  UNION_TERRITORIES.forEach(ut => {
    // Only add if it has its own board (not just following CBSE/Gujarat)
    if (ut.boardName !== 'CBSE' && ut.boardName !== 'Gujarat Board' && ut.boardName !== 'Kerala Board') {
      options.push({
        value: ut.boardName,
        label: `${ut.boardName} (${ut.officialName})`,
        group: 'Union Territories',
        state: ut.name
      });
    }
  });
  
  // Competitive exams
  options.push({ value: 'UPSC', label: 'UPSC (Civil Services)', group: 'Competitive Exams' });
  options.push({ value: 'MPSC', label: 'MPSC (Maharashtra State Services)', group: 'Competitive Exams' });
  
  return options;
};

const CURRICULUM_OPTIONS = buildCurriculumOptions();

// Get unique groups in order
const CURRICULUM_GROUPS = [
  'National Boards',
  'North India',
  'South India',
  'East India', 
  'West India',
  'Central India',
  'Northeast India',
  'Union Territories',
  'Competitive Exams'
];

// Get all unique curriculum values for filtering
const ALL_CURRICULUM_VALUES = CURRICULUM_OPTIONS.map(opt => opt.value);

const GRADE_LEVELS = ['9', '10', '11', '12', 'UPSC', 'MPSC'];

export default function ReferenceTextbookManager() {
  const [references, setReferences] = useState<ReferenceTextbook[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterCurriculum, setFilterCurriculum] = useState<string>('all');
  const [filterGrade, setFilterGrade] = useState<string>('all');
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [selectedReference, setSelectedReference] = useState<ReferenceTextbook | null>(null);
  const [isUploading, setIsUploading] = useState(false);

  // Form state
  const [formData, setFormData] = useState({
    curriculumType: 'CBSE',
    state: '',
    gradeLevel: '10',
    subject: '',
    subSubject: '',
    title: '',
    publisher: '',
    edition: '',
    publicationYear: '',
    isbn: '',
    isOfficial: true
  });
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [chapters, setChapters] = useState<any[]>([]);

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
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const uploadImage = async (file: File): Promise<string> => {
    const fileExt = file.name.split('.').pop();
    const fileName = `${Math.random()}.${fileExt}`;
    const filePath = `references/${fileName}`;

    const { error: uploadError, data } = await supabase.storage
      .from('textbook-indices')
      .upload(filePath, file);

    if (uploadError) throw uploadError;

    const { data: { publicUrl } } = supabase.storage
      .from('textbook-indices')
      .getPublicUrl(filePath);

    return publicUrl;
  };

  // Handle curriculum type change - auto-populate state for state boards
  const handleCurriculumChange = (value: string) => {
    const selectedOption = CURRICULUM_OPTIONS.find(opt => opt.value === value);
    
    setFormData(prev => ({
      ...prev,
      curriculumType: value,
      // Auto-set state if this is a state board
      state: selectedOption?.state || ''
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsUploading(true);

    try {
      let imageUrl: string | undefined;

      // Upload image if provided
      if (imageFile) {
        toast.info('Uploading image...');
        imageUrl = await uploadImage(imageFile);
      }

      // Call edge function to create reference
      toast.info('Creating reference textbook...');
      const { data, error } = await supabase.functions.invoke('upload-reference-textbook', {
        body: {
          curriculumType: formData.curriculumType,
          state: formData.state || null,
          gradeLevel: formData.gradeLevel,
          subject: formData.subject,
          subSubject: formData.subSubject || null,
          imageUrl: imageUrl,
          bookDetails: {
            title: formData.title,
            publisher: formData.publisher || null,
            edition: formData.edition || null,
            publicationYear: formData.publicationYear ? parseInt(formData.publicationYear) : null,
            isbn: formData.isbn || null,
            isOfficial: formData.isOfficial
          },
          chapters: chapters.length > 0 ? chapters : undefined
        }
      });

      if (error) throw error;

      toast.success(`Reference textbook created! ${data.chapters_extracted > 0 ? `Extracted ${data.chapters_extracted} chapters.` : ''}`);
      
      // Reset form
      setFormData({
        curriculumType: 'CBSE',
        state: '',
        gradeLevel: '10',
        subject: '',
        subSubject: '',
        title: '',
        publisher: '',
        edition: '',
        publicationYear: '',
        isbn: '',
        isOfficial: true
      });
      setImageFile(null);
      setChapters([]);
      setIsAddDialogOpen(false);
      
      // Refresh list
      fetchReferences();
    } catch (error: any) {
      toast.error(error.message || 'Failed to create reference textbook');
      console.error(error);
    } finally {
      setIsUploading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this reference textbook?')) return;

    try {
      const { error } = await supabase
        .from('curriculum_textbook_references')
        .delete()
        .eq('id', id);

      if (error) throw error;

      toast.success('Reference textbook deleted');
      fetchReferences();
    } catch (error: any) {
      toast.error('Failed to delete reference textbook');
      console.error(error);
    }
  };

  const addChapter = () => {
    setChapters([...chapters, {
      chapter_number: chapters.length + 1,
      title: '',
      topics: [],
      page_number: null
    }]);
  };

  const updateChapter = (index: number, field: string, value: any) => {
    const updated = [...chapters];
    updated[index] = { ...updated[index], [field]: value };
    setChapters(updated);
  };

  const removeChapter = (index: number) => {
    setChapters(chapters.filter((_, i) => i !== index));
  };

  const filteredReferences = references.filter(ref => {
    const matchesSearch = !searchQuery || 
      ref.book_title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      ref.subject.toLowerCase().includes(searchQuery.toLowerCase()) ||
      ref.publisher?.toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesCurriculum = filterCurriculum === 'all' || ref.curriculum_type === filterCurriculum;
    const matchesGrade = filterGrade === 'all' || ref.grade_level === filterGrade;

    return matchesSearch && matchesCurriculum && matchesGrade;
  });

  // Get display name for curriculum with state info
  const getCurriculumDisplay = (curriculumType: string, state: string | null) => {
    if (isStateBoard(curriculumType)) {
      const stateInfo = state ? getStateByName(state) : null;
      if (stateInfo) {
        return `${curriculumType} (${stateInfo.officialName})`;
      }
      return curriculumType;
    }
    return curriculumType;
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Reference Textbook Manager</CardTitle>
              <CardDescription>
                Manage master reference textbooks for all curricula - Select specific state boards directly
              </CardDescription>
            </div>
            <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
              <DialogTrigger asChild>
                <Button>
                  <Plus className="w-4 h-4 mr-2" />
                  Add Reference
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle>Add Reference Textbook</DialogTitle>
                  <DialogDescription>
                    Select specific board (including all 36 state boards) and upload index or enter chapters
                  </DialogDescription>
                </DialogHeader>

                <form onSubmit={handleSubmit} className="space-y-6">
                  <Tabs defaultValue="details">
                    <TabsList className="grid w-full grid-cols-3">
                      <TabsTrigger value="details">Book Details</TabsTrigger>
                      <TabsTrigger value="image">Upload Index</TabsTrigger>
                      <TabsTrigger value="chapters">Manual Chapters</TabsTrigger>
                    </TabsList>

                    <TabsContent value="details" className="space-y-4">
                      <div className="grid grid-cols-2 gap-4">
                        <div className="col-span-2">
                          <Label>Curriculum / Board Type *</Label>
                          <Select 
                            value={formData.curriculumType} 
                            onValueChange={handleCurriculumChange}
                          >
                            <SelectTrigger>
                              <SelectValue placeholder="Select curriculum or state board" />
                            </SelectTrigger>
                            <SelectContent className="max-h-[400px]">
                              {CURRICULUM_GROUPS.map(group => {
                                const groupOptions = CURRICULUM_OPTIONS.filter(opt => opt.group === group);
                                if (groupOptions.length === 0) return null;
                                
                                return (
                                  <SelectGroup key={group}>
                                    <SelectLabel className="font-semibold text-primary">{group}</SelectLabel>
                                    {groupOptions.map(opt => (
                                      <SelectItem key={opt.value} value={opt.value}>
                                        {opt.label}
                                      </SelectItem>
                                    ))}
                                  </SelectGroup>
                                );
                              })}
                            </SelectContent>
                          </Select>
                          {formData.state && (
                            <p className="text-xs text-muted-foreground mt-1">
                              State: {formData.state} (auto-detected)
                            </p>
                          )}
                        </div>

                        <div>
                          <Label>Grade Level *</Label>
                          <Select value={formData.gradeLevel} onValueChange={(v) => setFormData({...formData, gradeLevel: v})}>
                            <SelectTrigger>
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              {GRADE_LEVELS.map(g => (
                                <SelectItem key={g} value={g}>{g}</SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>

                        <div>
                          <Label>Subject *</Label>
                          <Input
                            required
                            value={formData.subject}
                            onChange={(e) => setFormData({...formData, subject: e.target.value})}
                            placeholder="e.g., Mathematics, Physics"
                          />
                        </div>

                        <div>
                          <Label>Sub-Subject</Label>
                          <Input
                            value={formData.subSubject}
                            onChange={(e) => setFormData({...formData, subSubject: e.target.value})}
                            placeholder="e.g., Algebra, Mechanics"
                          />
                        </div>
                      </div>

                      <div>
                        <Label>Book Title *</Label>
                        <Input
                          required
                          value={formData.title}
                          onChange={(e) => setFormData({...formData, title: e.target.value})}
                          placeholder="Full book title"
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <Label>Publisher</Label>
                          <Input
                            value={formData.publisher}
                            onChange={(e) => setFormData({...formData, publisher: e.target.value})}
                            placeholder="e.g., NCERT, Pearson"
                          />
                        </div>

                        <div>
                          <Label>Edition</Label>
                          <Input
                            value={formData.edition}
                            onChange={(e) => setFormData({...formData, edition: e.target.value})}
                            placeholder="e.g., 2024 Edition"
                          />
                        </div>

                        <div>
                          <Label>Publication Year</Label>
                          <Input
                            type="number"
                            value={formData.publicationYear}
                            onChange={(e) => setFormData({...formData, publicationYear: e.target.value})}
                            placeholder="2024"
                          />
                        </div>

                        <div>
                          <Label>ISBN</Label>
                          <Input
                            value={formData.isbn}
                            onChange={(e) => setFormData({...formData, isbn: e.target.value})}
                            placeholder="ISBN number"
                          />
                        </div>
                      </div>

                      <div className="flex items-center space-x-2">
                        <Checkbox
                          id="isOfficial"
                          checked={formData.isOfficial}
                          onCheckedChange={(checked) => setFormData({...formData, isOfficial: checked as boolean})}
                        />
                        <Label htmlFor="isOfficial" className="cursor-pointer">
                          Official Board/NCERT Textbook
                        </Label>
                      </div>
                    </TabsContent>

                    <TabsContent value="image" className="space-y-4">
                      <div className="border-2 border-dashed rounded-lg p-8 text-center">
                        <FileUp className="w-12 h-12 mx-auto mb-4 text-muted-foreground" />
                        <Label htmlFor="index-upload" className="cursor-pointer">
                          <div className="space-y-2">
                            <p className="font-semibold">Upload Textbook Index Page</p>
                            <p className="text-sm text-muted-foreground">
                              AI will automatically extract all chapters and topics
                            </p>
                            {imageFile && (
                              <p className="text-sm text-primary">
                                Selected: {imageFile.name}
                              </p>
                            )}
                          </div>
                        </Label>
                        <Input
                          id="index-upload"
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => setImageFile(e.target.files?.[0] || null)}
                        />
                      </div>
                    </TabsContent>

                    <TabsContent value="chapters" className="space-y-4">
                      <div className="flex items-center justify-between">
                        <p className="text-sm text-muted-foreground">
                          Manually add chapters if not uploading index image
                        </p>
                        <Button type="button" size="sm" onClick={addChapter}>
                          <Plus className="w-4 h-4 mr-1" />
                          Add Chapter
                        </Button>
                      </div>

                      <ScrollArea className="h-[300px]">
                        <div className="space-y-4">
                          {chapters.map((chapter, index) => (
                            <Card key={index}>
                              <CardContent className="pt-4 space-y-3">
                                <div className="flex items-center justify-between">
                                  <Label>Chapter {index + 1}</Label>
                                  <Button
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => removeChapter(index)}
                                  >
                                    <X className="w-4 h-4" />
                                  </Button>
                                </div>
                                <Input
                                  placeholder="Chapter title"
                                  value={chapter.title}
                                  onChange={(e) => updateChapter(index, 'title', e.target.value)}
                                />
                                <Textarea
                                  placeholder="Topics (comma-separated)"
                                  value={chapter.topics?.join(', ') || ''}
                                  onChange={(e) => updateChapter(index, 'topics', e.target.value.split(',').map((t: string) => t.trim()))}
                                />
                              </CardContent>
                            </Card>
                          ))}
                        </div>
                      </ScrollArea>
                    </TabsContent>
                  </Tabs>

                  <div className="flex justify-end gap-2">
                    <Button type="button" variant="outline" onClick={() => setIsAddDialogOpen(false)}>
                      Cancel
                    </Button>
                    <Button type="submit" disabled={isUploading}>
                      {isUploading ? 'Creating...' : 'Create Reference'}
                    </Button>
                  </div>
                </form>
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
                  placeholder="Search by title, subject, or publisher..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>
            <Select value={filterCurriculum} onValueChange={setFilterCurriculum}>
              <SelectTrigger className="w-[220px]">
                <SelectValue placeholder="Curriculum" />
              </SelectTrigger>
              <SelectContent className="max-h-[400px]">
                <SelectItem value="all">All Curricula</SelectItem>
                {CURRICULUM_GROUPS.map(group => {
                  const groupOptions = CURRICULUM_OPTIONS.filter(opt => opt.group === group);
                  if (groupOptions.length === 0) return null;
                  
                  return (
                    <SelectGroup key={group}>
                      <SelectLabel className="font-semibold text-primary text-xs">{group}</SelectLabel>
                      {groupOptions.map(opt => (
                        <SelectItem key={opt.value} value={opt.value}>
                          {opt.value}
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  );
                })}
              </SelectContent>
            </Select>
            <Select value={filterGrade} onValueChange={setFilterGrade}>
              <SelectTrigger className="w-[150px]">
                <SelectValue placeholder="Grade" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Grades</SelectItem>
                {GRADE_LEVELS.map(g => (
                  <SelectItem key={g} value={g}>{g}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Table */}
          {loading ? (
            <div className="text-center py-8">Loading...</div>
          ) : filteredReferences.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              No reference textbooks found. Add your first reference!
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Book Title</TableHead>
                  <TableHead>Curriculum / Board</TableHead>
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
                        {ref.is_official && (
                          <Badge variant="secondary" className="ml-2">Official</Badge>
                        )}
                      </div>
                      {ref.publisher && (
                        <div className="text-xs text-muted-foreground">{ref.publisher}</div>
                      )}
                    </TableCell>
                    <TableCell>
                      <div className="font-medium">{ref.curriculum_type}</div>
                      {ref.state && (
                        <Badge variant="outline" className="text-xs mt-1">{ref.state}</Badge>
                      )}
                    </TableCell>
                    <TableCell>{ref.grade_level}</TableCell>
                    <TableCell>
                      {ref.subject}
                      {ref.sub_subject && <div className="text-xs text-muted-foreground">{ref.sub_subject}</div>}
                    </TableCell>
                    <TableCell>{ref.total_chapters}</TableCell>
                    <TableCell>
                      {ref.verified_at ? (
                        <Badge variant="outline" className="gap-1">
                          <CheckCircle2 className="w-3 h-3" />
                          Verified
                        </Badge>
                      ) : (
                        <Badge variant="outline" className="gap-1">
                          <AlertCircle className="w-3 h-3" />
                          Pending
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setSelectedReference(ref)}
                        >
                          <Eye className="w-4 h-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleDelete(ref.id)}
                        >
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
            <DialogDescription>
              {selectedReference?.publisher} • {selectedReference?.edition}
            </DialogDescription>
          </DialogHeader>

          {selectedReference && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <span className="text-muted-foreground">Curriculum:</span>
                  <div className="font-medium">{selectedReference.curriculum_type}</div>
                  {selectedReference.state && (
                    <Badge variant="outline" className="mt-1">{selectedReference.state}</Badge>
                  )}
                </div>
                <div>
                  <span className="text-muted-foreground">Grade:</span>
                  <div className="font-medium">{selectedReference.grade_level}</div>
                </div>
                <div>
                  <span className="text-muted-foreground">Subject:</span>
                  <div className="font-medium">{selectedReference.subject}</div>
                </div>
                <div>
                  <span className="text-muted-foreground">Total Chapters:</span>
                  <div className="font-medium">{selectedReference.total_chapters}</div>
                </div>
              </div>

              <div>
                <h4 className="font-semibold mb-2">Chapters & Topics</h4>
                <ScrollArea className="h-[300px]">
                  <div className="space-y-2">
                    {selectedReference.chapters.map((chapter: any, index: number) => (
                      <Card key={index}>
                        <CardContent className="pt-4">
                          <div className="font-medium mb-2">
                            Chapter {chapter.chapter_number}: {chapter.title}
                          </div>
                          {chapter.topics && chapter.topics.length > 0 && (
                            <div className="text-sm text-muted-foreground">
                              <ul className="list-disc list-inside space-y-1">
                                {chapter.topics.map((topic: string, i: number) => (
                                  <li key={i}>{topic}</li>
                                ))}
                              </ul>
                            </div>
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

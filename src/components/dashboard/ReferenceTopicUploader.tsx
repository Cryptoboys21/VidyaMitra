import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Progress } from "@/components/ui/progress";
import { toast } from "sonner";
import { 
  Upload, 
  ImagePlus,
  FileSpreadsheet,
  Sparkles,
  Plus,
  Trash2,
  Loader2,
  CheckCircle,
  AlertCircle,
  BookOpen,
  Save
} from "lucide-react";

interface ReferenceTextbook {
  id: string;
  book_title: string;
  subject: string;
  grade_level: string;
  curriculum_type: string;
  chapters: any;
  total_chapters: number;
  ai_tutor_function: string | null;
}

interface TopicEntry {
  topic_name: string;
  sub_topics: string[];
  difficulty_level: string;
  estimated_hours: number;
}

interface ChapterTopics {
  chapter_index: number;
  chapter_title: string;
  topics: TopicEntry[];
  existingTopicsCount: number;
}

interface ReferenceTopicUploaderProps {
  onComplete?: () => void;
}

export const ReferenceTopicUploader = ({ onComplete }: ReferenceTopicUploaderProps) => {
  const [textbooks, setTextbooks] = useState<ReferenceTextbook[]>([]);
  const [selectedTextbook, setSelectedTextbook] = useState<ReferenceTextbook | null>(null);
  const [chapterTopics, setChapterTopics] = useState<ChapterTopics[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploadMethod, setUploadMethod] = useState<'image' | 'manual' | 'csv' | 'ai'>('manual');
  
  // Image upload state
  const [uploadedImages, setUploadedImages] = useState<{ file: File; url: string }[]>([]);
  const [analyzing, setAnalyzing] = useState(false);
  
  // CSV state
  const [csvContent, setCsvContent] = useState('');
  
  // AI generation state
  const [generatingChapter, setGeneratingChapter] = useState<number | null>(null);

  const loadTextbooks = useCallback(async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('curriculum_textbook_references')
        .select('id, book_title, subject, grade_level, curriculum_type, chapters, total_chapters, ai_tutor_function')
        .gt('total_chapters', 0) // Only show textbooks with index uploaded
        .order('created_at', { ascending: false });

      if (error) throw error;
      setTextbooks(data || []);
    } catch (e: any) {
      toast.error("Failed to load textbooks: " + e.message);
    } finally {
      setLoading(false);
    }
  }, []);

  const loadExistingTopics = useCallback(async (textbook: ReferenceTextbook) => {
    try {
      const { data: existingTopics, error } = await supabase
        .from('reference_chapter_topics')
        .select('chapter_index')
        .eq('reference_textbook_id', textbook.id);

      if (error) throw error;

      // Count existing topics per chapter
      const topicCounts = new Map<number, number>();
      (existingTopics || []).forEach((t: any) => {
        const count = topicCounts.get(t.chapter_index) || 0;
        topicCounts.set(t.chapter_index, count + 1);
      });

      // Parse chapters
      const chapters = Array.isArray(textbook.chapters) ? textbook.chapters : [];
      
      const chaptersWithTopics: ChapterTopics[] = chapters.map((chapter: any, index: number) => {
        const chapterTitle = typeof chapter === 'string' 
          ? chapter 
          : chapter.title || chapter.name || `Chapter ${index + 1}`;
        
        return {
          chapter_index: index,
          chapter_title: chapterTitle,
          topics: [],
          existingTopicsCount: topicCounts.get(index) || 0
        };
      });

      setChapterTopics(chaptersWithTopics);
    } catch (e: any) {
      toast.error("Failed to load existing topics: " + e.message);
    }
  }, []);

  useEffect(() => {
    loadTextbooks();
  }, [loadTextbooks]);

  useEffect(() => {
    if (selectedTextbook) {
      loadExistingTopics(selectedTextbook);
    }
  }, [selectedTextbook, loadExistingTopics]);

  const handleTextbookSelect = (textbookId: string) => {
    const textbook = textbooks.find(t => t.id === textbookId);
    if (textbook) {
      setSelectedTextbook(textbook);
      setChapterTopics([]);
    }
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

  const analyzeTopicImages = async () => {
    if (!selectedTextbook || uploadedImages.length === 0) return;
    
    setAnalyzing(true);
    try {
      // Upload images first
      const uploadedUrls: string[] = [];
      for (const img of uploadedImages) {
        const fileExt = img.file.name.split('.').pop();
        const fileName = `${crypto.randomUUID()}.${fileExt}`;
        const filePath = `topic-uploads/${fileName}`;

        const { error: uploadError } = await supabase.storage
          .from('textbook-indices')
          .upload(filePath, img.file);

        if (uploadError) throw uploadError;

        // Use signed URL for private bucket access
        const { data: signedData, error: signedError } = await supabase.storage
          .from('textbook-indices')
          .createSignedUrl(filePath, 3600); // 1 hour expiry

        if (signedError) throw signedError;

        uploadedUrls.push(signedData.signedUrl);
      }

      // Call AI to extract topics
      const { data, error } = await supabase.functions.invoke('extract-topic-details', {
        body: {
          imageUrls: uploadedUrls,
          referenceTextbookId: selectedTextbook.id,
          subject: selectedTextbook.subject,
          gradeLevel: selectedTextbook.grade_level,
          curriculumType: selectedTextbook.curriculum_type,
          existingChapters: selectedTextbook.chapters
        }
      });

      if (error) throw error;

      if (data?.topics && Array.isArray(data.topics)) {
        // Group extracted topics by chapter
        const topicsByChapter = new Map<number, TopicEntry[]>();
        
        data.topics.forEach((topic: any) => {
          const chapterIndex = topic.chapter_index ?? 0;
          const existing = topicsByChapter.get(chapterIndex) || [];
          existing.push({
            topic_name: topic.topic_name,
            sub_topics: topic.sub_topics || [],
            difficulty_level: topic.difficulty_level || 'medium',
            estimated_hours: topic.estimated_hours || 1
          });
          topicsByChapter.set(chapterIndex, existing);
        });

        // Update chapter topics
        setChapterTopics(prev => prev.map(chapter => ({
          ...chapter,
          topics: topicsByChapter.get(chapter.chapter_index) || chapter.topics
        })));

        toast.success(`Extracted ${data.topics.length} topics from images`);
      }
    } catch (e: any) {
      toast.error("Failed to analyze images: " + e.message);
    } finally {
      setAnalyzing(false);
    }
  };

  const parseCSV = () => {
    if (!csvContent.trim()) {
      toast.error("Please paste CSV content");
      return;
    }

    try {
      const lines = csvContent.trim().split('\n');
      const topicsByChapter = new Map<number, TopicEntry[]>();

      lines.forEach((line, lineIndex) => {
        if (lineIndex === 0 && line.toLowerCase().includes('chapter')) return; // Skip header
        
        const parts = line.split(',').map(p => p.trim());
        if (parts.length >= 2) {
          const chapterIndex = parseInt(parts[0]) - 1; // 1-indexed in CSV
          const topicName = parts[1];
          const subTopics = parts[2] ? parts[2].split(';').map(s => s.trim()) : [];
          const difficulty = parts[3] || 'medium';

          if (!isNaN(chapterIndex) && topicName) {
            const existing = topicsByChapter.get(chapterIndex) || [];
            existing.push({
              topic_name: topicName,
              sub_topics: subTopics,
              difficulty_level: difficulty,
              estimated_hours: 1
            });
            topicsByChapter.set(chapterIndex, existing);
          }
        }
      });

      setChapterTopics(prev => prev.map(chapter => ({
        ...chapter,
        topics: topicsByChapter.get(chapter.chapter_index) || chapter.topics
      })));

      let totalTopics = 0;
      topicsByChapter.forEach(topics => totalTopics += topics.length);
      toast.success(`Parsed ${totalTopics} topics from CSV`);
    } catch (e: any) {
      toast.error("Failed to parse CSV: " + e.message);
    }
  };

  const generateTopicsForChapter = async (chapterIndex: number, chapterTitle: string) => {
    if (!selectedTextbook) return;
    
    setGeneratingChapter(chapterIndex);
    try {
      const { data, error } = await supabase.functions.invoke('generate-reference-topics', {
        body: {
          subject: selectedTextbook.subject,
          gradeLevel: selectedTextbook.grade_level,
          curriculumType: selectedTextbook.curriculum_type,
          chapterTitle: chapterTitle,
          chapterIndex: chapterIndex
        }
      });

      if (error) throw error;

      if (data?.topics && Array.isArray(data.topics)) {
        const generatedTopics: TopicEntry[] = data.topics.map((t: any) => ({
          topic_name: t.topic_name,
          sub_topics: t.sub_topics || [],
          difficulty_level: t.difficulty_level || 'medium',
          estimated_hours: t.estimated_hours || 1
        }));

        setChapterTopics(prev => prev.map(chapter => 
          chapter.chapter_index === chapterIndex 
            ? { ...chapter, topics: generatedTopics }
            : chapter
        ));

        toast.success(`Generated ${generatedTopics.length} topics for Chapter ${chapterIndex + 1}`);
      }
    } catch (e: any) {
      toast.error("Failed to generate topics: " + e.message);
    } finally {
      setGeneratingChapter(null);
    }
  };

  const addTopicToChapter = (chapterIndex: number) => {
    setChapterTopics(prev => prev.map(chapter => 
      chapter.chapter_index === chapterIndex 
        ? { 
            ...chapter, 
            topics: [...chapter.topics, { 
              topic_name: '', 
              sub_topics: [], 
              difficulty_level: 'medium',
              estimated_hours: 1
            }] 
          }
        : chapter
    ));
  };

  const updateTopic = (chapterIndex: number, topicIndex: number, field: keyof TopicEntry, value: any) => {
    setChapterTopics(prev => prev.map(chapter => {
      if (chapter.chapter_index !== chapterIndex) return chapter;
      
      const updatedTopics = [...chapter.topics];
      updatedTopics[topicIndex] = { ...updatedTopics[topicIndex], [field]: value };
      return { ...chapter, topics: updatedTopics };
    }));
  };

  const removeTopic = (chapterIndex: number, topicIndex: number) => {
    setChapterTopics(prev => prev.map(chapter => {
      if (chapter.chapter_index !== chapterIndex) return chapter;
      return { ...chapter, topics: chapter.topics.filter((_, i) => i !== topicIndex) };
    }));
  };

  const saveAllTopics = async () => {
    if (!selectedTextbook) return;
    
    // Collect all topics to save
    const allTopics: any[] = [];
    chapterTopics.forEach(chapter => {
      chapter.topics.forEach((topic, topicIndex) => {
        if (topic.topic_name.trim()) {
          allTopics.push({
            reference_textbook_id: selectedTextbook.id,
            chapter_index: chapter.chapter_index,
            chapter_title: chapter.chapter_title,
            topic_index: topicIndex,
            topic_name: topic.topic_name.trim(),
            sub_topics: topic.sub_topics,
            difficulty_level: topic.difficulty_level,
            estimated_hours: topic.estimated_hours,
            learning_objectives: [],
            prerequisite_topics: [],
            ai_tutor_function: selectedTextbook.ai_tutor_function
          });
        }
      });
    });

    if (allTopics.length === 0) {
      toast.error("No topics to save. Please add at least one topic.");
      return;
    }

    setSaving(true);
    try {
      const { error } = await supabase
        .from('reference_chapter_topics')
        .upsert(allTopics, {
          onConflict: 'reference_textbook_id,chapter_index,topic_index'
        });

      if (error) throw error;

      // Update textbook status
      await supabase
        .from('curriculum_textbook_references')
        .update({ 
          status: 'topics_added',
          topics_complete: true
        })
        .eq('id', selectedTextbook.id);

      toast.success(`Saved ${allTopics.length} topics successfully!`);
      
      if (onComplete) {
        onComplete();
      }
    } catch (e: any) {
      toast.error("Failed to save topics: " + e.message);
    } finally {
      setSaving(false);
    }
  };

  const getTotalTopicsCount = () => {
    return chapterTopics.reduce((sum, chapter) => sum + chapter.topics.length, 0);
  };

  const getChaptersWithTopicsCount = () => {
    return chapterTopics.filter(chapter => chapter.topics.length > 0).length;
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Upload className="h-5 w-5" />
          Topic Upload
        </CardTitle>
        <CardDescription>
          Add detailed topics for each chapter in a reference textbook
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Textbook Selection */}
        <div className="space-y-2">
          <Label>Select Reference Textbook (with index uploaded)</Label>
          <Select 
            value={selectedTextbook?.id || ''} 
            onValueChange={handleTextbookSelect}
          >
            <SelectTrigger>
              <SelectValue placeholder="Choose a textbook to add topics..." />
            </SelectTrigger>
            <SelectContent>
              {textbooks.map((textbook) => (
                <SelectItem key={textbook.id} value={textbook.id}>
                  <div className="flex items-center gap-2">
                    <span>{textbook.book_title}</span>
                    <Badge variant="outline" className="text-xs">
                      {textbook.total_chapters} chapters
                    </Badge>
                  </div>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {textbooks.length === 0 && !loading && (
            <p className="text-sm text-amber-600">
              <AlertCircle className="h-4 w-4 inline mr-1" />
              No textbooks with index found. Please upload an index first.
            </p>
          )}
        </div>

        {selectedTextbook && (
          <>
            {/* Progress Summary */}
            <div className="p-4 bg-muted/50 rounded-lg space-y-2">
              <div className="flex justify-between text-sm">
                <span>Topics Added</span>
                <span className="font-medium">{getTotalTopicsCount()} topics</span>
              </div>
              <Progress 
                value={(getChaptersWithTopicsCount() / chapterTopics.length) * 100} 
                className="h-2" 
              />
              <div className="text-xs text-muted-foreground">
                {getChaptersWithTopicsCount()} of {chapterTopics.length} chapters have topics
              </div>
            </div>

            {/* Upload Method Tabs */}
            <Tabs value={uploadMethod} onValueChange={(v) => setUploadMethod(v as any)}>
              <TabsList className="grid w-full grid-cols-4">
                <TabsTrigger value="manual" className="text-xs">
                  <Plus className="h-3 w-3 mr-1" />
                  Manual
                </TabsTrigger>
                <TabsTrigger value="image" className="text-xs">
                  <ImagePlus className="h-3 w-3 mr-1" />
                  From Image
                </TabsTrigger>
                <TabsTrigger value="csv" className="text-xs">
                  <FileSpreadsheet className="h-3 w-3 mr-1" />
                  CSV Import
                </TabsTrigger>
                <TabsTrigger value="ai" className="text-xs">
                  <Sparkles className="h-3 w-3 mr-1" />
                  AI Generate
                </TabsTrigger>
              </TabsList>

              {/* Image Upload */}
              <TabsContent value="image" className="space-y-4">
                <div className="border-2 border-dashed rounded-lg p-6 text-center bg-muted/30">
                  <ImagePlus className="w-10 h-10 mx-auto mb-3 text-muted-foreground" />
                  <Label htmlFor="topic-upload" className="cursor-pointer">
                    <span className="text-sm font-medium">Upload topic list images</span>
                    <p className="text-xs text-muted-foreground mt-1">
                      Upload images of syllabus or detailed topic lists
                    </p>
                    <Input
                      id="topic-upload"
                      type="file"
                      accept="image/*"
                      multiple
                      className="hidden"
                      onChange={handleImageSelect}
                    />
                  </Label>
                </div>

                {uploadedImages.length > 0 && (
                  <div className="space-y-2">
                    <div className="flex flex-wrap gap-2">
                      {uploadedImages.map((img, i) => (
                        <div key={i} className="relative w-20 h-20">
                          <img src={img.url} alt={`Upload ${i + 1}`} className="w-full h-full object-cover rounded" />
                          <Button
                            size="icon"
                            variant="destructive"
                            className="absolute -top-2 -right-2 w-5 h-5"
                            onClick={() => removeImage(i)}
                          >
                            <Trash2 className="w-3 h-3" />
                          </Button>
                        </div>
                      ))}
                    </div>
                    <Button onClick={analyzeTopicImages} disabled={analyzing} className="w-full">
                      {analyzing ? (
                        <>
                          <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                          Analyzing...
                        </>
                      ) : (
                        <>
                          <Sparkles className="w-4 h-4 mr-2" />
                          Extract Topics from Images
                        </>
                      )}
                    </Button>
                  </div>
                )}
              </TabsContent>

              {/* CSV Import */}
              <TabsContent value="csv" className="space-y-4">
                <div className="space-y-2">
                  <Label>Paste CSV Content</Label>
                  <Textarea
                    placeholder="chapter,topic_name,sub_topics,difficulty&#10;1,Introduction to Algebra,Variables;Constants;Expressions,easy&#10;1,Linear Equations,One variable;Two variables,medium"
                    value={csvContent}
                    onChange={(e) => setCsvContent(e.target.value)}
                    rows={6}
                  />
                  <p className="text-xs text-muted-foreground">
                    Format: chapter_number, topic_name, sub_topics (semicolon separated), difficulty
                  </p>
                  <Button onClick={parseCSV} className="w-full">
                    <FileSpreadsheet className="w-4 h-4 mr-2" />
                    Parse CSV
                  </Button>
                </div>
              </TabsContent>

              {/* AI Generate */}
              <TabsContent value="ai" className="space-y-4">
                <div className="p-4 bg-primary/5 rounded-lg">
                  <p className="text-sm">
                    <Sparkles className="h-4 w-4 inline mr-1 text-primary" />
                    AI will generate topics based on chapter titles and curriculum standards.
                    Click the generate button next to each chapter below.
                  </p>
                </div>
              </TabsContent>

              {/* Manual Entry - Default View */}
              <TabsContent value="manual" className="space-y-4">
                <p className="text-sm text-muted-foreground">
                  Add topics manually for each chapter. Click "Add Topic" to create new entries.
                </p>
              </TabsContent>
            </Tabs>

            {/* Chapters with Topics */}
            <div className="space-y-2">
              <Label>Chapters & Topics</Label>
              <ScrollArea className="h-[400px] border rounded-lg">
                <Accordion type="multiple" className="p-4">
                  {chapterTopics.map((chapter) => (
                    <AccordionItem 
                      key={chapter.chapter_index} 
                      value={`chapter-${chapter.chapter_index}`}
                    >
                      <AccordionTrigger className="hover:no-underline">
                        <div className="flex items-center gap-3 flex-1 text-left">
                          <span className="font-medium">
                            Ch {chapter.chapter_index + 1}: {chapter.chapter_title}
                          </span>
                          <Badge variant={chapter.topics.length > 0 ? "default" : chapter.existingTopicsCount > 0 ? "secondary" : "outline"}>
                            {chapter.topics.length > 0 
                              ? `${chapter.topics.length} new` 
                              : chapter.existingTopicsCount > 0 
                                ? `${chapter.existingTopicsCount} existing`
                                : 'No topics'}
                          </Badge>
                        </div>
                      </AccordionTrigger>
                      <AccordionContent className="space-y-3 pt-2">
                        {chapter.existingTopicsCount > 0 && chapter.topics.length === 0 && (
                          <div className="p-2 bg-green-500/10 rounded text-sm text-green-700">
                            <CheckCircle className="h-4 w-4 inline mr-1" />
                            This chapter already has {chapter.existingTopicsCount} topics saved.
                          </div>
                        )}

                        {chapter.topics.map((topic, topicIndex) => (
                          <div key={topicIndex} className="p-3 border rounded-lg space-y-2 bg-background">
                            <div className="flex gap-2">
                              <Input
                                placeholder="Topic name"
                                value={topic.topic_name}
                                onChange={(e) => updateTopic(chapter.chapter_index, topicIndex, 'topic_name', e.target.value)}
                                className="flex-1"
                              />
                              <Select 
                                value={topic.difficulty_level}
                                onValueChange={(v) => updateTopic(chapter.chapter_index, topicIndex, 'difficulty_level', v)}
                              >
                                <SelectTrigger className="w-28">
                                  <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="easy">Easy</SelectItem>
                                  <SelectItem value="medium">Medium</SelectItem>
                                  <SelectItem value="hard">Hard</SelectItem>
                                </SelectContent>
                              </Select>
                              <Button 
                                size="icon" 
                                variant="ghost"
                                onClick={() => removeTopic(chapter.chapter_index, topicIndex)}
                              >
                                <Trash2 className="h-4 w-4 text-destructive" />
                              </Button>
                            </div>
                            <Input
                              placeholder="Sub-topics (comma separated)"
                              value={topic.sub_topics.join(', ')}
                              onChange={(e) => updateTopic(
                                chapter.chapter_index, 
                                topicIndex, 
                                'sub_topics', 
                                e.target.value.split(',').map(s => s.trim()).filter(Boolean)
                              )}
                              className="text-sm"
                            />
                          </div>
                        ))}

                        <div className="flex gap-2">
                          <Button 
                            size="sm" 
                            variant="outline"
                            onClick={() => addTopicToChapter(chapter.chapter_index)}
                          >
                            <Plus className="h-3 w-3 mr-1" />
                            Add Topic
                          </Button>
                          <Button 
                            size="sm" 
                            variant="secondary"
                            onClick={() => generateTopicsForChapter(chapter.chapter_index, chapter.chapter_title)}
                            disabled={generatingChapter === chapter.chapter_index}
                          >
                            {generatingChapter === chapter.chapter_index ? (
                              <Loader2 className="h-3 w-3 mr-1 animate-spin" />
                            ) : (
                              <Sparkles className="h-3 w-3 mr-1" />
                            )}
                            AI Generate
                          </Button>
                        </div>
                      </AccordionContent>
                    </AccordionItem>
                  ))}
                </Accordion>
              </ScrollArea>
            </div>

            {/* Save Button */}
            <Button 
              onClick={saveAllTopics} 
              disabled={saving || getTotalTopicsCount() === 0}
              className="w-full"
              size="lg"
            >
              {saving ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Saving...
                </>
              ) : (
                <>
                  <Save className="w-4 h-4 mr-2" />
                  Save All Topics ({getTotalTopicsCount()})
                </>
              )}
            </Button>
          </>
        )}
      </CardContent>
    </Card>
  );
};

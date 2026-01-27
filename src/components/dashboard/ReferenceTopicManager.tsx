import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { toast } from "sonner";
import { 
  BookOpen, 
  Plus, 
  Trash2, 
  Edit, 
  Save, 
  Loader2,
  Sparkles,
  CheckCircle,
  AlertCircle,
  Globe,
  FileEdit,
  Clock
} from "lucide-react";

interface ReferenceTextbook {
  id: string;
  book_title: string;
  subject: string;
  grade_level: string;
  curriculum_type: string;
  chapters: any;
  ai_tutor_function: string | null;
  status: string | null;
  topics_complete: boolean | null;
  published_at: string | null;
  total_chapters: number;
}

interface ReferenceTopic {
  id: string;
  reference_textbook_id: string;
  chapter_index: number;
  chapter_title: string;
  topic_index: number;
  topic_name: string;
  sub_topics: string[];
  learning_objectives: string[];
  estimated_hours: number;
  prerequisite_topics: string[];
  difficulty_level: string;
  ai_tutor_function: string | null;
}

interface ChapterWithTopics {
  chapter_index: number;
  chapter_title: string;
  topics: ReferenceTopic[];
}

const AI_TUTOR_OPTIONS = [
  { value: 'tutor-math', label: 'Mathematics Tutor' },
  { value: 'tutor-physics', label: 'Physics Tutor' },
  { value: 'tutor-chemistry', label: 'Chemistry Tutor' },
  { value: 'tutor-biology', label: 'Biology Tutor' },
  { value: 'tutor-science', label: 'Science Tutor (Combined)' },
  { value: 'tutor-history', label: 'History Tutor' },
  { value: 'tutor-geography', label: 'Geography Tutor' },
  { value: 'tutor-economics', label: 'Economics Tutor' },
  { value: 'tutor-english', label: 'English Tutor' },
  { value: 'tutor-hindi', label: 'Hindi Tutor' },
  { value: 'tutor-computer-science', label: 'Computer Science Tutor' },
  { value: 'tutor-accountancy', label: 'Accountancy Tutor' },
  { value: 'tutor-business-studies', label: 'Business Studies Tutor' },
  { value: 'chat-with-tutor', label: 'General Tutor (Default)' },
];

const DIFFICULTY_OPTIONS = ['easy', 'medium', 'hard', 'advanced'];

export const ReferenceTopicManager = () => {
  const [textbooks, setTextbooks] = useState<ReferenceTextbook[]>([]);
  const [selectedTextbook, setSelectedTextbook] = useState<ReferenceTextbook | null>(null);
  const [chaptersWithTopics, setChaptersWithTopics] = useState<ChapterWithTopics[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadingTopics, setLoadingTopics] = useState(false);
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [editingTopic, setEditingTopic] = useState<ReferenceTopic | null>(null);
  const [selectedChapterIndex, setSelectedChapterIndex] = useState<number | null>(null);
  const [generatingTopics, setGeneratingTopics] = useState(false);

  // Form state for new/edit topic
  const [topicForm, setTopicForm] = useState({
    topic_name: '',
    sub_topics: '',
    learning_objectives: '',
    estimated_hours: 1,
    prerequisite_topics: '',
    difficulty_level: 'medium',
    ai_tutor_function: ''
  });

  // Load reference textbooks
  const loadTextbooks = useCallback(async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('curriculum_textbook_references')
        .select('id, book_title, subject, grade_level, curriculum_type, chapters, ai_tutor_function, status, topics_complete, published_at, total_chapters')
        .order('subject', { ascending: true });

      if (error) throw error;
      setTextbooks(data || []);
    } catch (e: any) {
      toast.error("Failed to load textbooks: " + e.message);
    } finally {
      setLoading(false);
    }
  }, []);

  // Load topics for selected textbook
  const loadTopicsForTextbook = useCallback(async (textbook: ReferenceTextbook) => {
    setLoadingTopics(true);
    try {
      const { data: topicsData, error } = await supabase
        .from('reference_chapter_topics')
        .select('*')
        .eq('reference_textbook_id', textbook.id)
        .order('chapter_index', { ascending: true })
        .order('topic_index', { ascending: true });

      if (error) throw error;

      // Parse chapters from textbook
      const chapters = Array.isArray(textbook.chapters) ? textbook.chapters : [];
      
      // Group topics by chapter
      const chaptersMap = new Map<number, ChapterWithTopics>();
      
      chapters.forEach((chapter: any, index: number) => {
        const chapterTitle = typeof chapter === 'string' 
          ? chapter 
          : chapter.title || chapter.name || `Chapter ${index + 1}`;
        
        chaptersMap.set(index, {
          chapter_index: index,
          chapter_title: chapterTitle,
          topics: []
        });
      });

      // Add topics to their chapters
      (topicsData || []).forEach((topic: any) => {
        const chapter = chaptersMap.get(topic.chapter_index);
        if (chapter) {
          chapter.topics.push({
            ...topic,
            sub_topics: topic.sub_topics || [],
            learning_objectives: topic.learning_objectives || [],
            prerequisite_topics: topic.prerequisite_topics || []
          });
        }
      });

      setChaptersWithTopics(Array.from(chaptersMap.values()));
    } catch (e: any) {
      toast.error("Failed to load topics: " + e.message);
    } finally {
      setLoadingTopics(false);
    }
  }, []);

  useEffect(() => {
    loadTextbooks();
  }, [loadTextbooks]);

  useEffect(() => {
    if (selectedTextbook) {
      loadTopicsForTextbook(selectedTextbook);
    }
  }, [selectedTextbook, loadTopicsForTextbook]);

  // Get suggested tutor based on subject
  const getSuggestedTutor = (subject: string): string => {
    const subjectLower = subject.toLowerCase();
    const tutorMap: Record<string, string> = {
      'math': 'tutor-math',
      'mathematics': 'tutor-math',
      'physics': 'tutor-physics',
      'chemistry': 'tutor-chemistry',
      'biology': 'tutor-biology',
      'science': 'tutor-science',
      'general science': 'tutor-science',
      'integrated science': 'tutor-science',
      'natural science': 'tutor-science',
      'history': 'tutor-history',
      'geography': 'tutor-geography',
      'economics': 'tutor-economics',
      'english': 'tutor-english',
      'hindi': 'tutor-hindi',
      'computer': 'tutor-computer-science',
      'accountancy': 'tutor-accountancy',
      'business': 'tutor-business-studies',
    };

    for (const [key, tutor] of Object.entries(tutorMap)) {
      if (subjectLower.includes(key)) {
        return tutor;
      }
    }
    return 'chat-with-tutor';
  };

  // Handle textbook selection
  const handleSelectTextbook = (textbookId: string) => {
    const textbook = textbooks.find(t => t.id === textbookId);
    if (textbook) {
      setSelectedTextbook(textbook);
      // Set default tutor if not set
      if (!textbook.ai_tutor_function) {
        const suggestedTutor = getSuggestedTutor(textbook.subject);
        updateTextbookTutor(textbook.id, suggestedTutor);
      }
    }
  };

  // Update textbook's default tutor
  const updateTextbookTutor = async (textbookId: string, tutorFunction: string) => {
    try {
      const { error } = await supabase
        .from('curriculum_textbook_references')
        .update({ ai_tutor_function: tutorFunction })
        .eq('id', textbookId);

      if (error) throw error;
      
      // Update local state
      setTextbooks(prev => prev.map(t => 
        t.id === textbookId ? { ...t, ai_tutor_function: tutorFunction } : t
      ));
      
      if (selectedTextbook?.id === textbookId) {
        setSelectedTextbook(prev => prev ? { ...prev, ai_tutor_function: tutorFunction } : null);
      }
    } catch (e: any) {
      toast.error("Failed to update tutor: " + e.message);
    }
  };

  // Open add topic dialog
  const openAddTopicDialog = (chapterIndex: number) => {
    setSelectedChapterIndex(chapterIndex);
    setEditingTopic(null);
    const chapter = chaptersWithTopics.find(c => c.chapter_index === chapterIndex);
    const nextTopicIndex = chapter ? chapter.topics.length : 0;
    
    setTopicForm({
      topic_name: '',
      sub_topics: '',
      learning_objectives: '',
      estimated_hours: 1,
      prerequisite_topics: '',
      difficulty_level: 'medium',
      ai_tutor_function: selectedTextbook?.ai_tutor_function || ''
    });
    setShowAddDialog(true);
  };

  // Open edit topic dialog
  const openEditTopicDialog = (topic: ReferenceTopic) => {
    setEditingTopic(topic);
    setSelectedChapterIndex(topic.chapter_index);
    setTopicForm({
      topic_name: topic.topic_name,
      sub_topics: (topic.sub_topics || []).join('\n'),
      learning_objectives: (topic.learning_objectives || []).join('\n'),
      estimated_hours: topic.estimated_hours || 1,
      prerequisite_topics: (topic.prerequisite_topics || []).join('\n'),
      difficulty_level: topic.difficulty_level || 'medium',
      ai_tutor_function: topic.ai_tutor_function || selectedTextbook?.ai_tutor_function || ''
    });
    setShowAddDialog(true);
  };

  // Save topic
  const saveTopic = async () => {
    if (!selectedTextbook || selectedChapterIndex === null) return;
    if (!topicForm.topic_name.trim()) {
      toast.error("Topic name is required");
      return;
    }

    try {
      const chapter = chaptersWithTopics.find(c => c.chapter_index === selectedChapterIndex);
      const chapterTitle = chapter?.chapter_title || `Chapter ${selectedChapterIndex + 1}`;
      
      const topicData = {
        reference_textbook_id: selectedTextbook.id,
        chapter_index: selectedChapterIndex,
        chapter_title: chapterTitle,
        topic_index: editingTopic ? editingTopic.topic_index : (chapter?.topics.length || 0),
        topic_name: topicForm.topic_name.trim(),
        sub_topics: topicForm.sub_topics.split('\n').filter(s => s.trim()),
        learning_objectives: topicForm.learning_objectives.split('\n').filter(s => s.trim()),
        estimated_hours: topicForm.estimated_hours,
        prerequisite_topics: topicForm.prerequisite_topics.split('\n').filter(s => s.trim()),
        difficulty_level: topicForm.difficulty_level,
        ai_tutor_function: topicForm.ai_tutor_function || null
      };

      if (editingTopic) {
        const { error } = await supabase
          .from('reference_chapter_topics')
          .update(topicData)
          .eq('id', editingTopic.id);
        
        if (error) throw error;
        toast.success("Topic updated successfully");
      } else {
        const { error } = await supabase
          .from('reference_chapter_topics')
          .insert(topicData);
        
        if (error) throw error;
        toast.success("Topic added successfully");
      }

      setShowAddDialog(false);
      loadTopicsForTextbook(selectedTextbook);
    } catch (e: any) {
      toast.error("Failed to save topic: " + e.message);
    }
  };

  // Delete topic
  const deleteTopic = async (topicId: string) => {
    if (!confirm("Are you sure you want to delete this topic?")) return;
    
    try {
      const { error } = await supabase
        .from('reference_chapter_topics')
        .delete()
        .eq('id', topicId);

      if (error) throw error;
      toast.success("Topic deleted");
      
      if (selectedTextbook) {
        loadTopicsForTextbook(selectedTextbook);
      }
    } catch (e: any) {
      toast.error("Failed to delete topic: " + e.message);
    }
  };

  // AI Generate topics for a chapter
  const generateTopicsForChapter = async (chapterIndex: number, chapterTitle: string) => {
    if (!selectedTextbook) return;
    
    setGeneratingTopics(true);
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
        // Insert generated topics
        const topicsToInsert = data.topics.map((topic: any, index: number) => ({
          reference_textbook_id: selectedTextbook.id,
          chapter_index: chapterIndex,
          chapter_title: chapterTitle,
          topic_index: index,
          topic_name: topic.topic_name,
          sub_topics: topic.sub_topics || [],
          learning_objectives: topic.learning_objectives || [],
          estimated_hours: topic.estimated_hours || 1,
          difficulty_level: topic.difficulty_level || 'medium',
          ai_tutor_function: selectedTextbook.ai_tutor_function
        }));

        const { error: insertError } = await supabase
          .from('reference_chapter_topics')
          .upsert(topicsToInsert, {
            onConflict: 'reference_textbook_id,chapter_index,topic_index'
          });

        if (insertError) throw insertError;
        
        toast.success(`Generated ${topicsToInsert.length} topics for ${chapterTitle}`);
        loadTopicsForTextbook(selectedTextbook);
      }
    } catch (e: any) {
      toast.error("Failed to generate topics: " + e.message);
    } finally {
      setGeneratingTopics(false);
    }
  };

  // Get topic count stats
  const getTopicStats = () => {
    const totalTopics = chaptersWithTopics.reduce((sum, ch) => sum + ch.topics.length, 0);
    const chaptersWithTopicsCount = chaptersWithTopics.filter(c => c.topics.length > 0).length;
    return { totalTopics, chaptersWithTopicsCount, totalChapters: chaptersWithTopics.length };
  };

  // Publish the reference textbook
  const publishReference = async () => {
    if (!selectedTextbook) return;
    
    try {
      const { error } = await supabase
        .from('curriculum_textbook_references')
        .update({ 
          status: 'published',
          published_at: new Date().toISOString(),
          topics_complete: true
        })
        .eq('id', selectedTextbook.id);

      if (error) throw error;
      
      // Update local state
      const updated = { ...selectedTextbook, status: 'published', published_at: new Date().toISOString(), topics_complete: true };
      setSelectedTextbook(updated);
      setTextbooks(prev => prev.map(t => t.id === selectedTextbook.id ? updated : t));
      
      toast.success("Reference textbook published successfully!");
    } catch (e: any) {
      toast.error("Failed to publish: " + e.message);
    }
  };

  // Unpublish (revert to draft)
  const unpublishReference = async () => {
    if (!selectedTextbook) return;
    
    try {
      const { error } = await supabase
        .from('curriculum_textbook_references')
        .update({ 
          status: 'draft',
          published_at: null
        })
        .eq('id', selectedTextbook.id);

      if (error) throw error;
      
      // Update local state
      const updated = { ...selectedTextbook, status: 'draft', published_at: null };
      setSelectedTextbook(updated);
      setTextbooks(prev => prev.map(t => t.id === selectedTextbook.id ? updated : t));
      
      toast.success("Reference textbook reverted to draft");
    } catch (e: any) {
      toast.error("Failed to unpublish: " + e.message);
    }
  };

  // Check publish readiness
  const getPublishReadiness = () => {
    if (!selectedTextbook) return { ready: false, checks: [] };
    
    const stats = getTopicStats();
    const checks = [
      { label: `Has chapters extracted (${stats.totalChapters} chapters)`, passed: stats.totalChapters > 0 },
      { label: `Has topics added (${stats.totalTopics} topics)`, passed: stats.totalTopics > 0 },
      { label: `All chapters have topics (${stats.chaptersWithTopicsCount}/${stats.totalChapters})`, passed: stats.chaptersWithTopicsCount === stats.totalChapters && stats.totalChapters > 0 },
      { label: 'AI tutor assigned', passed: !!selectedTextbook.ai_tutor_function }
    ];
    
    const ready = checks.filter(c => c.passed).length >= 2; // At least chapters and some topics
    return { ready, checks };
  };

  const isPublished = selectedTextbook?.status === 'published';
  const { ready: canPublish, checks: readinessChecks } = getPublishReadiness();

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <BookOpen className="h-5 w-5" />
            Reference Topic Manager
          </CardTitle>
          <CardDescription>
            Add detailed topics for each chapter in reference textbooks. These topics will automatically populate student textbooks.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Textbook Selection */}
          <div className="space-y-2">
            <Label>Select Reference Textbook</Label>
            <Select 
              value={selectedTextbook?.id || ''} 
              onValueChange={handleSelectTextbook}
            >
              <SelectTrigger>
                <SelectValue placeholder="Choose a textbook to manage topics..." />
              </SelectTrigger>
              <SelectContent>
                {textbooks.map((textbook) => (
                  <SelectItem key={textbook.id} value={textbook.id}>
                    {textbook.book_title} - {textbook.subject} ({textbook.grade_level})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Textbook Tutor Setting */}
          {selectedTextbook && (
            <div className="space-y-2 p-4 bg-muted/50 rounded-lg">
              <Label>Default AI Tutor for this Subject</Label>
              <Select 
                value={selectedTextbook.ai_tutor_function || ''} 
                onValueChange={(value) => updateTextbookTutor(selectedTextbook.id, value)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select AI tutor..." />
                </SelectTrigger>
                <SelectContent>
                  {AI_TUTOR_OPTIONS.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground">
                This tutor will be used for all topics in this textbook unless overridden per topic.
              </p>
            </div>
          )}

          {/* Publish Status Card */}
          {selectedTextbook && (
            <Card className={isPublished ? "border-green-500/50 bg-green-500/5" : "border-amber-500/50 bg-amber-500/5"}>
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-base flex items-center gap-2">
                    {isPublished ? (
                      <>
                        <Globe className="h-4 w-4 text-green-600" />
                        <span className="text-green-700 dark:text-green-400">Published</span>
                      </>
                    ) : (
                      <>
                        <FileEdit className="h-4 w-4 text-amber-600" />
                        <span className="text-amber-700 dark:text-amber-400">Draft</span>
                      </>
                    )}
                  </CardTitle>
                  {isPublished && selectedTextbook.published_at && (
                    <span className="text-xs text-muted-foreground flex items-center gap-1">
                      <Clock className="h-3 w-3" />
                      {new Date(selectedTextbook.published_at).toLocaleDateString()}
                    </span>
                  )}
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* Readiness Checklist */}
                <div className="space-y-2">
                  <p className="text-sm font-medium">Readiness Check:</p>
                  {readinessChecks.map((check, idx) => (
                    <div key={idx} className="flex items-center gap-2 text-sm">
                      {check.passed ? (
                        <CheckCircle className="h-4 w-4 text-green-600" />
                      ) : (
                        <div className="h-4 w-4 rounded-full border-2 border-muted-foreground/30" />
                      )}
                      <span className={check.passed ? "text-foreground" : "text-muted-foreground"}>
                        {check.label}
                      </span>
                    </div>
                  ))}
                </div>

                {/* Action Buttons */}
                <div className="flex gap-2 pt-2 border-t">
                  {isPublished ? (
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button variant="outline" size="sm">
                          <FileEdit className="h-4 w-4 mr-1" />
                          Revert to Draft
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Revert to Draft?</AlertDialogTitle>
                          <AlertDialogDescription>
                            This will unpublish the reference textbook. Students using this reference may be affected.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Cancel</AlertDialogCancel>
                          <AlertDialogAction onClick={unpublishReference}>
                            Revert to Draft
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  ) : (
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button 
                          size="sm" 
                          disabled={!canPublish}
                          className="bg-green-600 hover:bg-green-700"
                        >
                          <Globe className="h-4 w-4 mr-1" />
                          Publish Reference
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Publish Reference?</AlertDialogTitle>
                          <AlertDialogDescription>
                            This will make the reference textbook available to students. The topics will automatically populate in student textbooks matching this reference.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Cancel</AlertDialogCancel>
                          <AlertDialogAction onClick={publishReference} className="bg-green-600 hover:bg-green-700">
                            Publish
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  )}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Chapters and Topics */}
          {loadingTopics ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="h-6 w-6 animate-spin mr-2" />
              Loading topics...
            </div>
          ) : selectedTextbook && chaptersWithTopics.length > 0 ? (
            <Accordion type="multiple" className="space-y-2">
              {chaptersWithTopics.map((chapter) => (
                <AccordionItem 
                  key={chapter.chapter_index} 
                  value={`chapter-${chapter.chapter_index}`}
                  className="border rounded-lg px-4"
                >
                  <AccordionTrigger className="hover:no-underline">
                    <div className="flex items-center gap-3 flex-1">
                      <span className="font-medium">
                        Chapter {chapter.chapter_index + 1}: {chapter.chapter_title}
                      </span>
                      <Badge variant={chapter.topics.length > 0 ? "default" : "secondary"}>
                        {chapter.topics.length} topics
                      </Badge>
                      {chapter.topics.length === 0 && (
                        <Badge variant="outline" className="text-amber-600 border-amber-600">
                          <AlertCircle className="h-3 w-3 mr-1" />
                          Needs topics
                        </Badge>
                      )}
                    </div>
                  </AccordionTrigger>
                  <AccordionContent className="pt-4 space-y-4">
                    {/* Topics list */}
                    {chapter.topics.length > 0 ? (
                      <div className="space-y-2">
                        {chapter.topics.map((topic) => (
                          <div 
                            key={topic.id}
                            className="flex items-center justify-between p-3 bg-background border rounded-lg"
                          >
                            <div className="flex-1">
                              <div className="flex items-center gap-2">
                                <span className="text-sm text-muted-foreground">
                                  {topic.topic_index + 1}.
                                </span>
                                <span className="font-medium">{topic.topic_name}</span>
                                <Badge variant="outline" className="text-xs">
                                  {topic.difficulty_level}
                                </Badge>
                              </div>
                              {topic.sub_topics && topic.sub_topics.length > 0 && (
                                <p className="text-xs text-muted-foreground mt-1">
                                  Sub-topics: {topic.sub_topics.join(', ')}
                                </p>
                              )}
                            </div>
                            <div className="flex items-center gap-2">
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => openEditTopicDialog(topic)}
                              >
                                <Edit className="h-4 w-4" />
                              </Button>
                              <Button
                                size="sm"
                                variant="ghost"
                                className="text-destructive"
                                onClick={() => deleteTopic(topic.id)}
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-sm text-muted-foreground text-center py-4">
                        No topics added yet. Add topics manually or use AI generation.
                      </p>
                    )}

                    {/* Action buttons */}
                    <div className="flex gap-2 pt-2 border-t">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => openAddTopicDialog(chapter.chapter_index)}
                      >
                        <Plus className="h-4 w-4 mr-1" />
                        Add Topic
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => generateTopicsForChapter(chapter.chapter_index, chapter.chapter_title)}
                        disabled={generatingTopics}
                      >
                        {generatingTopics ? (
                          <Loader2 className="h-4 w-4 mr-1 animate-spin" />
                        ) : (
                          <Sparkles className="h-4 w-4 mr-1" />
                        )}
                        AI Generate Topics
                      </Button>
                    </div>
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          ) : selectedTextbook ? (
            <div className="text-center py-8 text-muted-foreground">
              No chapters found in this textbook. Please upload the textbook index first.
            </div>
          ) : (
            <div className="text-center py-8 text-muted-foreground">
              Select a reference textbook above to manage its topics.
            </div>
          )}
        </CardContent>
      </Card>

      {/* Add/Edit Topic Dialog */}
      <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>
              {editingTopic ? 'Edit Topic' : 'Add New Topic'}
            </DialogTitle>
            <DialogDescription>
              {editingTopic 
                ? 'Update the topic details below.'
                : 'Add a new topic to this chapter.'
              }
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="topic_name">Topic Name *</Label>
              <Input
                id="topic_name"
                value={topicForm.topic_name}
                onChange={(e) => setTopicForm(prev => ({ ...prev, topic_name: e.target.value }))}
                placeholder="e.g., Introduction to Sets"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="sub_topics">Sub-topics (one per line)</Label>
              <Textarea
                id="sub_topics"
                value={topicForm.sub_topics}
                onChange={(e) => setTopicForm(prev => ({ ...prev, sub_topics: e.target.value }))}
                placeholder="Types of Sets&#10;Set Notation&#10;Venn Diagrams"
                rows={3}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="learning_objectives">Learning Objectives (one per line)</Label>
              <Textarea
                id="learning_objectives"
                value={topicForm.learning_objectives}
                onChange={(e) => setTopicForm(prev => ({ ...prev, learning_objectives: e.target.value }))}
                placeholder="Understand the concept of sets&#10;Identify different types of sets&#10;Apply set notation correctly"
                rows={3}
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="difficulty">Difficulty Level</Label>
                <Select 
                  value={topicForm.difficulty_level} 
                  onValueChange={(value) => setTopicForm(prev => ({ ...prev, difficulty_level: value }))}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {DIFFICULTY_OPTIONS.map((diff) => (
                      <SelectItem key={diff} value={diff}>
                        {diff.charAt(0).toUpperCase() + diff.slice(1)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="estimated_hours">Est. Hours</Label>
                <Input
                  id="estimated_hours"
                  type="number"
                  min={0.5}
                  step={0.5}
                  value={topicForm.estimated_hours}
                  onChange={(e) => setTopicForm(prev => ({ ...prev, estimated_hours: parseFloat(e.target.value) || 1 }))}
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="ai_tutor">AI Tutor (optional override)</Label>
              <Select 
                value={topicForm.ai_tutor_function} 
                onValueChange={(value) => setTopicForm(prev => ({ ...prev, ai_tutor_function: value }))}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Use textbook default" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="">Use textbook default</SelectItem>
                  {AI_TUTOR_OPTIONS.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setShowAddDialog(false)}>
              Cancel
            </Button>
            <Button onClick={saveTopic}>
              <Save className="h-4 w-4 mr-1" />
              {editingTopic ? 'Update Topic' : 'Add Topic'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default ReferenceTopicManager;

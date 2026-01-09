import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Plus, BookOpen, Loader2, CheckCircle2, Clock, AlertCircle, ChevronRight, Trash2, RotateCcw } from "lucide-react";
import BookIndexUploaderWrapper from "./BookIndexUploaderWrapper";

interface StudentTextbook {
  id: string;
  student_id: string;
  textbook_index_id: string;
  subject: string;
  is_active: boolean;
  total_chapters: number;
  completed_chapters: number;
  current_chapter_index: number;
  created_at: string;
  textbook_indices: {
    id: string;
    subject: string;
    extracted_chapters: any;
    processing_status: string;
    image_url: string | null;
  } | null;
}

interface SubjectTextbooksManagerProps {
  profile: any;
  onNavigateToSubject: (textbookId: string, subject: string) => void;
}

const subjectIcons: Record<string, string> = {
  'Math': '📐',
  'Physics': '⚛️',
  'Chemistry': '🧪',
  'Biology': '🧬',
  'History': '📜',
  'Geography': '🌍',
  'English': '📝',
  'Hindi': '🔤',
  'Economics': '📊',
  'Computer Science': '💻',
  'default': '📚'
};

export default function SubjectTextbooksManager({ profile, onNavigateToSubject }: SubjectTextbooksManagerProps) {
  const [textbooks, setTextbooks] = useState<StudentTextbook[]>([]);
  const [loading, setLoading] = useState(true);
  const [showUploadDialog, setShowUploadDialog] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  useEffect(() => {
    loadTextbooks();
  }, [profile.id]);

  const loadTextbooks = async () => {
    try {
      setLoading(true);
      
      // First get student_textbooks
      const { data: studentTextbooks, error: stError } = await supabase
        .from('student_textbooks')
        .select('*')
        .eq('student_id', profile.id)
        .eq('is_active', true)
        .order('created_at', { ascending: false });

      if (stError) throw stError;

      if (!studentTextbooks || studentTextbooks.length === 0) {
        setTextbooks([]);
        setLoading(false);
        return;
      }

      // Then get textbook_indices for these textbooks
      const textbookIndexIds = studentTextbooks.map(t => t.textbook_index_id);
      const { data: indices, error: indicesError } = await supabase
        .from('textbook_indices')
        .select('id, subject, extracted_chapters, processing_status, image_url')
        .in('id', textbookIndexIds);

      if (indicesError) throw indicesError;

      // Combine the data
      const combined = studentTextbooks.map(st => ({
        ...st,
        textbook_indices: indices?.find(i => i.id === st.textbook_index_id) || null
      }));

      setTextbooks(combined);
    } catch (error: any) {
      console.error('Error loading textbooks:', error);
      toast.error("Failed to load textbooks");
    } finally {
      setLoading(false);
    }
  };

  const handleUploadComplete = async (textbookIndexId: string, subject: string, chapters: any[]) => {
    try {
      // Create student_textbook record
      const { data, error } = await supabase
        .from('student_textbooks')
        .insert({
          student_id: profile.id,
          textbook_index_id: textbookIndexId,
          subject: subject,
          total_chapters: chapters.length,
          completed_chapters: 0,
          current_chapter_index: 0
        })
        .select()
        .single();

      if (error) throw error;

      // Initialize chapter_topic_progress for first chapter (unlocked)
      if (chapters.length > 0 && chapters[0].topics) {
        const topicProgress = chapters[0].topics.map((topic: any, index: number) => ({
          student_id: profile.id,
          student_textbook_id: data.id,
          chapter_index: 0,
          chapter_title: chapters[0].name || chapters[0].title || `Chapter 1`,
          topic_index: index,
          topic_name: typeof topic === 'string' ? topic : topic.name || topic.title || `Topic ${index + 1}`,
          mastery_status: index === 0 ? 'unlocked' : 'locked' // First topic unlocked
        }));

        const { error: progressError } = await supabase
          .from('chapter_topic_progress')
          .insert(topicProgress);

        if (progressError) {
          console.error('Error creating topic progress:', progressError);
        }
      }

      toast.success("Textbook added successfully!");
      setShowUploadDialog(false);
      loadTextbooks();
    } catch (error: any) {
      console.error('Error adding textbook:', error);
      toast.error("Failed to add textbook");
    }
  };

  const handleDeleteTextbook = async (textbookId: string) => {
    try {
      setDeletingId(textbookId);
      
      const { error } = await supabase
        .from('student_textbooks')
        .update({ is_active: false })
        .eq('id', textbookId);

      if (error) throw error;

      toast.success("Textbook removed");
      loadTextbooks();
    } catch (error: any) {
      console.error('Error deleting textbook:', error);
      toast.error("Failed to remove textbook");
    } finally {
      setDeletingId(null);
    }
  };

  const handleRetryExtraction = async (textbookIndexId: string) => {
    try {
      toast.info("Retrying extraction...");
      
      // Reset status to processing
      await supabase
        .from('textbook_indices')
        .update({ processing_status: 'processing' })
        .eq('id', textbookIndexId);

      // Re-invoke extraction
      const { error } = await supabase.functions.invoke('extract-book-index', {
        body: { textbookIndexId }
      });

      if (error) throw error;
      
      toast.success("Extraction started. Please wait...");
      loadTextbooks();
    } catch (error: any) {
      console.error('Error retrying extraction:', error);
      toast.error("Failed to retry extraction");
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'completed':
        return <Badge variant="outline" className="bg-green-500/10 text-green-600 border-green-500/30"><CheckCircle2 className="h-3 w-3 mr-1" /> Ready</Badge>;
      case 'processing':
        return <Badge variant="outline" className="bg-amber-500/10 text-amber-600 border-amber-500/30"><Clock className="h-3 w-3 mr-1" /> Processing</Badge>;
      case 'failed':
        return <Badge variant="outline" className="bg-destructive/10 text-destructive border-destructive/30"><AlertCircle className="h-3 w-3 mr-1" /> Failed</Badge>;
      default:
        return <Badge variant="outline"><Clock className="h-3 w-3 mr-1" /> Pending</Badge>;
    }
  };

  const getSubjectIcon = (subject: string) => {
    return subjectIcons[subject] || subjectIcons['default'];
  };

  const getProgressPercentage = (completed: number, total: number) => {
    if (total === 0) return 0;
    return Math.round((completed / total) * 100);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-foreground">My Textbooks</h2>
          <p className="text-muted-foreground">Manage your subjects and track your learning progress</p>
        </div>
        
        <Dialog open={showUploadDialog} onOpenChange={setShowUploadDialog}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="h-4 w-4 mr-2" />
              Add Textbook
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Upload Textbook Index</DialogTitle>
            </DialogHeader>
            <BookIndexUploaderWrapper 
              onUploadComplete={handleUploadComplete}
              onClose={() => setShowUploadDialog(false)}
            />
          </DialogContent>
        </Dialog>
      </div>

      {textbooks.length === 0 ? (
        <Card className="border-dashed">
          <CardContent className="flex flex-col items-center justify-center py-12">
            <BookOpen className="h-12 w-12 text-muted-foreground mb-4" />
            <h3 className="text-lg font-semibold mb-2">No Textbooks Yet</h3>
            <p className="text-muted-foreground text-center mb-4">
              Upload your first textbook to start your learning journey
            </p>
            <Button onClick={() => setShowUploadDialog(true)}>
              <Plus className="h-4 w-4 mr-2" />
              Add Your First Textbook
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {textbooks.map((textbook) => {
            const isReady = textbook.textbook_indices?.processing_status === 'completed';
            const isFailed = textbook.textbook_indices?.processing_status === 'failed';
            const chapters = textbook.textbook_indices?.extracted_chapters || [];
            const progress = getProgressPercentage(textbook.completed_chapters, textbook.total_chapters);
            
            return (
              <Card 
                key={textbook.id} 
                className={`transition-all ${isReady ? 'hover:shadow-md cursor-pointer hover:border-primary/50' : 'opacity-75'}`}
                onClick={() => isReady && onNavigateToSubject(textbook.id, textbook.subject)}
              >
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-3">
                      <div className="text-3xl">{getSubjectIcon(textbook.subject)}</div>
                      <div>
                        <CardTitle className="text-lg">{textbook.subject}</CardTitle>
                        <CardDescription>
                          {textbook.total_chapters} chapters
                        </CardDescription>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {getStatusBadge(textbook.textbook_indices?.processing_status || 'pending')}
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-muted-foreground hover:text-destructive"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteTextbook(textbook.id);
                        }}
                        disabled={deletingId === textbook.id}
                      >
                        {deletingId === textbook.id ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <Trash2 className="h-4 w-4" />
                        )}
                      </Button>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {/* Retry button for failed extractions */}
                    {isFailed && (
                      <Button
                        size="sm"
                        variant="outline"
                        className="w-full"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleRetryExtraction(textbook.textbook_index_id);
                        }}
                      >
                        <RotateCcw className="h-4 w-4 mr-2" />
                        Retry Extraction
                      </Button>
                    )}
                    
                    {/* Progress bar */}
                    <div className="space-y-1">
                      <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">Progress</span>
                        <span className="font-medium">{progress}%</span>
                      </div>
                      <div className="h-2 bg-muted rounded-full overflow-hidden">
                        <div 
                          className="h-full bg-primary rounded-full transition-all"
                          style={{ width: `${progress}%` }}
                        />
                      </div>
                    </div>
                    
                    {/* Chapter info */}
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-muted-foreground">
                        {textbook.completed_chapters} of {textbook.total_chapters} completed
                      </span>
                      {isReady && (
                        <ChevronRight className="h-4 w-4 text-muted-foreground" />
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}

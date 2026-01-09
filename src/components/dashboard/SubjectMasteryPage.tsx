import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { ArrowLeft, BookOpen, Lock, Unlock, CheckCircle2, Loader2, ChevronRight } from "lucide-react";

interface ChapterProgress {
  chapterIndex: number;
  chapterTitle: string;
  totalTopics: number;
  masteredTopics: number;
  isUnlocked: boolean;
  isCompleted: boolean;
}

interface SubjectMasteryPageProps {
  profile: any;
  studentTextbookId: string;
  subject: string;
  onBack: () => void;
  onNavigateToChapter: (chapterIndex: number, chapterTitle: string) => void;
}

export default function SubjectMasteryPage({ 
  profile, 
  studentTextbookId, 
  subject, 
  onBack, 
  onNavigateToChapter 
}: SubjectMasteryPageProps) {
  const [loading, setLoading] = useState(true);
  const [chapters, setChapters] = useState<ChapterProgress[]>([]);
  const [textbookData, setTextbookData] = useState<any>(null);

  useEffect(() => {
    loadChapterProgress();
  }, [studentTextbookId]);

  const loadChapterProgress = async () => {
    try {
      setLoading(true);

      // Get student_textbook with textbook_indices
      const { data: studentTextbook, error: stError } = await supabase
        .from('student_textbooks')
        .select('*, textbook_index_id')
        .eq('id', studentTextbookId)
        .single();

      if (stError) throw stError;

      // Get textbook_indices for chapters
      const { data: textbookIndex, error: tiError } = await supabase
        .from('textbook_indices')
        .select('extracted_chapters, subject')
        .eq('id', studentTextbook.textbook_index_id)
        .single();

      if (tiError) throw tiError;

      setTextbookData(textbookIndex);

      // Safely handle extracted_chapters which could be various types
      const rawChapters = textbookIndex?.extracted_chapters;
      const extractedChapters: any[] = Array.isArray(rawChapters) ? rawChapters : [];
      
      // Get all topic progress for this textbook
      const { data: topicProgress, error: tpError } = await supabase
        .from('chapter_topic_progress')
        .select('*')
        .eq('student_textbook_id', studentTextbookId);

      if (tpError) throw tpError;

      // Build chapter progress data
      const chapterProgressList: ChapterProgress[] = extractedChapters.map((chapter: any, index: number) => {
        const chapterTitle = chapter.name || chapter.title || `Chapter ${index + 1}`;
        const topics = chapter.topics || [];
        const chapterTopics = topicProgress?.filter(tp => tp.chapter_index === index) || [];
        const masteredCount = chapterTopics.filter(tp => tp.mastery_status === 'mastered').length;
        
        // Chapter is unlocked if:
        // 1. It's the first chapter, OR
        // 2. All topics in previous chapter are mastered
        let isUnlocked = index === 0;
        if (index > 0) {
          const prevChapterTopics = topicProgress?.filter(tp => tp.chapter_index === index - 1) || [];
          const prevChapterComplete = prevChapterTopics.length > 0 && 
            prevChapterTopics.every(tp => tp.mastery_status === 'mastered');
          isUnlocked = prevChapterComplete;
        }

        return {
          chapterIndex: index,
          chapterTitle,
          totalTopics: topics.length,
          masteredTopics: masteredCount,
          isUnlocked,
          isCompleted: topics.length > 0 && masteredCount === topics.length
        };
      });

      setChapters(chapterProgressList);
    } catch (error: any) {
      console.error('Error loading chapter progress:', error);
      toast.error("Failed to load chapters");
    } finally {
      setLoading(false);
    }
  };

  const getOverallProgress = () => {
    const totalTopics = chapters.reduce((sum, ch) => sum + ch.totalTopics, 0);
    const masteredTopics = chapters.reduce((sum, ch) => sum + ch.masteredTopics, 0);
    if (totalTopics === 0) return 0;
    return Math.round((masteredTopics / totalTopics) * 100);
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
      {/* Header */}
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" onClick={onBack}>
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <div className="flex-1">
          <h2 className="text-2xl font-bold text-foreground">{subject}</h2>
          <p className="text-muted-foreground">Master each chapter by completing all topics</p>
        </div>
      </div>

      {/* Overall Progress Card */}
      <Card className="bg-primary/5 border-primary/20">
        <CardContent className="pt-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-semibold text-lg">Overall Progress</h3>
              <p className="text-sm text-muted-foreground">
                {chapters.filter(c => c.isCompleted).length} of {chapters.length} chapters completed
              </p>
            </div>
            <div className="text-3xl font-bold text-primary">{getOverallProgress()}%</div>
          </div>
          <Progress value={getOverallProgress()} className="h-3" />
        </CardContent>
      </Card>

      {/* Chapters List */}
      <div className="space-y-3">
        <h3 className="font-semibold text-lg">Chapters</h3>
        
        {chapters.length === 0 ? (
          <Card>
            <CardContent className="py-8 text-center text-muted-foreground">
              No chapters found in this textbook
            </CardContent>
          </Card>
        ) : (
          chapters.map((chapter) => (
            <Card 
              key={chapter.chapterIndex}
              className={`transition-all ${
                chapter.isUnlocked 
                  ? 'hover:shadow-md cursor-pointer hover:border-primary/50' 
                  : 'opacity-60'
              }`}
              onClick={() => chapter.isUnlocked && onNavigateToChapter(chapter.chapterIndex, chapter.chapterTitle)}
            >
              <CardContent className="py-4">
                <div className="flex items-center gap-4">
                  {/* Chapter Number */}
                  <div className={`w-12 h-12 rounded-full flex items-center justify-center text-lg font-bold ${
                    chapter.isCompleted 
                      ? 'bg-green-500 text-white' 
                      : chapter.isUnlocked 
                        ? 'bg-primary text-primary-foreground'
                        : 'bg-muted text-muted-foreground'
                  }`}>
                    {chapter.isCompleted ? (
                      <CheckCircle2 className="h-6 w-6" />
                    ) : (
                      chapter.chapterIndex + 1
                    )}
                  </div>

                  {/* Chapter Info */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <h4 className="font-medium truncate">{chapter.chapterTitle}</h4>
                      {!chapter.isUnlocked && (
                        <Lock className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                      )}
                    </div>
                    <div className="flex items-center gap-3 mt-1">
                      <span className="text-sm text-muted-foreground">
                        {chapter.masteredTopics} / {chapter.totalTopics} topics mastered
                      </span>
                      {chapter.isCompleted && (
                        <Badge variant="outline" className="bg-green-500/10 text-green-600 border-green-500/30">
                          Completed
                        </Badge>
                      )}
                    </div>
                    
                    {/* Topic Progress Bar */}
                    {chapter.totalTopics > 0 && (
                      <div className="mt-2">
                        <Progress 
                          value={(chapter.masteredTopics / chapter.totalTopics) * 100} 
                          className="h-1.5"
                        />
                      </div>
                    )}
                  </div>

                  {/* Arrow */}
                  {chapter.isUnlocked && (
                    <ChevronRight className="h-5 w-5 text-muted-foreground flex-shrink-0" />
                  )}
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}

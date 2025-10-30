import { useEffect, useState } from 'react';
import { Card } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { BookOpen, CheckCircle2, Lock, ChevronRight } from 'lucide-react';

interface ChapterProgressCardProps {
  textbookIndexId: string;
  subject: string;
}

export function ChapterProgressCard({ textbookIndexId, subject }: ChapterProgressCardProps) {
  const [timeline, setTimeline] = useState<any>(null);
  const [textbook, setTextbook] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [advancing, setAdvancing] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    loadData();
  }, [textbookIndexId, subject]);

  const loadData = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      // Get timeline
      const { data: timelineData } = await supabase
        .from('learning_timeline')
        .select('*')
        .eq('student_id', user.id)
        .eq('textbook_index_id', textbookIndexId)
        .eq('subject', subject)
        .maybeSingle();

      // Get textbook
      const { data: textbookData } = await supabase
        .from('textbook_indices')
        .select('*')
        .eq('id', textbookIndexId)
        .single();

      setTimeline(timelineData);
      setTextbook(textbookData);
    } catch (error) {
      console.error('Error loading chapter progress:', error);
    } finally {
      setLoading(false);
    }
  };

  const advanceChapter = async () => {
    if (!timeline) return;

    const chapters = timeline.chapters as any[];
    const currentChapter = timeline.current_chapter || 1;
    const nextChapter = currentChapter + 1;

    if (nextChapter > chapters.length) {
      toast({
        title: "Congratulations! 🎉",
        description: "You've completed all chapters!",
      });
      return;
    }

    setAdvancing(true);
    try {
      const { error } = await supabase.functions.invoke('update-chapter-progress', {
        body: {
          textbook_index_id: textbookIndexId,
          new_chapter_number: nextChapter,
          subject: subject,
        },
      });

      if (error) throw error;

      toast({
        title: "Chapter Advanced! 📖",
        description: `Moving to Chapter ${nextChapter}`,
      });

      await loadData();
    } catch (error) {
      console.error('Error advancing chapter:', error);
      toast({
        title: "Error",
        description: "Failed to advance chapter",
        variant: "destructive",
      });
    } finally {
      setAdvancing(false);
    }
  };

  if (loading || !timeline || !textbook) {
    return null;
  }

  const chapters = timeline.chapters as any[];
  const currentChapter = timeline.current_chapter || 1;
  const currentChapterIndex = timeline.current_chapter_index || 0;
  const currentChapterData = chapters[currentChapterIndex];
  const progressPercentage = Math.round((currentChapter / chapters.length) * 100);

  const currentChapterName = currentChapterData?.title || 
                             currentChapterData?.chapter_name || 
                             currentChapterData?.name || 
                             `Chapter ${currentChapter}`;

  const currentTopics = currentChapterData?.topics || 
                       currentChapterData?.subtopics || 
                       [];

  return (
    <Card className="p-6 bg-gradient-to-br from-primary/5 to-background border-primary/20">
      <div className="flex items-start justify-between mb-4">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-lg bg-primary/10">
            <BookOpen className="h-5 w-5 text-primary" />
          </div>
          <div>
            <h3 className="font-semibold text-lg">Chapter Progress</h3>
            <p className="text-sm text-muted-foreground">{textbook.book_title}</p>
          </div>
        </div>
        <div className="text-right">
          <div className="text-2xl font-bold text-primary">{currentChapter}/{chapters.length}</div>
          <div className="text-xs text-muted-foreground">Chapters</div>
        </div>
      </div>

      <Progress value={progressPercentage} className="h-2 mb-4" />

      <div className="space-y-3 mb-4">
        <div className="flex items-start gap-2">
          <CheckCircle2 className="h-5 w-5 text-green-500 mt-0.5 flex-shrink-0" />
          <div>
            <p className="font-medium">Current: {currentChapterName}</p>
            {currentTopics.length > 0 && (
              <p className="text-sm text-muted-foreground mt-1">
                Topics: {currentTopics.slice(0, 3).join(', ')}
                {currentTopics.length > 3 && ` +${currentTopics.length - 3} more`}
              </p>
            )}
          </div>
        </div>

        {currentChapter < chapters.length && (
          <div className="flex items-start gap-2">
            <Lock className="h-5 w-5 text-muted-foreground mt-0.5 flex-shrink-0" />
            <div>
              <p className="font-medium text-muted-foreground">
                Next: {chapters[currentChapterIndex + 1]?.title || 
                       chapters[currentChapterIndex + 1]?.chapter_name || 
                       chapters[currentChapterIndex + 1]?.name || 
                       `Chapter ${currentChapter + 1}`}
              </p>
            </div>
          </div>
        )}
      </div>

      {currentChapter < chapters.length && (
        <Button
          onClick={advanceChapter}
          disabled={advancing}
          className="w-full"
          variant="default"
        >
          {advancing ? 'Advancing...' : 'Mark Chapter as Complete & Move to Next'}
          <ChevronRight className="ml-2 h-4 w-4" />
        </Button>
      )}

      {currentChapter === chapters.length && (
        <div className="text-center py-4 bg-green-50 dark:bg-green-900/20 rounded-lg">
          <CheckCircle2 className="h-8 w-8 text-green-500 mx-auto mb-2" />
          <p className="font-semibold text-green-700 dark:text-green-400">
            All chapters completed! 🎉
          </p>
        </div>
      )}
    </Card>
  );
}

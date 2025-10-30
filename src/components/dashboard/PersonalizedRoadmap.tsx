import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Lock, CheckCircle2, Clock, BookOpen } from "lucide-react";
import { toast } from "sonner";
import { format, differenceInDays } from "date-fns";
import { ChapterProgressCard } from "./ChapterProgressCard";
import { useTranslation } from '@/hooks/useTranslation';

interface PersonalizedRoadmapProps {
  textbookIndexId: string;
}

export default function PersonalizedRoadmap({ textbookIndexId }: PersonalizedRoadmapProps) {
  const { t } = useTranslation();
  const [timeline, setTimeline] = useState<any>(null);
  const [textbook, setTextbook] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, [textbookIndexId]);

  const loadData = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      // Load timeline
      const { data: timelineData, error: timelineError } = await supabase
        .from('learning_timeline')
        .select('*')
        .eq('student_id', user.id)
        .eq('textbook_index_id', textbookIndexId)
        .single();

      if (timelineError) throw timelineError;

      // Load textbook
      const { data: textbookData, error: textbookError } = await supabase
        .from('textbook_indices')
        .select('*')
        .eq('id', textbookIndexId)
        .single();

      if (textbookError) throw textbookError;

      setTimeline(timelineData);
      setTextbook(textbookData);
    } catch (error: any) {
      console.error('Load error:', error);
      toast.error("Failed to load roadmap");
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <div className="text-center py-8">{t('dashboard.loadingRoadmap')}</div>;
  }

  if (!timeline || !textbook) {
    return <div className="text-center py-8">{t('dashboard.noRoadmapFound')}</div>;
  }

  const chapters = timeline.chapters || [];
  const currentChapterIndex = timeline.current_chapter_index || 0;
  const daysUntilExam = differenceInDays(new Date(timeline.exam_date), new Date());
  const totalChapters = chapters.length;
  const completedChapters = currentChapterIndex;
  const progress = (completedChapters / totalChapters) * 100;

  return (
    <div className="space-y-6">
      {/* Chapter Progress Card */}
      <ChapterProgressCard 
        textbookIndexId={textbookIndexId} 
        subject={textbook.subject}
      />

      {/* Header */}
      <Card>
        <CardHeader>
          <div className="flex items-start justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <BookOpen className="w-5 h-5" />
                {textbook.book_title || t('dashboard.yourTextbook')}
              </CardTitle>
              <CardDescription>
                {textbook.subject} • {t('dashboard.gradeLevel')} {textbook.grade_level}
              </CardDescription>
            </div>
            <Badge variant="outline" className="flex items-center gap-1">
              <Clock className="w-3 h-3" />
              {t('dashboard.daysUntilExam').replace('{days}', daysUntilExam)}
            </Badge>
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span>{t('dashboard.overallProgress')}</span>
              <span>{completedChapters}/{totalChapters} {t('dashboard.chapters')}</span>
            </div>
            <Progress value={progress} className="h-2" />
          </div>
        </CardContent>
      </Card>

      {/* Chapter Timeline */}
      <div className="space-y-3">
        {chapters.map((chapter: any, index: number) => {
          const isUnlocked = chapter.status === 'unlocked';
          const isCompleted = index < currentChapterIndex;
          const isCurrent = index === currentChapterIndex;
          
          return (
            <Card 
              key={index}
              className={`${isCurrent ? 'ring-2 ring-primary' : ''} ${!isUnlocked ? 'opacity-60' : ''}`}
            >
              <CardContent className="p-4">
                <div className="flex items-start gap-4">
                  <div className={`mt-1 ${isCompleted ? 'text-success' : isUnlocked ? 'text-primary' : 'text-muted-foreground'}`}>
                    {isCompleted ? (
                      <CheckCircle2 className="w-6 h-6" />
                    ) : isUnlocked ? (
                      <div className="w-6 h-6 rounded-full border-2 border-primary flex items-center justify-center">
                        <span className="text-xs font-bold">{index + 1}</span>
                      </div>
                    ) : (
                      <Lock className="w-6 h-6" />
                    )}
                  </div>

                  <div className="flex-1 space-y-2">
                    <div className="flex items-start justify-between">
                      <div>
                        <h3 className="font-semibold">
                          {t('dashboard.chapter')} {chapter.chapter_number}: {chapter.title}
                        </h3>
                        {chapter.topics && chapter.topics.length > 0 && (
                          <p className="text-sm text-muted-foreground mt-1">
                            {chapter.topics.slice(0, 3).join(' • ')}
                            {chapter.topics.length > 3 && ` +${chapter.topics.length - 3} more`}
                          </p>
                        )}
                      </div>
                      {isCurrent && (
                        <Badge variant="default">{t('dashboard.current')}</Badge>
                      )}
                      {isCompleted && (
                        <Badge variant="outline" className="text-success border-success">
                          {t('dashboard.completed')}
                        </Badge>
                      )}
                      {!isUnlocked && (
                        <Badge variant="secondary">{t('dashboard.locked')}</Badge>
                      )}
                    </div>

                    <div className="flex items-center gap-4 text-sm text-muted-foreground">
                      <span>📅 {format(new Date(chapter.start_date), 'MMM d')} - {format(new Date(chapter.end_date), 'MMM d')}</span>
                      <span>⏱️ {chapter.days_allocated} days</span>
                    </div>

                    {!isUnlocked && (
                      <p className="text-xs text-muted-foreground">
                        {t('dashboard.completePreviousChapter')}
                      </p>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
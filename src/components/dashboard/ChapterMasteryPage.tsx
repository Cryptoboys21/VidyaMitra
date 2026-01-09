import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { ArrowLeft, Lock, Unlock, CheckCircle2, Loader2, ChevronRight, Play, RotateCcw } from "lucide-react";

interface TopicProgress {
  id: string;
  topic_index: number;
  topic_name: string;
  mastery_status: 'locked' | 'unlocked' | 'in_progress' | 'mastered';
  mastery_score: number;
  attempts: number;
  sub_topics?: string[];
  difficulty?: string;
  ai_tutor_function?: string | null;
}

interface ChapterMasteryPageProps {
  profile: any;
  studentTextbookId: string;
  subject: string;
  chapterIndex: number;
  chapterTitle: string;
  onBack: () => void;
  onNavigateToTopic: (topicIndex: number, topicName: string, aiTutor?: string) => void;
}

const MASTERY_THRESHOLD = 70; // 70% required to master a topic

export default function ChapterMasteryPage({ 
  profile, 
  studentTextbookId, 
  subject, 
  chapterIndex,
  chapterTitle,
  onBack, 
  onNavigateToTopic 
}: ChapterMasteryPageProps) {
  const [loading, setLoading] = useState(true);
  const [topics, setTopics] = useState<TopicProgress[]>([]);
  const [extractedTopics, setExtractedTopics] = useState<any[]>([]);
  const [aiTutorFunction, setAiTutorFunction] = useState<string>('chat-with-tutor');

  useEffect(() => {
    loadTopicProgress();
  }, [studentTextbookId, chapterIndex]);

  const loadTopicProgress = async () => {
    try {
      setLoading(true);

      // First try to get resolved topics from reference + student mapping
      let resolvedTopics: any[] = [];
      let topicSource = 'extracted';
      
      try {
        const { data: resolvedData, error: resolveError } = await supabase
          .functions.invoke('resolve-chapter-topics', {
            body: { studentTextbookId, chapterIndex }
          });
        
        if (!resolveError && resolvedData?.topics && resolvedData.topics.length > 0) {
          resolvedTopics = resolvedData.topics;
          topicSource = resolvedData.source || 'reference';
          if (resolvedData.ai_tutor) {
            setAiTutorFunction(resolvedData.ai_tutor);
          }
          console.log(`Loaded ${resolvedTopics.length} topics from ${topicSource}`);
        }
      } catch (e) {
        console.log('Topic resolution fallback to extracted topics');
      }

      // Fallback: Get extracted topics directly
      if (resolvedTopics.length === 0) {
        const { data: studentTextbook, error: stError } = await supabase
          .from('student_textbooks')
          .select('textbook_index_id')
          .eq('id', studentTextbookId)
          .single();

        if (stError) throw stError;

        const { data: textbookIndex, error: tiError } = await supabase
          .from('textbook_indices')
          .select('extracted_chapters')
          .eq('id', studentTextbook.textbook_index_id)
          .single();

        if (tiError) throw tiError;

        const chapters = textbookIndex?.extracted_chapters || [];
        const currentChapter = chapters[chapterIndex];
        const chapterTopics = currentChapter?.topics || [];
        setExtractedTopics(chapterTopics);
        
        resolvedTopics = chapterTopics.map((t: any, idx: number) => ({
          name: typeof t === 'string' ? t : t.name || t.title || `Topic ${idx + 1}`,
          topic_index: idx,
          source: 'extracted'
        }));
      }

      const chapterTopics = resolvedTopics;

      // Get existing topic progress
      const { data: progressData, error: progressError } = await supabase
        .from('chapter_topic_progress')
        .select('*')
        .eq('student_textbook_id', studentTextbookId)
        .eq('chapter_index', chapterIndex)
        .order('topic_index', { ascending: true });

      if (progressError) throw progressError;

      // Build topic list with progress
      let topicsList: TopicProgress[] = [];
      
      if (progressData && progressData.length > 0) {
        // Use existing progress data
        topicsList = progressData.map((tp) => ({
          id: tp.id,
          topic_index: tp.topic_index,
          topic_name: tp.topic_name,
          mastery_status: tp.mastery_status as TopicProgress['mastery_status'],
          mastery_score: Number(tp.mastery_score) || 0,
          attempts: tp.attempts || 0
        }));
      } else if (chapterTopics.length > 0) {
        // Initialize progress for this chapter using UPSERT to prevent duplicates
        const newProgress = chapterTopics.map((topic: any, index: number) => ({
          student_id: profile.id,
          student_textbook_id: studentTextbookId,
          chapter_index: chapterIndex,
          chapter_title: chapterTitle,
          topic_index: topic.topic_index ?? index,
          topic_name: topic.name || (typeof topic === 'string' ? topic : topic.title || `Topic ${index + 1}`),
          mastery_status: index === 0 ? 'unlocked' : 'locked'
        }));

        // Use upsert to handle race conditions and prevent duplicates
        const { data: insertedProgress, error: insertError } = await supabase
          .from('chapter_topic_progress')
          .upsert(newProgress, { 
            onConflict: 'student_id,student_textbook_id,chapter_index,topic_index',
            ignoreDuplicates: true 
          })
          .select();

        if (insertError) {
          console.error('Error upserting topic progress:', insertError);
          // If upsert failed, try to fetch existing data
          const { data: existingData } = await supabase
            .from('chapter_topic_progress')
            .select('*')
            .eq('student_textbook_id', studentTextbookId)
            .eq('chapter_index', chapterIndex)
            .order('topic_index', { ascending: true });
          
          if (existingData && existingData.length > 0) {
            topicsList = existingData.map((tp) => ({
              id: tp.id,
              topic_index: tp.topic_index,
              topic_name: tp.topic_name,
              mastery_status: tp.mastery_status as TopicProgress['mastery_status'],
              mastery_score: Number(tp.mastery_score) || 0,
              attempts: tp.attempts || 0
            }));
          }
        } else {
          topicsList = (insertedProgress || []).map((tp, idx) => {
            const resolvedTopic = chapterTopics[idx];
            return {
              id: tp.id,
              topic_index: tp.topic_index,
              topic_name: tp.topic_name,
              mastery_status: tp.mastery_status as TopicProgress['mastery_status'],
              mastery_score: Number(tp.mastery_score) || 0,
              attempts: tp.attempts || 0,
              sub_topics: resolvedTopic?.sub_topics || [],
              difficulty: resolvedTopic?.difficulty || 'medium',
              ai_tutor_function: resolvedTopic?.ai_tutor_function || null
            };
          });
        }
      }

      // Recompute unlock status based on mastery
      topicsList = topicsList.map((topic, index) => {
        if (index === 0) {
          // First topic is always unlocked (if not already mastered)
          if (topic.mastery_status === 'locked') {
            return { ...topic, mastery_status: 'unlocked' as const };
          }
          return topic;
        }
        
        const prevTopic = topicsList[index - 1];
        const prevMastered = prevTopic.mastery_status === 'mastered' && prevTopic.mastery_score >= MASTERY_THRESHOLD;
        
        if (prevMastered && topic.mastery_status === 'locked') {
          return { ...topic, mastery_status: 'unlocked' as const };
        }
        
        return topic;
      });

      setTopics(topicsList);
    } catch (error: any) {
      console.error('Error loading topic progress:', error);
      toast.error("Failed to load topics");
    } finally {
      setLoading(false);
    }
  };

  const getChapterProgress = () => {
    const mastered = topics.filter(t => t.mastery_status === 'mastered').length;
    if (topics.length === 0) return 0;
    return Math.round((mastered / topics.length) * 100);
  };

  const getStatusBadge = (topic: TopicProgress) => {
    switch (topic.mastery_status) {
      case 'mastered':
        return (
          <Badge variant="outline" className="bg-green-500/10 text-green-600 border-green-500/30">
            <CheckCircle2 className="h-3 w-3 mr-1" />
            Mastered ({topic.mastery_score}%)
          </Badge>
        );
      case 'in_progress':
        return (
          <Badge variant="outline" className="bg-amber-500/10 text-amber-600 border-amber-500/30">
            In Progress
          </Badge>
        );
      case 'unlocked':
        return (
          <Badge variant="outline" className="bg-primary/10 text-primary border-primary/30">
            <Unlock className="h-3 w-3 mr-1" />
            Ready to Learn
          </Badge>
        );
      case 'locked':
        return (
          <Badge variant="outline" className="bg-muted text-muted-foreground">
            <Lock className="h-3 w-3 mr-1" />
            Locked
          </Badge>
        );
    }
  };

  const canStartTopic = (topic: TopicProgress) => {
    return topic.mastery_status === 'unlocked' || 
           topic.mastery_status === 'in_progress' || 
           topic.mastery_status === 'mastered';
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
          <p className="text-sm text-muted-foreground">{subject}</p>
          <h2 className="text-2xl font-bold text-foreground">{chapterTitle}</h2>
        </div>
      </div>

      {/* Chapter Progress Card */}
      <Card className="bg-primary/5 border-primary/20">
        <CardContent className="pt-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-semibold text-lg">Chapter Progress</h3>
              <p className="text-sm text-muted-foreground">
                {topics.filter(t => t.mastery_status === 'mastered').length} of {topics.length} topics mastered
              </p>
            </div>
            <div className="text-3xl font-bold text-primary">{getChapterProgress()}%</div>
          </div>
          <Progress value={getChapterProgress()} className="h-3" />
          <p className="text-xs text-muted-foreground mt-2">
            Master each topic with {MASTERY_THRESHOLD}%+ score to unlock the next one
          </p>
        </CardContent>
      </Card>

      {/* Topics List */}
      <div className="space-y-3">
        <h3 className="font-semibold text-lg">Topics</h3>
        
        {topics.length === 0 ? (
          <Card>
            <CardContent className="py-8 text-center text-muted-foreground">
              No topics found in this chapter
            </CardContent>
          </Card>
        ) : (
          topics.map((topic, index) => (
            <Card 
              key={topic.id || index}
              className={`transition-all ${
                canStartTopic(topic)
                  ? 'hover:shadow-md cursor-pointer hover:border-primary/50' 
                  : 'opacity-60'
              }`}
              onClick={() => canStartTopic(topic) && onNavigateToTopic(topic.topic_index, topic.topic_name, topic.ai_tutor_function || aiTutorFunction)}
            >
              <CardContent className="py-4">
                <div className="flex items-center gap-4">
                  {/* Topic Number */}
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center text-sm font-bold ${
                    topic.mastery_status === 'mastered' 
                      ? 'bg-green-500 text-white' 
                      : canStartTopic(topic)
                        ? 'bg-primary text-primary-foreground'
                        : 'bg-muted text-muted-foreground'
                  }`}>
                    {topic.mastery_status === 'mastered' ? (
                      <CheckCircle2 className="h-5 w-5" />
                    ) : (
                      index + 1
                    )}
                  </div>

                  {/* Topic Info */}
                  <div className="flex-1 min-w-0">
                    <h4 className="font-medium truncate">{topic.topic_name}</h4>
                    <div className="flex items-center gap-2 mt-1">
                      {getStatusBadge(topic)}
                      {topic.attempts > 0 && (
                        <span className="text-xs text-muted-foreground">
                          {topic.attempts} attempt{topic.attempts !== 1 ? 's' : ''}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Action Button */}
                  {canStartTopic(topic) && (
                    <Button 
                      size="sm" 
                      variant={topic.mastery_status === 'mastered' ? 'outline' : 'default'}
                      onClick={(e) => {
                        e.stopPropagation();
                        onNavigateToTopic(topic.topic_index, topic.topic_name, topic.ai_tutor_function || aiTutorFunction);
                      }}
                    >
                      {topic.mastery_status === 'mastered' ? (
                        <>
                          <RotateCcw className="h-4 w-4 mr-1" />
                          Review
                        </>
                      ) : (
                        <>
                          <Play className="h-4 w-4 mr-1" />
                          Start
                        </>
                      )}
                    </Button>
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

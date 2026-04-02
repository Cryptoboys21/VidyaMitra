import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Brain, CheckCircle2, AlertCircle, Clock, BookOpen, Coins, Sparkles } from "lucide-react";
import { useTranslation } from "@/hooks/useTranslation";

interface ConceptMasteryProps {
  studentId: string;
  onNavigateToTextbook?: () => void;
}

interface ConceptData {
  name: string;
  subject: string;
  timesEncountered: number;
  sessionsWithConcept: number;
  lastSeen: string;
  status: 'mastered' | 'in-progress' | 'struggling';
  masteryScore?: number;
}

// Helper function to detect subject from chapter title
const getSubjectFromChapter = (chapterTitle: string): string => {
  const chapterLower = chapterTitle.toLowerCase();
  
  // Math patterns
  if (chapterLower.includes('equation') || chapterLower.includes('quadratic') || 
      chapterLower.includes('algebra') || chapterLower.includes('geometry') ||
      chapterLower.includes('linear') || chapterLower.includes('polynomial') ||
      chapterLower.includes('trigonometry') || chapterLower.includes('calculus') ||
      chapterLower.includes('arithmetic') || chapterLower.includes('number')) {
    return 'Mathematics';
  }
  
  // Science/Physics patterns
  if (chapterLower.includes('gravitation') || chapterLower.includes('motion') ||
      chapterLower.includes('force') || chapterLower.includes('energy') ||
      chapterLower.includes('heat') || chapterLower.includes('light') ||
      chapterLower.includes('electricity') || chapterLower.includes('magnetism') ||
      chapterLower.includes('wave') || chapterLower.includes('sound')) {
    return 'Science';
  }
  
  // Chemistry patterns
  if (chapterLower.includes('chemical') || chapterLower.includes('element') ||
      chapterLower.includes('reaction') || chapterLower.includes('periodic') ||
      chapterLower.includes('acid') || chapterLower.includes('base') ||
      chapterLower.includes('carbon') || chapterLower.includes('compound') ||
      chapterLower.includes('atom') || chapterLower.includes('molecule')) {
    return 'Chemistry';
  }
  
  // Biology patterns
  if (chapterLower.includes('cell') || chapterLower.includes('organism') ||
      chapterLower.includes('life') || chapterLower.includes('reproduction') ||
      chapterLower.includes('heredity') || chapterLower.includes('evolution') ||
      chapterLower.includes('plant') || chapterLower.includes('animal') ||
      chapterLower.includes('body') || chapterLower.includes('health')) {
    return 'Biology';
  }
  
  // History patterns
  if (chapterLower.includes('empire') || chapterLower.includes('dynasty') ||
      chapterLower.includes('war') || chapterLower.includes('independence') ||
      chapterLower.includes('freedom') || chapterLower.includes('revolution') ||
      chapterLower.includes('ancient') || chapterLower.includes('medieval') ||
      chapterLower.includes('modern') || chapterLower.includes('civilization')) {
    return 'History';
  }
  
  // Geography patterns
  if (chapterLower.includes('climate') || chapterLower.includes('resource') ||
      chapterLower.includes('agriculture') || chapterLower.includes('industry') ||
      chapterLower.includes('mineral') || chapterLower.includes('water') ||
      chapterLower.includes('soil') || chapterLower.includes('forest') ||
      chapterLower.includes('population') || chapterLower.includes('map')) {
    return 'Geography';
  }
  
  return 'General';
};

export default function ConceptMastery({ studentId, onNavigateToTextbook }: ConceptMasteryProps) {
  const [concepts, setConcepts] = useState<ConceptData[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedSubject, setSelectedSubject] = useState<string>('all');
  const { t } = useTranslation();

  useEffect(() => {
    loadConcepts();
  }, [studentId]);

  const loadConcepts = async () => {
    try {
      const conceptMap = new Map<string, ConceptData>();

      // PRIMARY SOURCE: Load chapter_topic_progress for real textbook mastery data
      const { data: topicProgress, error: topicError } = await supabase
        .from('chapter_topic_progress')
        .select('*')
        .eq('student_id', studentId);

      if (topicError) {
        console.error('Error fetching topic progress:', topicError);
      }

      // Process textbook topic progress as concepts
      topicProgress?.forEach(topic => {
        // Skip locked topics - they shouldn't show in concepts
        if (topic.mastery_status === 'locked') return;
        
        const key = `${topic.chapter_title}-${topic.topic_name}`;
        
        let status: 'mastered' | 'in-progress' | 'struggling' = 'in-progress';
        if (topic.mastery_status === 'mastered') {
          status = 'mastered';
        } else if ((topic.mastery_score || 0) < 50 && (topic.attempts || 0) > 0) {
          status = 'struggling';
        }
        
        // Detect subject from chapter title
        const detectedSubject = getSubjectFromChapter(topic.chapter_title);
        
        conceptMap.set(key, {
          name: topic.topic_name,
          subject: detectedSubject,
          timesEncountered: topic.attempts || 1,
          sessionsWithConcept: topic.attempts || 1,
          lastSeen: topic.updated_at || topic.created_at || new Date().toISOString(),
          status,
          masteryScore: topic.mastery_score || 0
        });
      });

      // SECONDARY SOURCE: Load learning paths to supplement with concepts
      const { data: learningPaths, error: pathError } = await supabase
        .from('learning_paths')
        .select('*')
        .eq('student_id', studentId);

      if (pathError) {
        console.error('Error loading learning paths:', pathError);
      }

      // TERTIARY SOURCE: Load teaching sessions
      const { data: sessions, error: sessionError } = await supabase
        .from('teaching_sessions')
        .select('*')
        .eq('student_id', studentId);

      if (sessionError) {
        console.error('Error loading teaching sessions:', sessionError);
      }

      // From learning paths (mastered concepts) - only add if not already in map
      learningPaths?.forEach(path => {
        const mastered = path.concepts_mastered || [];
        mastered.forEach((concept: string) => {
          const key = `${path.subject}-${concept}`;
          if (!conceptMap.has(key)) {
            conceptMap.set(key, {
              name: concept,
              subject: path.subject,
              timesEncountered: 1,
              sessionsWithConcept: 1,
              lastSeen: path.last_activity_at || new Date().toISOString(),
              status: 'mastered'
            });
          }
        });

        // In progress concepts
        const struggling = path.concepts_struggling || [];
        struggling.forEach((concept: string) => {
          const key = `${path.subject}-${concept}`;
          if (!conceptMap.has(key)) {
            conceptMap.set(key, {
              name: concept,
              subject: path.subject,
              timesEncountered: 1,
              sessionsWithConcept: 1,
              lastSeen: path.last_activity_at || new Date().toISOString(),
              status: 'struggling'
            });
          }
        });
      });

      // From teaching sessions (all concepts covered)
      sessions?.forEach(session => {
        const covered = session.concepts_covered || [];
        covered.forEach((concept: string) => {
          const key = `${session.subject}-${concept}`;
          if (conceptMap.has(key)) {
            const existing = conceptMap.get(key)!;
            existing.timesEncountered += 1;
            existing.sessionsWithConcept += 1;
            existing.lastSeen = session.last_interaction_at || existing.lastSeen;
          } else {
            conceptMap.set(key, {
              name: concept,
              subject: session.subject,
              timesEncountered: 1,
              sessionsWithConcept: 1,
              lastSeen: session.last_interaction_at || new Date().toISOString(),
              status: 'in-progress'
            });
          }
        });
      });

      const conceptList = Array.from(conceptMap.values())
        .sort((a, b) => new Date(b.lastSeen).getTime() - new Date(a.lastSeen).getTime());

      setConcepts(conceptList);
    } catch (error: any) {
      console.error('Error loading concepts:', error);
      toast.error('Failed to load concept mastery');
    } finally {
      setLoading(false);
    }
  };

  const subjects = Array.from(new Set(concepts.map(c => c.subject)));
  const filteredConcepts = selectedSubject === 'all' 
    ? concepts 
    : concepts.filter(c => c.subject === selectedSubject);

  const masteredCount = filteredConcepts.filter(c => c.status === 'mastered').length;
  const inProgressCount = filteredConcepts.filter(c => c.status === 'in-progress').length;
  const strugglingCount = filteredConcepts.filter(c => c.status === 'struggling').length;

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'mastered':
        return <CheckCircle2 className="w-4 h-4 text-green-500" />;
      case 'struggling':
        return <AlertCircle className="w-4 h-4 text-red-500" />;
      default:
        return <Clock className="w-4 h-4 text-yellow-500" />;
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'mastered':
        return <Badge className="bg-green-500/10 text-green-500 border-green-500/20">{t('dashboard.concepts.mastered') || 'Mastered'}</Badge>;
      case 'struggling':
        return <Badge className="bg-red-500/10 text-red-500 border-red-500/20">{t('dashboard.concepts.needsReview') || 'Needs Review'}</Badge>;
      default:
        return <Badge className="bg-yellow-500/10 text-yellow-500 border-yellow-500/20">{t('dashboard.concepts.inProgress') || 'In Progress'}</Badge>;
    }
  };

  const getMasteryPercentage = (concept: ConceptData): number => {
    if (concept.masteryScore !== undefined) {
      return concept.masteryScore;
    }
    // Fallback calculation based on encounters
    return Math.min(100, concept.timesEncountered * 20);
  };

  if (loading) {
    return (
      <Card>
        <CardHeader><Skeleton className="h-6 w-40" /></CardHeader>
        <CardContent className="space-y-3">
          {Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-16 w-full" />)}
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Brain className="w-5 h-5" />
          {t('dashboard.concepts.title') || 'Concept Mastery Tracker'}
        </CardTitle>
        <CardDescription>
          {t('dashboard.concepts.description')?.replace('{count}', concepts.length.toString()) || 
            `Track your understanding of ${concepts.length} concepts across all subjects`}
        </CardDescription>
        {masteredCount > 0 && (
          <div className="flex items-center gap-2 text-sm bg-gradient-to-r from-yellow-500/10 to-amber-500/10 p-3 rounded-lg border border-yellow-500/20 mt-2">
            <Coins className="h-4 w-4 text-yellow-500" />
            <span className="text-yellow-700 dark:text-yellow-300">
              <strong>{t('dashboard.concepts.masteredCoins')?.replace('{count}', masteredCount.toString()) || 
                `Mastered ${masteredCount} concepts!`}</strong> {t('dashboard.concepts.earnEduCoins') || 'Each mastery earns you EduCoins.'}
            </span>
            <Sparkles className="h-4 w-4 text-yellow-500" />
          </div>
        )}
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Overall Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card className="bg-green-500/5 border-green-500/20">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">{t('dashboard.concepts.mastered') || 'Mastered'}</p>
                  <p className="text-3xl font-bold text-green-500">{masteredCount}</p>
                </div>
                <CheckCircle2 className="w-8 h-8 text-green-500" />
              </div>
            </CardContent>
          </Card>

          <Card className="bg-yellow-500/5 border-yellow-500/20">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">{t('dashboard.concepts.inProgress') || 'In Progress'}</p>
                  <p className="text-3xl font-bold text-yellow-500">{inProgressCount}</p>
                </div>
                <Clock className="w-8 h-8 text-yellow-500" />
              </div>
            </CardContent>
          </Card>

          <Card className="bg-red-500/5 border-red-500/20">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">{t('dashboard.concepts.needsReview') || 'Needs Review'}</p>
                  <p className="text-3xl font-bold text-red-500">{strugglingCount}</p>
                </div>
                <AlertCircle className="w-8 h-8 text-red-500" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Subject Tabs */}
        <Tabs value={selectedSubject} onValueChange={setSelectedSubject}>
          <TabsList className="w-full flex-wrap h-auto">
            <TabsTrigger value="all">{t('dashboard.concepts.allSubjects') || 'All Subjects'} ({concepts.length})</TabsTrigger>
            {subjects.map(subject => (
              <TabsTrigger key={subject} value={subject}>
                {subject} ({concepts.filter(c => c.subject === subject).length})
              </TabsTrigger>
            ))}
          </TabsList>

          <TabsContent value={selectedSubject} className="space-y-3 mt-4">
            {filteredConcepts.length === 0 ? (
              <Card className="col-span-full">
                <CardContent className="flex flex-col items-center justify-center py-12 text-center">
                  <BookOpen className="h-12 w-12 text-muted-foreground/50 mb-4" />
                  <h3 className="font-semibold text-lg mb-2">{t('dashboard.concepts.noConceptsTracked') || 'No concepts tracked yet'}</h3>
                  <p className="text-muted-foreground text-sm max-w-md mb-4">
                    {t('dashboard.concepts.startLearningToTrack') || 'Start learning from your Textbook section to track your concept mastery, or ask questions to your AI tutors!'}
                  </p>
                  {onNavigateToTextbook && (
                    <Button 
                      variant="outline" 
                      onClick={onNavigateToTextbook}
                      className="gap-2"
                    >
                      <BookOpen className="h-4 w-4" />
                      {t('dashboard.concepts.goToTextbook') || 'Go to Textbook'}
                    </Button>
                  )}
                </CardContent>
              </Card>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {filteredConcepts.map((concept, idx) => (
                  <Card key={idx} className="hover:bg-accent/50 transition-colors">
                    <CardContent className="p-4 space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2">
                          {getStatusIcon(concept.status)}
                          <h4 className="font-medium capitalize">{concept.name}</h4>
                        </div>
                        {getStatusBadge(concept.status)}
                      </div>

                      <div className="space-y-2">
                        <div className="flex items-center justify-between text-sm text-muted-foreground">
                          <span>{t('dashboard.concepts.masteryLevel') || 'Mastery Level'}</span>
                          <span>{getMasteryPercentage(concept)}%</span>
                        </div>
                        <Progress value={getMasteryPercentage(concept)} />
                      </div>

                      <div className="flex items-center justify-between text-xs text-muted-foreground">
                        <span>{concept.sessionsWithConcept} {t('dashboard.concepts.sessions') || 'sessions'}</span>
                        <span>{t('dashboard.concepts.lastSeen') || 'Last seen'}: {new Date(concept.lastSeen).toLocaleDateString()}</span>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}

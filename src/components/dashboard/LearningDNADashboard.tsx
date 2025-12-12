import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { supabase } from '@/integrations/supabase/client';
import { Brain, Sparkles, Target, TrendingUp, RefreshCw, Lightbulb, AlertCircle, Clock, MessageSquare, BookOpen, Activity } from 'lucide-react';
import { toast } from 'sonner';

interface PatternData {
  pattern_name: string;
  confidence: number;
  category: string;
}

interface TeachingAdaptation {
  pattern_name: string;
  teaching_strategy: string;
  prompt_modification: string;
  example_phrase?: string;
}

interface DNAStats {
  total_interactions: number;
  total_questions: number;
  total_sessions: number;
  total_study_minutes: number;
  cognitive_patterns: Record<string, number>;
  error_mastery_patterns: Record<string, number>;
  behavioral_patterns: Record<string, number>;
  affective_patterns: Record<string, number>;
  meta_cognitive_patterns: Record<string, number>;
  performance_patterns: Record<string, number>;
  last_updated: string | null;
}

const CATEGORY_LABELS: Record<string, string> = {
  cognitive: 'Cognitive Style',
  error_mastery: 'Error Mastery',
  behavioral: 'Learning Behavior',
  affective: 'Emotional Patterns',
  meta_cognitive: 'Self-Awareness',
  performance: 'Performance'
};

const CATEGORY_ICONS: Record<string, React.ReactNode> = {
  cognitive: <Brain className="h-4 w-4" />,
  error_mastery: <Target className="h-4 w-4" />,
  behavioral: <TrendingUp className="h-4 w-4" />,
  affective: <Sparkles className="h-4 w-4" />,
  meta_cognitive: <Lightbulb className="h-4 w-4" />,
  performance: <AlertCircle className="h-4 w-4" />
};

// Minimum interactions needed to start building patterns
const MIN_INTERACTIONS_FOR_PATTERNS = 5;
const MIN_INTERACTIONS_FOR_RELIABLE_PATTERNS = 20;

export function LearningDNADashboard() {
  const [loading, setLoading] = useState(true);
  const [top5Patterns, setTop5Patterns] = useState<PatternData[]>([]);
  const [adaptations, setAdaptations] = useState<TeachingAdaptation[]>([]);
  const [stats, setStats] = useState<DNAStats | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const fetchDNAData = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      // Fetch DNA context (includes DNA, top 5 patterns, and adaptations)
      const { data: contextData, error: contextError } = await supabase.functions.invoke('learning-dna-engine', {
        body: { action: 'get_context' }
      });

      if (contextError) throw contextError;

      if (contextData) {
        // Fix: Use correct property name from API response
        setTop5Patterns(contextData.top_5_patterns || []);
        setAdaptations(contextData.adaptations || []);
        
        // Build stats from the DNA object returned in context
        if (contextData.dna) {
          const dna = contextData.dna;
          setStats({
            total_interactions: dna.total_interactions || 0,
            total_questions: dna.total_questions_answered || 0,
            total_sessions: dna.total_sessions || 0,
            total_study_minutes: dna.total_study_minutes || 0,
            cognitive_patterns: dna.cognitive_patterns || {},
            error_mastery_patterns: dna.error_mastery_patterns || {},
            behavioral_patterns: dna.behavioral_patterns || {},
            affective_patterns: dna.affective_patterns || {},
            meta_cognitive_patterns: dna.meta_cognitive_patterns || {},
            performance_patterns: dna.performance_patterns || {},
            last_updated: dna.last_dna_update
          });
        }
      }
    } catch (error) {
      console.error('Error fetching DNA data:', error);
      toast.error('Failed to load learning profile');
    } finally {
      setLoading(false);
    }
  };

  const recalculatePatterns = async () => {
    setRefreshing(true);
    try {
      const { error } = await supabase.functions.invoke('learning-dna-engine', {
        body: { action: 'recalculate_top_5' }
      });

      if (error) throw error;

      toast.success('Learning patterns recalculated');
      await fetchDNAData();
    } catch (error) {
      console.error('Error recalculating patterns:', error);
      toast.error('Failed to recalculate patterns');
    } finally {
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchDNAData();
  }, []);

  const getConfidenceColor = (confidence: number) => {
    if (confidence >= 0.8) return 'bg-green-500';
    if (confidence >= 0.6) return 'bg-blue-500';
    if (confidence >= 0.4) return 'bg-yellow-500';
    return 'bg-muted';
  };

  const formatPatternName = (name: string) => {
    return name.split('_').map(word => 
      word.charAt(0).toUpperCase() + word.slice(1)
    ).join(' ');
  };

  // Calculate DNA building progress
  const getDNABuildProgress = () => {
    const interactions = stats?.total_interactions || 0;
    if (interactions >= MIN_INTERACTIONS_FOR_RELIABLE_PATTERNS) return 100;
    return Math.round((interactions / MIN_INTERACTIONS_FOR_RELIABLE_PATTERNS) * 100);
  };

  const getPatternReliabilityLabel = () => {
    const interactions = stats?.total_interactions || 0;
    if (interactions >= MIN_INTERACTIONS_FOR_RELIABLE_PATTERNS) return 'Reliable';
    if (interactions >= MIN_INTERACTIONS_FOR_PATTERNS) return 'Building';
    return 'Collecting Data';
  };

  const formatDuration = (minutes: number) => {
    if (minutes < 60) return `${minutes} min`;
    const hours = Math.floor(minutes / 60);
    const remainingMins = minutes % 60;
    return remainingMins > 0 ? `${hours}h ${remainingMins}m` : `${hours}h`;
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-48" />
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map(i => (
            <Skeleton key={i} className="h-24" />
          ))}
        </div>
        <Skeleton className="h-64" />
      </div>
    );
  }

  const hasMinimumData = (stats?.total_interactions || 0) >= MIN_INTERACTIONS_FOR_PATTERNS;
  const hasReliableData = (stats?.total_interactions || 0) >= MIN_INTERACTIONS_FOR_RELIABLE_PATTERNS;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold flex items-center gap-2">
            <Brain className="h-6 w-6 text-primary" />
            Learning DNA
          </h2>
          <p className="text-muted-foreground">
            Your personalized learning profile based on {stats?.total_interactions || 0} interactions
          </p>
        </div>
        <Button 
          variant="outline" 
          size="sm" 
          onClick={recalculatePatterns}
          disabled={refreshing || !hasMinimumData}
        >
          <RefreshCw className={`h-4 w-4 mr-2 ${refreshing ? 'animate-spin' : ''}`} />
          Refresh
        </Button>
      </div>

      {/* Stats Overview Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-full bg-primary/10">
                <Activity className="h-5 w-5 text-primary" />
              </div>
              <div>
                <p className="text-2xl font-bold">{stats?.total_interactions || 0}</p>
                <p className="text-xs text-muted-foreground">Total Interactions</p>
              </div>
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="pt-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-full bg-blue-500/10">
                <MessageSquare className="h-5 w-5 text-blue-500" />
              </div>
              <div>
                <p className="text-2xl font-bold">{stats?.total_questions || 0}</p>
                <p className="text-xs text-muted-foreground">Questions Answered</p>
              </div>
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="pt-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-full bg-green-500/10">
                <BookOpen className="h-5 w-5 text-green-500" />
              </div>
              <div>
                <p className="text-2xl font-bold">{stats?.total_sessions || 0}</p>
                <p className="text-xs text-muted-foreground">Learning Sessions</p>
              </div>
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="pt-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-full bg-orange-500/10">
                <Clock className="h-5 w-5 text-orange-500" />
              </div>
              <div>
                <p className="text-2xl font-bold">{formatDuration(stats?.total_study_minutes || 0)}</p>
                <p className="text-xs text-muted-foreground">Time Spent Learning</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* DNA Building Progress */}
      {!hasReliableData && (
        <Card className="border-dashed border-2">
          <CardContent className="pt-4">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <Sparkles className="h-5 w-5 text-primary animate-pulse" />
                <span className="font-medium">Building Your Learning DNA</span>
              </div>
              <Badge variant={hasMinimumData ? "secondary" : "outline"}>
                {getPatternReliabilityLabel()}
              </Badge>
            </div>
            <Progress value={getDNABuildProgress()} className="h-2 mb-2" />
            <p className="text-sm text-muted-foreground">
              {hasMinimumData 
                ? `${MIN_INTERACTIONS_FOR_RELIABLE_PATTERNS - (stats?.total_interactions || 0)} more interactions for reliable patterns`
                : `Complete ${MIN_INTERACTIONS_FOR_PATTERNS - (stats?.total_interactions || 0)} more interactions to start seeing patterns`
              }
            </p>
          </CardContent>
        </Card>
      )}

      {/* Top 5 Patterns */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-primary" />
            Your Top Learning Patterns
          </CardTitle>
          <CardDescription>
            {hasMinimumData 
              ? "These patterns shape how your AI tutors teach you"
              : "Patterns will appear as you interact with tutors and complete tests"
            }
          </CardDescription>
        </CardHeader>
        <CardContent>
          {top5Patterns.length > 0 ? (
            <div className="space-y-4">
              {top5Patterns.map((pattern, index) => (
                <div key={pattern.pattern_name} className="space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="text-lg font-semibold text-muted-foreground">
                        #{index + 1}
                      </span>
                      <span className="font-medium">
                        {formatPatternName(pattern.pattern_name)}
                      </span>
                      <Badge variant="secondary" className="text-xs">
                        {CATEGORY_LABELS[pattern.category] || pattern.category}
                      </Badge>
                      {!hasReliableData && (
                        <Badge variant="outline" className="text-xs">
                          Preliminary
                        </Badge>
                      )}
                    </div>
                    <span className="text-sm font-medium">
                      {Math.round(pattern.confidence * 100)}%
                    </span>
                  </div>
                  <Progress 
                    value={pattern.confidence * 100} 
                    className="h-2"
                  />
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8">
              <Brain className="h-16 w-16 mx-auto mb-4 text-muted-foreground/30" />
              <h3 className="text-lg font-semibold mb-2">Start Building Your Learning DNA</h3>
              <p className="text-muted-foreground mb-4 max-w-md mx-auto">
                Your unique learning patterns will emerge as you interact with the platform. 
                Here's how to get started:
              </p>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-left max-w-2xl mx-auto">
                <div className="p-3 rounded-lg bg-secondary/30">
                  <MessageSquare className="h-5 w-5 text-primary mb-2" />
                  <p className="text-sm font-medium">Ask Questions</p>
                  <p className="text-xs text-muted-foreground">Chat with AI tutors about your subjects</p>
                </div>
                <div className="p-3 rounded-lg bg-secondary/30">
                  <Target className="h-5 w-5 text-primary mb-2" />
                  <p className="text-sm font-medium">Take Tests</p>
                  <p className="text-xs text-muted-foreground">Complete mastery tests to unlock topics</p>
                </div>
                <div className="p-3 rounded-lg bg-secondary/30">
                  <BookOpen className="h-5 w-5 text-primary mb-2" />
                  <p className="text-sm font-medium">Practice Regularly</p>
                  <p className="text-xs text-muted-foreground">Consistent practice builds accurate patterns</p>
                </div>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      <Tabs defaultValue="adaptations" className="w-full">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="adaptations">Teaching Adaptations</TabsTrigger>
          <TabsTrigger value="categories">Pattern Categories</TabsTrigger>
        </TabsList>

        <TabsContent value="adaptations" className="space-y-4">
          {adaptations.length > 0 ? (
            adaptations.map((adaptation, index) => (
              <Card key={index}>
                <CardContent className="pt-4">
                  <div className="flex items-start gap-3">
                    <div className="p-2 rounded-full bg-primary/10">
                      <Lightbulb className="h-4 w-4 text-primary" />
                    </div>
                    <div className="flex-1">
                      <p className="font-medium">
                        {formatPatternName(adaptation.pattern_name)}
                      </p>
                      <p className="text-sm text-muted-foreground mt-1">
                        {adaptation.teaching_strategy}
                      </p>
                      {adaptation.example_phrase && (
                        <p className="text-xs text-muted-foreground mt-2 italic">
                          "{adaptation.example_phrase}"
                        </p>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))
          ) : (
            <Card>
              <CardContent className="py-8 text-center">
                <Lightbulb className="h-12 w-12 mx-auto mb-4 text-muted-foreground/30" />
                <p className="font-medium mb-1">No Teaching Adaptations Yet</p>
                <p className="text-sm text-muted-foreground">
                  {hasMinimumData 
                    ? "Continue learning to unlock personalized teaching strategies"
                    : "Complete more interactions to enable adaptive teaching"
                  }
                </p>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="categories">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {stats && Object.entries({
              cognitive: stats.cognitive_patterns,
              error_mastery: stats.error_mastery_patterns,
              behavioral: stats.behavioral_patterns,
              affective: stats.affective_patterns,
              meta_cognitive: stats.meta_cognitive_patterns,
              performance: stats.performance_patterns
            }).map(([category, patterns]) => (
              <Card key={category}>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm flex items-center gap-2">
                    {CATEGORY_ICONS[category]}
                    {CATEGORY_LABELS[category]}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    {patterns && Object.entries(patterns)
                      .filter(([_, value]) => value > 0.3)
                      .sort(([, a], [, b]) => b - a)
                      .slice(0, 3)
                      .map(([name, value]) => (
                        <div key={name} className="flex items-center justify-between text-sm">
                          <span className="text-muted-foreground truncate">
                            {formatPatternName(name)}
                          </span>
                          <div className="flex items-center gap-2">
                            <div className={`h-2 w-2 rounded-full ${getConfidenceColor(value)}`} />
                            <span>{Math.round(value * 100)}%</span>
                          </div>
                        </div>
                      ))}
                    {(!patterns || Object.values(patterns).every(v => v <= 0.3)) && (
                      <p className="text-xs text-muted-foreground">
                        {hasMinimumData ? "No strong patterns yet" : "Collecting data..."}
                      </p>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>
      </Tabs>

      {/* Last Updated */}
      {stats?.last_updated && (
        <p className="text-xs text-muted-foreground text-center">
          Last updated: {new Date(stats.last_updated).toLocaleString()}
        </p>
      )}
    </div>
  );
}

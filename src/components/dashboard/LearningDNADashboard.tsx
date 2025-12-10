import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { supabase } from '@/integrations/supabase/client';
import { Brain, Sparkles, Target, TrendingUp, RefreshCw, Lightbulb, AlertCircle } from 'lucide-react';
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

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-48" />
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3].map(i => (
            <Skeleton key={i} className="h-32" />
          ))}
        </div>
      </div>
    );
  }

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
          disabled={refreshing}
        >
          <RefreshCw className={`h-4 w-4 mr-2 ${refreshing ? 'animate-spin' : ''}`} />
          Refresh
        </Button>
      </div>

      {/* Top 5 Patterns */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-primary" />
            Your Top Learning Patterns
          </CardTitle>
          <CardDescription>
            These patterns shape how your AI tutors teach you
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
            <div className="text-center py-8 text-muted-foreground">
              <Brain className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p>Start learning to build your DNA profile!</p>
              <p className="text-sm">Your patterns will appear after a few interactions.</p>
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
              <CardContent className="py-8 text-center text-muted-foreground">
                <p>No specific adaptations yet. Keep learning!</p>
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
                      <p className="text-xs text-muted-foreground">No strong patterns yet</p>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}

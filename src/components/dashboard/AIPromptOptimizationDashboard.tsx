import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  Sparkles, RefreshCw, TrendingUp, Brain, 
  CheckCircle, Clock, AlertTriangle, Zap 
} from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';

interface PromptAdjustment {
  id: string;
  tutor_type: string;
  adjustment_type: string;
  problem_description: string;
  adjustment_rationale: string;
  expected_improvement: number;
  pre_adjustment_accuracy: number;
  post_adjustment_accuracy: number | null;
  approval_status: string;
  applied_at: string | null;
  created_at: string;
  error_examples: any;
}

export const AIPromptOptimizationDashboard = () => {
  const [adjustments, setAdjustments] = useState<PromptAdjustment[]>([]);
  const [loading, setLoading] = useState(false);
  const [optimizing, setOptimizing] = useState(false);
  const [selectedSubject, setSelectedSubject] = useState<string>('all');
  const { toast } = useToast();

  useEffect(() => {
    fetchAdjustments();
  }, []);

  const fetchAdjustments = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('ai_prompt_adjustments')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(100);

      if (error) throw error;
      setAdjustments(data || []);
    } catch (error) {
      console.error('Error fetching adjustments:', error);
      toast({
        title: 'Error',
        description: 'Failed to load prompt adjustments',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const runOptimization = async () => {
    setOptimizing(true);
    try {
      const { data, error } = await supabase.functions.invoke('optimize-ai-prompts');

      if (error) throw error;

      toast({
        title: 'Optimization Complete',
        description: `Generated ${data.optimizations?.length || 0} prompt improvements`,
      });

      await fetchAdjustments();
    } catch (error) {
      console.error('Error running optimization:', error);
      toast({
        title: 'Optimization Failed',
        description: error instanceof Error ? error.message : 'Unknown error',
        variant: 'destructive',
      });
    } finally {
      setOptimizing(false);
    }
  };

  const subjects = ['all', ...Array.from(new Set(adjustments.map(a => a.tutor_type)))];
  const filteredAdjustments = selectedSubject === 'all' 
    ? adjustments 
    : adjustments.filter(a => a.tutor_type === selectedSubject);

  const statusCounts = {
    pending: adjustments.filter(a => a.approval_status === 'pending_auto_apply').length,
    applied: adjustments.filter(a => a.approval_status === 'auto_applied').length,
    measuring: adjustments.filter(a => a.approval_status === 'auto_applied' && !a.post_adjustment_accuracy).length,
  };

  const avgImprovement = adjustments
    .filter(a => a.post_adjustment_accuracy && a.pre_adjustment_accuracy)
    .reduce((sum, a) => sum + (a.post_adjustment_accuracy! - a.pre_adjustment_accuracy), 0) / 
    Math.max(1, adjustments.filter(a => a.post_adjustment_accuracy).length);

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'auto_applied':
        return <Badge className="bg-green-500">Auto-Applied</Badge>;
      case 'pending_auto_apply':
        return <Badge className="bg-yellow-500">Pending</Badge>;
      case 'measuring_impact':
        return <Badge className="bg-blue-500">Measuring</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  const getPriorityColor = (expectedImprovement: number) => {
    if (expectedImprovement >= 15) return 'text-red-500';
    if (expectedImprovement >= 10) return 'text-orange-500';
    return 'text-blue-500';
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <div className="flex justify-between items-start">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Brain className="h-6 w-6" />
                AI Prompt Self-Optimization
              </CardTitle>
              <CardDescription>
                AI continuously analyzes its own performance and optimizes teaching strategies
              </CardDescription>
            </div>
            <Button 
              onClick={runOptimization} 
              disabled={optimizing}
              className="gap-2"
            >
              <Sparkles className={`h-4 w-4 ${optimizing ? 'animate-pulse' : ''}`} />
              Analyze & Optimize
            </Button>
          </div>
        </CardHeader>
      </Card>

      {/* Stats Overview */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="text-center">
              <p className="text-sm text-muted-foreground">Total Optimizations</p>
              <p className="text-3xl font-bold mt-2">{adjustments.length}</p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="text-center">
              <p className="text-sm text-muted-foreground">Auto-Applied</p>
              <p className="text-3xl font-bold mt-2 text-green-600">{statusCounts.applied}</p>
              <p className="text-xs text-muted-foreground mt-1">
                {statusCounts.pending} pending
              </p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="text-center">
              <p className="text-sm text-muted-foreground">Avg Improvement</p>
              <p className="text-3xl font-bold mt-2 text-blue-600">
                +{avgImprovement.toFixed(1)}%
              </p>
              <p className="text-xs text-muted-foreground mt-1">
                accuracy gain
              </p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="text-center">
              <p className="text-sm text-muted-foreground">Active Learning</p>
              <div className="flex items-center justify-center gap-2 mt-2">
                <Zap className="h-6 w-6 text-yellow-500 animate-pulse" />
                <p className="text-xl font-bold">Continuous</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Subject Filter */}
      <div className="flex gap-2 flex-wrap">
        {subjects.map((subject) => (
          <Button
            key={subject}
            variant={selectedSubject === subject ? 'default' : 'outline'}
            onClick={() => setSelectedSubject(subject)}
            size="sm"
          >
            {subject}
          </Button>
        ))}
      </div>

      <Tabs defaultValue="optimizations" className="space-y-4">
        <TabsList>
          <TabsTrigger value="optimizations">Optimizations</TabsTrigger>
          <TabsTrigger value="impact">Impact Analysis</TabsTrigger>
          <TabsTrigger value="insights">AI Insights</TabsTrigger>
        </TabsList>

        <TabsContent value="optimizations" className="space-y-4">
          {loading ? (
            <div className="text-center py-8 text-muted-foreground">
              Loading optimizations...
            </div>
          ) : filteredAdjustments.length === 0 ? (
            <Alert>
              <AlertTriangle className="h-4 w-4" />
              <AlertDescription>
                No prompt optimizations yet. Run the analyzer to generate AI-driven improvements.
              </AlertDescription>
            </Alert>
          ) : (
            <div className="space-y-4">
              {filteredAdjustments.map((adjustment) => (
                <Card key={adjustment.id}>
                  <CardContent className="p-4">
                    <div className="flex justify-between items-start mb-3">
                      <div>
                        <h3 className="font-semibold text-lg">{adjustment.tutor_type}</h3>
                        <p className="text-sm text-muted-foreground">
                          {adjustment.adjustment_type.replace(/_/g, ' ')}
                        </p>
                      </div>
                      <div className="flex gap-2 items-center">
                        {getStatusBadge(adjustment.approval_status)}
                        <Badge 
                          variant="outline" 
                          className={getPriorityColor(adjustment.expected_improvement)}
                        >
                          +{adjustment.expected_improvement}% expected
                        </Badge>
                      </div>
                    </div>

                    <div className="space-y-3">
                      <div>
                        <p className="text-sm font-semibold mb-1">Problem Identified:</p>
                        <p className="text-sm text-muted-foreground">
                          {adjustment.problem_description}
                        </p>
                      </div>

                      <div>
                        <p className="text-sm font-semibold mb-1">AI Optimization Strategy:</p>
                        <p className="text-sm text-muted-foreground">
                          {adjustment.adjustment_rationale}
                        </p>
                      </div>

                      {adjustment.error_examples?.commonErrors && (
                        <div>
                          <p className="text-sm font-semibold mb-1">Analysis:</p>
                          <div className="text-xs text-muted-foreground space-y-1">
                            {adjustment.error_examples.commonErrors.map((error: string, idx: number) => (
                              <p key={idx}>• {error}</p>
                            ))}
                          </div>
                        </div>
                      )}

                      <div className="grid grid-cols-2 gap-4 pt-3 border-t">
                        <div>
                          <p className="text-xs text-muted-foreground">Pre-Optimization</p>
                          <p className="text-lg font-bold">
                            {adjustment.pre_adjustment_accuracy.toFixed(1)}%
                          </p>
                        </div>
                        <div>
                          <p className="text-xs text-muted-foreground">Post-Optimization</p>
                          <p className="text-lg font-bold text-green-600">
                            {adjustment.post_adjustment_accuracy 
                              ? `${adjustment.post_adjustment_accuracy.toFixed(1)}%` 
                              : 'Measuring...'}
                          </p>
                        </div>
                      </div>

                      {adjustment.applied_at && (
                        <p className="text-xs text-muted-foreground">
                          Applied: {new Date(adjustment.applied_at).toLocaleString()}
                        </p>
                      )}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="impact" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Accuracy Improvement Over Time</CardTitle>
              <CardDescription>Impact of AI self-optimization on teaching quality</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="h-80">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart 
                    data={adjustments
                      .filter(a => a.post_adjustment_accuracy)
                      .map(a => ({
                        subject: a.tutor_type,
                        before: a.pre_adjustment_accuracy,
                        after: a.post_adjustment_accuracy,
                        improvement: (a.post_adjustment_accuracy || 0) - a.pre_adjustment_accuracy,
                      }))
                    }
                  >
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="subject" />
                    <YAxis />
                    <Tooltip />
                    <Legend />
                    <Line 
                      type="monotone" 
                      dataKey="before" 
                      stroke="hsl(var(--muted-foreground))" 
                      strokeWidth={2}
                      name="Before Optimization"
                    />
                    <Line 
                      type="monotone" 
                      dataKey="after" 
                      stroke="hsl(var(--primary))" 
                      strokeWidth={3}
                      name="After Optimization"
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="insights" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>AI Learning Insights</CardTitle>
              <CardDescription>What the AI has learned about effective teaching</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <Alert>
                  <Brain className="h-4 w-4" />
                  <AlertDescription>
                    <strong>Self-Learning Pattern:</strong> The AI continuously monitors its teaching 
                    effectiveness across subjects, identifies weak areas, and automatically adjusts its 
                    approach to improve student outcomes—all without human intervention.
                  </AlertDescription>
                </Alert>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <Card>
                    <CardContent className="pt-6">
                      <div className="flex items-start gap-3">
                        <CheckCircle className="h-5 w-5 text-green-500 mt-1" />
                        <div>
                          <p className="font-semibold mb-1">Successful Strategies</p>
                          <p className="text-sm text-muted-foreground">
                            Step-by-step reasoning, explicit verification checks, and subject-specific 
                            examples significantly improve accuracy.
                          </p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardContent className="pt-6">
                      <div className="flex items-start gap-3">
                        <TrendingUp className="h-5 w-5 text-blue-500 mt-1" />
                        <div>
                          <p className="font-semibold mb-1">Optimization Impact</p>
                          <p className="text-sm text-muted-foreground">
                            Average {avgImprovement.toFixed(1)}% accuracy improvement across all 
                            optimized subjects, with some seeing 20%+ gains.
                          </p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardContent className="pt-6">
                      <div className="flex items-start gap-3">
                        <Clock className="h-5 w-5 text-orange-500 mt-1" />
                        <div>
                          <p className="font-semibold mb-1">Continuous Learning</p>
                          <p className="text-sm text-muted-foreground">
                            AI analyzes every student interaction to refine its teaching approach 
                            in real-time, getting smarter with each session.
                          </p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardContent className="pt-6">
                      <div className="flex items-start gap-3">
                        <Sparkles className="h-5 w-5 text-purple-500 mt-1" />
                        <div>
                          <p className="font-semibold mb-1">Subject Specialization</p>
                          <p className="text-sm text-muted-foreground">
                            Each subject's AI tutor independently optimizes its teaching style 
                            based on that domain's unique patterns and requirements.
                          </p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

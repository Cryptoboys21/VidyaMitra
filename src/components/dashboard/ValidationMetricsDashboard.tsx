import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { TrendingUp, TrendingDown, AlertTriangle, CheckCircle, Activity, Settings } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { ConfidenceCalibrationDashboard } from './ConfidenceCalibrationDashboard';
import { ThresholdManagementDashboard } from './ThresholdManagementDashboard';

interface ValidationMetric {
  id: string;
  evaluation_type: string;
  subject: string;
  topic: string;
  total_evaluations: number;
  expert_reviewed_count: number;
  ai_agreement_count: number;
  ai_disagreement_count: number;
  accuracy_rate: number;
  overscoring_count: number;
  underscoring_count: number;
  avg_score_difference: number;
  avg_ai_confidence: number;
  avg_expert_score: number;
  period_start: string;
  period_end: string;
}

export const ValidationMetricsDashboard = () => {
  const [metrics, setMetrics] = useState<ValidationMetric[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedSubject, setSelectedSubject] = useState<string>('all');
  const { toast } = useToast();

  useEffect(() => {
    fetchMetrics();
  }, []);

  const fetchMetrics = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('answer_validation_metrics')
        .select('*')
        .order('period_start', { ascending: false })
        .limit(100);

      if (error) throw error;
      setMetrics(data || []);
    } catch (error) {
      console.error('Error fetching validation metrics:', error);
      toast({
        title: 'Error',
        description: 'Failed to load validation metrics',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const subjects = ['all', ...Array.from(new Set(metrics.map(m => m.subject)))];

  const filteredMetrics = selectedSubject === 'all' 
    ? metrics 
    : metrics.filter(m => m.subject === selectedSubject);

  // Calculate overall statistics
  const overallStats = filteredMetrics.reduce((acc, m) => {
    acc.totalReviewed += m.expert_reviewed_count;
    acc.totalAgreements += m.ai_agreement_count;
    acc.totalDisagreements += m.ai_disagreement_count;
    acc.totalOverscoring += m.overscoring_count;
    acc.totalUnderscoring += m.underscoring_count;
    return acc;
  }, {
    totalReviewed: 0,
    totalAgreements: 0,
    totalDisagreements: 0,
    totalOverscoring: 0,
    totalUnderscoring: 0,
  });

  const overallAccuracy = overallStats.totalReviewed > 0
    ? (overallStats.totalAgreements / overallStats.totalReviewed) * 100
    : 0;

  const getAccuracyColor = (accuracy: number) => {
    if (accuracy >= 90) return 'text-green-600';
    if (accuracy >= 70) return 'text-yellow-600';
    return 'text-red-600';
  };

  const getAccuracyBadge = (accuracy: number) => {
    if (accuracy >= 90) return <Badge variant="default" className="bg-green-600">Excellent</Badge>;
    if (accuracy >= 70) return <Badge variant="secondary">Good</Badge>;
    return <Badge variant="destructive">Needs Improvement</Badge>;
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <TrendingUp className="h-6 w-6" />
            AI Validation Metrics
          </CardTitle>
          <CardDescription>
            Track AI evaluation accuracy against expert reviews
          </CardDescription>
        </CardHeader>
      </Card>

      {/* Overall Statistics */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="text-center">
              <p className="text-sm text-muted-foreground">Overall Accuracy</p>
              <p className={`text-3xl font-bold mt-2 ${getAccuracyColor(overallAccuracy)}`}>
                {overallAccuracy.toFixed(1)}%
              </p>
              <div className="mt-2">
                {getAccuracyBadge(overallAccuracy)}
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="text-center">
              <p className="text-sm text-muted-foreground">Expert Reviews</p>
              <p className="text-3xl font-bold mt-2">{overallStats.totalReviewed}</p>
              <p className="text-xs text-muted-foreground mt-2">
                {overallStats.totalAgreements} agreements
              </p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="text-center">
              <p className="text-sm text-muted-foreground">AI Overscoring</p>
              <p className="text-3xl font-bold mt-2 text-orange-600">
                {overallStats.totalOverscoring}
              </p>
              <p className="text-xs text-muted-foreground mt-2">
                Scored higher than expert
              </p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="text-center">
              <p className="text-sm text-muted-foreground">AI Underscoring</p>
              <p className="text-3xl font-bold mt-2 text-blue-600">
                {overallStats.totalUnderscoring}
              </p>
              <p className="text-xs text-muted-foreground mt-2">
                Scored lower than expert
              </p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Navigation Tabs */}
      <Tabs defaultValue="metrics" className="space-y-4">
        <TabsList>
          <TabsTrigger value="metrics" className="flex items-center gap-2">
            <TrendingUp className="h-4 w-4" />
            Validation Metrics
          </TabsTrigger>
          <TabsTrigger value="calibration" className="flex items-center gap-2">
            <Activity className="h-4 w-4" />
            Confidence Calibration
          </TabsTrigger>
          <TabsTrigger value="thresholds" className="flex items-center gap-2">
            <Settings className="h-4 w-4" />
            Threshold Management
          </TabsTrigger>
        </TabsList>

        <TabsContent value="metrics" className="space-y-4">
          {/* Subject Filter */}
          <Tabs value={selectedSubject} onValueChange={setSelectedSubject}>
            <TabsList className="w-full flex-wrap h-auto">
              {subjects.map((subject) => (
                <TabsTrigger key={subject} value={subject} className="flex-1">
                  {subject}
                </TabsTrigger>
              ))}
            </TabsList>

        <TabsContent value={selectedSubject} className="space-y-4 mt-6">
          {loading ? (
            <div className="text-center py-8 text-muted-foreground">
              Loading metrics...
            </div>
          ) : filteredMetrics.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <AlertTriangle className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p>No validation data available yet</p>
              <p className="text-sm mt-2">Expert reviews will appear here once completed</p>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredMetrics.map((metric) => (
                <Card key={metric.id}>
                  <CardHeader>
                    <div className="flex justify-between items-start">
                      <div>
                        <CardTitle className="text-lg">{metric.subject}</CardTitle>
                        <CardDescription>
                          {metric.topic || 'All Topics'} · {metric.evaluation_type}
                        </CardDescription>
                      </div>
                      <div className="text-right">
                        <p className={`text-2xl font-bold ${getAccuracyColor(metric.accuracy_rate)}`}>
                          {metric.accuracy_rate.toFixed(1)}%
                        </p>
                        {getAccuracyBadge(metric.accuracy_rate)}
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div>
                      <div className="flex justify-between text-sm mb-2">
                        <span>Expert Agreement Rate</span>
                        <span className="font-medium">
                          {metric.ai_agreement_count} / {metric.expert_reviewed_count}
                        </span>
                      </div>
                      <Progress value={metric.accuracy_rate} className="h-2" />
                    </div>

                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                      <div>
                        <p className="text-muted-foreground">Avg AI Confidence</p>
                        <p className="font-semibold mt-1">
                          {metric.avg_ai_confidence?.toFixed(1) || 'N/A'}%
                        </p>
                      </div>
                      <div>
                        <p className="text-muted-foreground">Avg Expert Score</p>
                        <p className="font-semibold mt-1">
                          {metric.avg_expert_score?.toFixed(1) || 'N/A'}
                        </p>
                      </div>
                      <div>
                        <p className="text-muted-foreground">Overscoring</p>
                        <p className="font-semibold mt-1 text-orange-600">
                          {metric.overscoring_count}
                        </p>
                      </div>
                      <div>
                        <p className="text-muted-foreground">Underscoring</p>
                        <p className="font-semibold mt-1 text-blue-600">
                          {metric.underscoring_count}
                        </p>
                      </div>
                    </div>

                    <div className="flex justify-between items-center text-xs text-muted-foreground pt-2 border-t">
                      <span>
                        Period: {new Date(metric.period_start).toLocaleDateString()} - {new Date(metric.period_end).toLocaleDateString()}
                      </span>
                      <span>
                        Avg Score Difference: ±{metric.avg_score_difference.toFixed(2)}
                      </span>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
            </TabsContent>
          </Tabs>
        </TabsContent>

        <TabsContent value="calibration">
          <ConfidenceCalibrationDashboard />
        </TabsContent>

        <TabsContent value="thresholds">
          <ThresholdManagementDashboard />
        </TabsContent>
      </Tabs>
    </div>
  );
};
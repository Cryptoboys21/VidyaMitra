import { useEffect, useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { 
  TrendingUp, 
  TrendingDown, 
  Minus,
  Zap, 
  Target,
  Clock,
  CheckCircle2,
  Activity,
  RefreshCw
} from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

interface LearningVelocity {
  id: string;
  subject: string;
  week_start_date: string;
  topics_completed: number;
  questions_attempted: number;
  questions_correct: number;
  time_spent_minutes: number;
  velocity_score: number;
  consistency_score: number;
  improvement_rate: number | null;
  avg_mastery_score: number | null;
}

interface LearningVelocityCardProps {
  studentId: string;
  subject?: string;
}

export function LearningVelocityCard({ studentId, subject }: LearningVelocityCardProps) {
  const [velocity, setVelocity] = useState<LearningVelocity | null>(null);
  const [loading, setLoading] = useState(true);
  const [calculating, setCalculating] = useState(false);

  useEffect(() => {
    loadVelocity();
  }, [studentId, subject]);

  const loadVelocity = async () => {
    setLoading(true);
    try {
      let query = supabase
        .from('learning_velocity')
        .select('*')
        .eq('student_id', studentId)
        .order('week_start_date', { ascending: false })
        .limit(1);

      if (subject) {
        query = query.eq('subject', subject);
      }

      const { data, error } = await query.maybeSingle();

      if (error) throw error;
      setVelocity(data);
    } catch (error) {
      console.error('Error loading velocity:', error);
    } finally {
      setLoading(false);
    }
  };

  const calculateVelocity = async () => {
    if (!subject) {
      toast.error('Please select a subject');
      return;
    }

    setCalculating(true);
    try {
      const { data, error } = await supabase.functions.invoke('calculate-learning-velocity', {
        body: { studentId, subject }
      });

      if (error) throw error;

      toast.success('Learning velocity calculated');
      setVelocity(data.velocity);
    } catch (error: any) {
      toast.error(error.message || 'Failed to calculate velocity');
      console.error(error);
    } finally {
      setCalculating(false);
    }
  };

  if (loading) {
    return (
      <Card>
        <CardContent className="py-6 space-y-3">
          <Skeleton className="h-5 w-36" />
          <Skeleton className="h-8 w-20" />
          <Skeleton className="h-4 w-full" />
        </CardContent>
      </Card>
    );
  }

  if (!velocity) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Zap className="w-5 h-5 text-primary" />
            Learning Velocity
          </CardTitle>
          <CardDescription>
            Track your learning speed and consistency
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-muted-foreground">
            No velocity data yet. Complete some activities this week to see your learning metrics.
          </p>
          {subject && (
            <Button onClick={calculateVelocity} disabled={calculating} className="w-full">
              {calculating ? (
                <>
                  <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                  Calculating...
                </>
              ) : (
                'Calculate Velocity'
              )}
            </Button>
          )}
        </CardContent>
      </Card>
    );
  }

  const velocityRating = velocity.velocity_score >= 80 ? 'Excellent' : 
                         velocity.velocity_score >= 60 ? 'Good' : 
                         velocity.velocity_score >= 40 ? 'Moderate' : 'Needs Improvement';
  
  const velocityColor = velocity.velocity_score >= 80 ? 'text-green-600' : 
                        velocity.velocity_score >= 60 ? 'text-blue-600' : 
                        velocity.velocity_score >= 40 ? 'text-yellow-600' : 'text-orange-600';

  const accuracyRate = velocity.questions_attempted > 0 
    ? (velocity.questions_correct / velocity.questions_attempted) * 100 
    : 0;

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Zap className="w-5 h-5 text-primary" />
              Learning Velocity
            </CardTitle>
            <CardDescription>
              {velocity.subject} - Week of {new Date(velocity.week_start_date).toLocaleDateString()}
            </CardDescription>
          </div>
          {subject && (
            <Button 
              variant="outline" 
              size="sm" 
              onClick={calculateVelocity}
              disabled={calculating}
            >
              <RefreshCw className={`w-4 h-4 mr-2 ${calculating ? 'animate-spin' : ''}`} />
              Refresh
            </Button>
          )}
        </div>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Overall Velocity Score */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium">Overall Velocity</span>
            <div className="flex items-center gap-2">
              <Badge variant="outline" className={velocityColor}>
                {velocityRating}
              </Badge>
              <span className={`text-2xl font-bold ${velocityColor}`}>
                {velocity.velocity_score.toFixed(0)}
              </span>
            </div>
          </div>
          <Progress value={velocity.velocity_score} className="h-2" />
        </div>

        {/* Improvement Trend */}
        {velocity.improvement_rate !== null && (
          <div className="flex items-center justify-between p-3 bg-muted/30 rounded-lg">
            <span className="text-sm font-medium">Improvement Rate</span>
            <div className="flex items-center gap-2">
              {velocity.improvement_rate > 0 ? (
                <>
                  <TrendingUp className="w-4 h-4 text-green-600" />
                  <span className="text-green-600 font-semibold">
                    +{velocity.improvement_rate.toFixed(1)}%
                  </span>
                </>
              ) : velocity.improvement_rate < 0 ? (
                <>
                  <TrendingDown className="w-4 h-4 text-red-600" />
                  <span className="text-red-600 font-semibold">
                    {velocity.improvement_rate.toFixed(1)}%
                  </span>
                </>
              ) : (
                <>
                  <Minus className="w-4 h-4 text-gray-600" />
                  <span className="text-gray-600">Stable</span>
                </>
              )}
            </div>
          </div>
        )}

        {/* Key Metrics Grid */}
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-muted-foreground text-sm">
              <Target className="w-4 h-4" />
              Topics Completed
            </div>
            <div className="text-2xl font-bold">{velocity.topics_completed}</div>
          </div>

          <div className="space-y-1">
            <div className="flex items-center gap-2 text-muted-foreground text-sm">
              <CheckCircle2 className="w-4 h-4" />
              Accuracy
            </div>
            <div className="text-2xl font-bold">{accuracyRate.toFixed(0)}%</div>
          </div>

          <div className="space-y-1">
            <div className="flex items-center gap-2 text-muted-foreground text-sm">
              <Clock className="w-4 h-4" />
              Time Invested
            </div>
            <div className="text-2xl font-bold">
              {Math.floor(velocity.time_spent_minutes / 60)}h {velocity.time_spent_minutes % 60}m
            </div>
          </div>

          <div className="space-y-1">
            <div className="flex items-center gap-2 text-muted-foreground text-sm">
              <Activity className="w-4 h-4" />
              Consistency
            </div>
            <div className="text-2xl font-bold">{velocity.consistency_score.toFixed(0)}%</div>
          </div>
        </div>

        {/* Mastery Score */}
        {velocity.avg_mastery_score !== null && (
          <div className="pt-4 border-t">
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">Avg. Mastery Score</span>
              <span className="text-lg font-semibold">
                {velocity.avg_mastery_score.toFixed(1)}%
              </span>
            </div>
          </div>
        )}

        {/* Insights */}
        <div className="p-3 bg-blue-50 dark:bg-blue-950/20 rounded-lg text-sm">
          <p className="font-medium mb-1">💡 Insights</p>
          <ul className="space-y-1 text-muted-foreground">
            {velocity.consistency_score < 60 && (
              <li>• Try to study more regularly throughout the week</li>
            )}
            {accuracyRate < 70 && (
              <li>• Focus on understanding concepts before moving to new topics</li>
            )}
            {velocity.velocity_score >= 80 && (
              <li>• Excellent progress! Keep up the momentum!</li>
            )}
          </ul>
        </div>
      </CardContent>
    </Card>
  );
}
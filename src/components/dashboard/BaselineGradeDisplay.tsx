import { useEffect, useState } from 'react';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { TrendingUp, TrendingDown, Target, AlertCircle, Clock } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

interface BaselineGrade {
  subject: string;
  percentage: number;
  uploadDate: string;
}

interface GradePrediction {
  subject: string;
  predicted_grade: number;
  predicted_improvement: number;
  confidence_score: number | null;
  prediction_date: string;
  based_on_metrics?: {
    dataQualityScore?: number;
    confidenceInterval?: {
      lower: number;
      upper: number;
    };
  };
}

interface BaselineGradeDisplayProps {
  studentId: string;
  onUpdateClick?: () => void;
}

export function BaselineGradeDisplay({ studentId, onUpdateClick }: BaselineGradeDisplayProps) {
  const [baselines, setBaselines] = useState<BaselineGrade[]>([]);
  const [predictions, setPredictions] = useState<GradePrediction[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, [studentId]);

  const loadData = async () => {
    try {
      // Load baseline grades - get EARLIEST for each subject
      const { data: gradeData } = await supabase
        .from('student_grades')
        .select('subject, percentage, upload_date')
        .eq('student_id', studentId)
        .eq('grade_type', 'baseline')
        .order('subject', { ascending: true })
        .order('upload_date', { ascending: true });

      if (gradeData) {
        // Get unique subjects (earliest baseline for each)
        const uniqueSubjects = new Map();
        gradeData.forEach(g => {
          if (!uniqueSubjects.has(g.subject)) {
            uniqueSubjects.set(g.subject, {
              subject: g.subject,
              percentage: g.percentage,
              uploadDate: g.upload_date
            });
          }
        });
        setBaselines(Array.from(uniqueSubjects.values()));
      }

      // Load latest predictions with confidence intervals
      const { data: predictionData, error: predictionError } = await supabase
        .from('grade_predictions')
        .select('subject, predicted_grade, predicted_improvement, confidence_score, based_on_metrics, prediction_date')
        .eq('student_id', studentId)
        .order('prediction_date', { ascending: false });

      // PHASE 3: Handle failed predictions
      if (predictionError) {
        console.error('Failed to load predictions:', predictionError);
        toast.error('Unable to load grade predictions. Please try refreshing the page.');
        // Continue with baselines only
      }

      if (predictionData) {
        // Get latest prediction for each subject
        const uniquePredictions = new Map();
        predictionData.forEach(p => {
          if (!uniquePredictions.has(p.subject)) {
            uniquePredictions.set(p.subject, p);
          }
        });
        setPredictions(Array.from(uniquePredictions.values()));
      }

    } catch (error) {
      console.error('Error loading baseline data:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <Card className="p-6">
        <div className="space-y-3">
          <Skeleton className="h-5 w-40" />
          <Skeleton className="h-8 w-24" />
          <Skeleton className="h-4 w-full" />
        </div>
      </Card>
    );
  }

  if (baselines.length === 0) {
    return (
      <Card className="p-6">
        <div className="text-center space-y-4">
          <AlertCircle className="w-12 h-12 mx-auto text-muted-foreground" />
          <div>
            <h3 className="font-semibold mb-2">No Baseline Grades Yet</h3>
            <p className="text-sm text-muted-foreground mb-4">
              Upload your current grades to start tracking your improvement!
            </p>
            <Button onClick={onUpdateClick}>
              Add Baseline Grade
            </Button>
          </div>
        </div>
      </Card>
    );
  }

  return (
    <Card className="p-6">
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-lg font-semibold">Your Starting Point</h3>
            <p className="text-sm text-muted-foreground">
              Track your improvement from these baseline grades
            </p>
          </div>
          <Button variant="outline" size="sm" onClick={onUpdateClick}>
            Update Grades
          </Button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {baselines.map((baseline) => {
            const prediction = predictions.find(p => p.subject === baseline.subject);
            const improvement = prediction?.predicted_improvement || 0;
            
            // PHASE 3: Check prediction age (stale after 7 days)
            const isPredictionStale = prediction ? 
              (new Date().getTime() - new Date(prediction.prediction_date).getTime()) > (7 * 24 * 60 * 60 * 1000) : 
              false;
            
            return (
              <Card key={baseline.subject} className="p-4">
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h4 className="font-medium">{baseline.subject}</h4>
                    {baseline.percentage < 50 && (
                      <Badge variant="destructive">Weak Area</Badge>
                    )}
                    {baseline.percentage >= 50 && baseline.percentage < 70 && (
                      <Badge variant="secondary">Average</Badge>
                    )}
                    {baseline.percentage >= 70 && (
                      <Badge variant="default">Good</Badge>
                    )}
                  </div>

                  <div className="flex items-baseline gap-2">
                    <span className="text-3xl font-bold">{baseline.percentage}%</span>
                    <span className="text-sm text-muted-foreground">baseline</span>
                  </div>

                  {prediction && (
                    <div className="pt-3 border-t space-y-2">
                      {/* PHASE 3: Stale prediction warning */}
                      {isPredictionStale && (
                        <div className="flex items-center gap-1 text-xs text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/30 rounded px-2 py-1">
                          <Clock className="w-3 h-3" />
                          <span>Prediction outdated - keep practicing!</span>
                        </div>
                      )}
                      
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-muted-foreground">Predicted:</span>
                        <span className="font-semibold">{prediction.predicted_grade.toFixed(1)}%</span>
                      </div>
                      
                      {prediction.based_on_metrics?.confidenceInterval && (
                        <div className="text-[10px] text-muted-foreground bg-muted/30 rounded px-2 py-1">
                          95% CI: {prediction.based_on_metrics.confidenceInterval.lower.toFixed(1)}% - {prediction.based_on_metrics.confidenceInterval.upper.toFixed(1)}%
                        </div>
                      )}
                      
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-muted-foreground">Improvement:</span>
                        <span className={`flex items-center gap-1 font-semibold ${improvement > 0 ? 'text-green-600' : improvement < 0 ? 'text-red-600' : ''}`}>
                          {improvement > 0 ? (
                            <TrendingUp className="w-3 h-3" />
                          ) : improvement < 0 ? (
                            <TrendingDown className="w-3 h-3" />
                          ) : (
                            <Target className="w-3 h-3" />
                          )}
                          {improvement > 0 ? '+' : ''}{improvement.toFixed(1)}%
                        </span>
                      </div>
                      
                      {prediction.based_on_metrics?.dataQualityScore && (
                        <div className="text-[10px] text-muted-foreground">
                          Data quality: {prediction.based_on_metrics.dataQualityScore.toFixed(0)}%
                        </div>
                      )}
                    </div>
                  )}

                  <div className="text-xs text-muted-foreground">
                    Updated: {new Date(baseline.uploadDate).toLocaleDateString()}
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      </div>
    </Card>
  );
}

import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { supabase } from "@/integrations/supabase/client";
import { TrendingUp, TrendingDown, Minus, BarChart3 } from "lucide-react";

interface ParentGradePredictionsProps {
  studentId: string;
  studentName: string;
}

interface Prediction {
  id: string;
  subject: string;
  predicted_grade: number;
  baseline_grade: number | null;
  predicted_improvement: number | null;
  confidence_score: number | null;
  based_on_metrics: Record<string, any> | null;
  prediction_date: string | null;
}

export function ParentGradePredictions({ studentId, studentName }: ParentGradePredictionsProps) {
  const [loading, setLoading] = useState(true);
  const [predictions, setPredictions] = useState<Prediction[]>([]);

  useEffect(() => {
    loadPredictions();
  }, [studentId]);

  const loadPredictions = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from("grade_predictions")
        .select("id, subject, predicted_grade, baseline_grade, predicted_improvement, confidence_score, based_on_metrics, prediction_date")
        .eq("student_id", studentId)
        .order("prediction_date", { ascending: false });

      if (error) throw error;

      // Get latest prediction per subject
      const subjectMap = new Map<string, Prediction>();
      (data || []).forEach((p) => {
        if (!subjectMap.has(p.subject)) {
          subjectMap.set(p.subject, {
            ...p,
            based_on_metrics: p.based_on_metrics as Record<string, any> | null,
          });
        }
      });

      setPredictions(Array.from(subjectMap.values()));
    } catch (err) {
      console.error("Error loading predictions:", err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {[1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-36" />)}
      </div>
    );
  }

  if (predictions.length === 0) {
    return (
      <Card>
        <CardContent className="py-12 text-center">
          <BarChart3 className="h-12 w-12 mx-auto mb-4 text-muted-foreground/30" />
          <p className="font-medium mb-1">No Grade Predictions Yet</p>
          <p className="text-sm text-muted-foreground">
            Grade predictions will appear after {studentName} has uploaded baseline grades and used the platform consistently.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {predictions.map((p) => {
          const improvement = p.predicted_improvement || (p.baseline_grade != null ? p.predicted_grade - p.baseline_grade : 0);
          const isImproving = improvement > 0;
          const isDeclining = improvement < 0;

          return (
            <Card key={p.id} className={isImproving ? "border-green-200" : isDeclining ? "border-red-200" : ""}>
              <CardHeader className="pb-2">
                <CardTitle className="text-base flex items-center justify-between">
                  <span>{p.subject}</span>
                  {isImproving ? (
                    <Badge className="bg-green-100 text-green-700">
                      <TrendingUp className="h-3 w-3 mr-1" />+{improvement.toFixed(1)}%
                    </Badge>
                  ) : isDeclining ? (
                    <Badge className="bg-red-100 text-red-700">
                      <TrendingDown className="h-3 w-3 mr-1" />{improvement.toFixed(1)}%
                    </Badge>
                  ) : (
                    <Badge variant="secondary">
                      <Minus className="h-3 w-3 mr-1" />Stable
                    </Badge>
                  )}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {p.baseline_grade != null && (
                  <div className="space-y-1">
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Baseline</span>
                      <span className="font-medium">{p.baseline_grade}%</span>
                    </div>
                    <Progress value={p.baseline_grade} className="h-2" />
                  </div>
                )}
                <div className="space-y-1">
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Predicted</span>
                    <span className={`font-bold ${isImproving ? "text-green-600" : isDeclining ? "text-red-600" : ""}`}>
                      {p.predicted_grade}%
                    </span>
                  </div>
                  <Progress value={p.predicted_grade} className="h-2" />
                </div>
                {p.confidence_score != null && (
                  <p className="text-xs text-muted-foreground">
                    Confidence: {Math.round(p.confidence_score * 100)}%
                    {p.based_on_metrics && (p.based_on_metrics as any).total_questions && (
                      <> · Based on {(p.based_on_metrics as any).total_questions} questions</>
                    )}
                  </p>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}

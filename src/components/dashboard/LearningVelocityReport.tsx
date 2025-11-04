import { useEffect, useState } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
  TrendingUp, 
  Target, 
  Clock, 
  Award, 
  BarChart3,
  Download,
  RefreshCw
} from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

interface VelocityReport {
  report_month: string;
  topics_mastered: number;
  weak_areas_cleared: number;
  avg_mastery_time_minutes: number;
  questions_asked: number;
  predicted_improvement: number;
  actual_improvement: number | null;
  subjects_data: Array<{
    subject: string;
    questions: number;
    time: number;
    topics: string[];
  }>;
  engagement_metrics: {
    daysActive: number;
    avgDailyTime: number;
    avgDailyQuestions: number;
    consistency: number;
  };
}

interface LearningVelocityReportProps {
  studentId: string;
}

export function LearningVelocityReport({ studentId }: LearningVelocityReportProps) {
  const [report, setReport] = useState<VelocityReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);

  useEffect(() => {
    loadReport();
  }, [studentId]);

  const loadReport = async () => {
    try {
      // Get current month report
      const currentMonth = new Date().toISOString().split('T')[0].substring(0, 7) + '-01';
      
      const { data, error } = await supabase
        .from('learning_velocity_reports')
        .select('*')
        .eq('student_id', studentId)
        .eq('report_month', currentMonth)
        .maybeSingle();

      if (error) throw error;
      
      if (data) {
        setReport({
          ...data,
          subjects_data: (data.subjects_data as any) || [],
          engagement_metrics: (data.engagement_metrics as any) || {}
        });
      }
    } catch (error) {
      console.error('Error loading report:', error);
    } finally {
      setLoading(false);
    }
  };

  const generateReport = async () => {
    setGenerating(true);
    try {
      const { error } = await supabase.functions.invoke('generate-monthly-report', {
        body: { studentId }
      });

      if (error) throw error;
      
      toast.success('Report generated successfully!');
      await loadReport();
    } catch (error) {
      console.error('Error generating report:', error);
      toast.error('Failed to generate report');
    } finally {
      setGenerating(false);
    }
  };

  if (loading) {
    return (
      <Card className="p-6">
        <div className="text-center text-muted-foreground">Loading report...</div>
      </Card>
    );
  }

  if (!report) {
    return (
      <Card className="p-6">
        <div className="text-center space-y-4">
          <BarChart3 className="w-12 h-12 mx-auto text-muted-foreground" />
          <div>
            <h3 className="font-semibold mb-2">No Report Available</h3>
            <p className="text-sm text-muted-foreground mb-4">
              Generate your first monthly learning velocity report
            </p>
            <Button onClick={generateReport} disabled={generating}>
              {generating ? (
                <>
                  <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                  Generating...
                </>
              ) : (
                'Generate Report'
              )}
            </Button>
          </div>
        </div>
      </Card>
    );
  }

  const monthName = new Date(report.report_month).toLocaleDateString('en-US', { 
    month: 'long', 
    year: 'numeric' 
  });

  return (
    <div className="space-y-6">
      <Card className="p-6">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h3 className="text-lg font-semibold">Learning Velocity Report</h3>
            <p className="text-sm text-muted-foreground">{monthName}</p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={generateReport} disabled={generating}>
              <RefreshCw className="w-4 h-4 mr-2" />
              Refresh
            </Button>
            <Button variant="outline" size="sm">
              <Download className="w-4 h-4 mr-2" />
              Export
            </Button>
          </div>
        </div>

        {/* Key Metrics */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-muted-foreground">
              <Award className="w-4 h-4" />
              <span className="text-sm">Topics Mastered</span>
            </div>
            <div className="text-2xl font-bold">{report.topics_mastered}</div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center gap-2 text-muted-foreground">
              <Target className="w-4 h-4" />
              <span className="text-sm">Weak Areas Cleared</span>
            </div>
            <div className="text-2xl font-bold">{report.weak_areas_cleared}</div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center gap-2 text-muted-foreground">
              <Clock className="w-4 h-4" />
              <span className="text-sm">Avg. Mastery Time</span>
            </div>
            <div className="text-2xl font-bold">
              {Math.round(report.avg_mastery_time_minutes || 0)}m
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center gap-2 text-muted-foreground">
              <TrendingUp className="w-4 h-4" />
              <span className="text-sm">Questions Asked</span>
            </div>
            <div className="text-2xl font-bold">{report.questions_asked}</div>
          </div>
        </div>

        {/* Improvement Prediction */}
        {report.predicted_improvement > 0 && (
          <Card className="p-4 bg-primary/5 border-primary/20">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-sm font-medium text-muted-foreground">
                  Predicted Grade Improvement
                </div>
                <div className="text-3xl font-bold text-primary">
                  +{report.predicted_improvement.toFixed(1)}%
                </div>
                {report.actual_improvement !== null && (
                  <div className="text-sm text-muted-foreground mt-1">
                    Actual: +{report.actual_improvement.toFixed(1)}%
                    {Math.abs(report.actual_improvement - report.predicted_improvement) < 2 && (
                      <Badge variant="default" className="ml-2">Highly Accurate</Badge>
                    )}
                  </div>
                )}
              </div>
              <TrendingUp className="w-12 h-12 text-primary opacity-20" />
            </div>
          </Card>
        )}
      </Card>

      {/* Engagement Metrics */}
      <Card className="p-6">
        <h4 className="font-semibold mb-4">Engagement Metrics</h4>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div>
            <div className="text-sm text-muted-foreground">Days Active</div>
            <div className="text-xl font-bold">
              {report.engagement_metrics.daysActive}/30
            </div>
          </div>
          <div>
            <div className="text-sm text-muted-foreground">Avg. Daily Time</div>
            <div className="text-xl font-bold">
              {Math.round(report.engagement_metrics.avgDailyTime)}m
            </div>
          </div>
          <div>
            <div className="text-sm text-muted-foreground">Avg. Daily Questions</div>
            <div className="text-xl font-bold">
              {Math.round(report.engagement_metrics.avgDailyQuestions)}
            </div>
          </div>
          <div>
            <div className="text-sm text-muted-foreground">Consistency</div>
            <div className="text-xl font-bold">
              {Math.round(report.engagement_metrics.consistency)}%
            </div>
          </div>
        </div>
      </Card>

      {/* Subject Breakdown */}
      <Card className="p-6">
        <h4 className="font-semibold mb-4">Subject-wise Progress</h4>
        <div className="space-y-4">
          {report.subjects_data.map((subject, index) => (
            <div key={index} className="border rounded-lg p-4">
              <div className="flex items-center justify-between mb-2">
                <h5 className="font-medium">{subject.subject}</h5>
                <Badge>{subject.topics.length} topics mastered</Badge>
              </div>
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <span className="text-muted-foreground">Questions: </span>
                  <span className="font-semibold">{subject.questions}</span>
                </div>
                <div>
                  <span className="text-muted-foreground">Time: </span>
                  <span className="font-semibold">{Math.round(subject.time)}m</span>
                </div>
              </div>
              {subject.topics.length > 0 && (
                <div className="mt-2 text-sm text-muted-foreground">
                  Topics: {subject.topics.slice(0, 3).join(', ')}
                  {subject.topics.length > 3 && ` +${subject.topics.length - 3} more`}
                </div>
              )}
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}

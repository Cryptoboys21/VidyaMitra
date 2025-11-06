import { useEffect, useState } from 'react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { AlertTriangle, CheckCircle, XCircle, Info } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

interface GradeAnomaly {
  id: string;
  subject: string;
  previous_grade: number;
  new_grade: number;
  grade_change: number;
  z_score: number;
  anomaly_type: string;
  severity: string;
  status: string;
  flagged_at: string;
}

interface AnomalyAlertProps {
  studentId: string;
}

export function AnomalyAlert({ studentId }: AnomalyAlertProps) {
  const [anomalies, setAnomalies] = useState<GradeAnomaly[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadAnomalies();
  }, [studentId]);

  const loadAnomalies = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('grade_anomalies')
        .select('*')
        .eq('student_id', studentId)
        .eq('status', 'pending')
        .order('flagged_at', { ascending: false })
        .limit(5);

      if (error) throw error;
      setAnomalies(data || []);
    } catch (error) {
      console.error('Error loading anomalies:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleConfirm = async (anomalyId: string) => {
    try {
      const { error } = await supabase
        .from('grade_anomalies')
        .update({ 
          status: 'confirmed',
          resolved_at: new Date().toISOString()
        })
        .eq('id', anomalyId);

      if (error) throw error;
      
      toast.success('Grade confirmed');
      loadAnomalies();
    } catch (error) {
      toast.error('Failed to confirm grade');
      console.error(error);
    }
  };

  const handleDismiss = async (anomalyId: string) => {
    try {
      const { error } = await supabase
        .from('grade_anomalies')
        .update({ 
          status: 'dismissed',
          resolved_at: new Date().toISOString()
        })
        .eq('id', anomalyId);

      if (error) throw error;
      
      toast.success('Anomaly dismissed');
      loadAnomalies();
    } catch (error) {
      toast.error('Failed to dismiss anomaly');
      console.error(error);
    }
  };

  if (loading || anomalies.length === 0) {
    return null;
  }

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'critical': return 'destructive';
      case 'high': return 'destructive';
      case 'medium': return 'default';
      default: return 'secondary';
    }
  };

  const getIcon = (type: string) => {
    if (type === 'suspicious_increase') {
      return <AlertTriangle className="w-5 h-5" />;
    }
    return <Info className="w-5 h-5" />;
  };

  return (
    <div className="space-y-4">
      {anomalies.map((anomaly) => (
        <Card key={anomaly.id} className="p-4">
          <Alert variant={anomaly.severity === 'critical' ? 'destructive' : 'default'}>
            <div className="flex items-start gap-3">
              {getIcon(anomaly.anomaly_type)}
              <div className="flex-1 space-y-2">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <AlertTitle className="mb-0">
                    Unusual Grade Change Detected
                  </AlertTitle>
                  <Badge variant={getSeverityColor(anomaly.severity)}>
                    {anomaly.severity}
                  </Badge>
                </div>
                
                <AlertDescription className="space-y-2">
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <span className="font-medium">Subject:</span> {anomaly.subject}
                    </div>
                    <div>
                      <span className="font-medium">Change:</span>{' '}
                      <span className={anomaly.grade_change > 0 ? 'text-green-600' : 'text-red-600'}>
                        {anomaly.previous_grade}% → {anomaly.new_grade}% 
                        ({anomaly.grade_change > 0 ? '+' : ''}{anomaly.grade_change.toFixed(1)}%)
                      </span>
                    </div>
                  </div>
                  
                  <div className="text-sm text-muted-foreground">
                    <span className="font-medium">Statistical Analysis:</span> This grade is{' '}
                    {Math.abs(anomaly.z_score).toFixed(1)} standard deviations from your average.
                    {anomaly.severity === 'critical' && (
                      <span className="block mt-1 text-destructive font-medium">
                        ⚠️ This change requires verification before being added to your record.
                      </span>
                    )}
                  </div>

                  <div className="flex gap-2 mt-3">
                    <Button 
                      size="sm" 
                      onClick={() => handleConfirm(anomaly.id)}
                      className="flex items-center gap-1"
                    >
                      <CheckCircle className="w-4 h-4" />
                      Confirm Grade
                    </Button>
                    <Button 
                      size="sm" 
                      variant="outline" 
                      onClick={() => handleDismiss(anomaly.id)}
                      className="flex items-center gap-1"
                    >
                      <XCircle className="w-4 h-4" />
                      Report Error
                    </Button>
                  </div>
                </AlertDescription>
              </div>
            </div>
          </Alert>
        </Card>
      ))}
    </div>
  );
}
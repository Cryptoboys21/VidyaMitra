import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, ReferenceLine } from 'recharts';
import { Activity, TrendingUp, AlertTriangle, RefreshCw } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

interface CalibrationData {
  subject: string;
  confidence_range: string;
  reported_confidence: number;
  actual_accuracy: number;
  sample_size: number;
  calibration_gap: number;
}

interface CalibrationChartPoint {
  confidence: number;
  actual: number;
  reported: number;
  gap: number;
}

export const ConfidenceCalibrationDashboard = () => {
  const [calibrations, setCalibrations] = useState<CalibrationData[]>([]);
  const [loading, setLoading] = useState(false);
  const [calibrating, setCalibrating] = useState(false);
  const [selectedSubject, setSelectedSubject] = useState<string>('all');
  const { toast } = useToast();

  useEffect(() => {
    fetchCalibrations();
  }, []);

  const fetchCalibrations = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('ai_confidence_calibration')
        .select('*')
        .order('subject', { ascending: true });

      if (error) throw error;

      // Transform data for display
      const transformed = (data || []).map((item) => {
        const rangeStr = String(item.reported_confidence_range);
        const rangeMatch = rangeStr.match(/\[([\d.]+),\s*([\d.]+)\)/);
        const min = rangeMatch ? parseFloat(rangeMatch[1]) : 0;
        const max = rangeMatch ? parseFloat(rangeMatch[2]) : 1;
        const midpoint = (min + max) / 2;

        return {
          subject: item.subject,
          confidence_range: rangeStr,
          reported_confidence: midpoint * 100,
          actual_accuracy: item.actual_accuracy,
          sample_size: item.sample_size,
          calibration_gap: (midpoint * 100) - item.actual_accuracy,
        };
      });

      setCalibrations(transformed);
    } catch (error) {
      console.error('Error fetching calibrations:', error);
      toast({
        title: 'Error',
        description: 'Failed to load calibration data',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const runCalibration = async () => {
    setCalibrating(true);
    try {
      const { data, error } = await supabase.functions.invoke('calibrate-ai-confidence');

      if (error) throw error;

      toast({
        title: 'Calibration Complete',
        description: `Successfully calibrated ${data.calibrations?.length || 0} confidence ranges`,
      });

      await fetchCalibrations();
    } catch (error) {
      console.error('Error running calibration:', error);
      toast({
        title: 'Calibration Failed',
        description: error instanceof Error ? error.message : 'Unknown error',
        variant: 'destructive',
      });
    } finally {
      setCalibrating(false);
    }
  };

  const subjects = ['all', ...Array.from(new Set(calibrations.map(c => c.subject)))];
  const filteredCalibrations = selectedSubject === 'all' 
    ? calibrations 
    : calibrations.filter(c => c.subject === selectedSubject);

  // Prepare chart data
  const chartData: CalibrationChartPoint[] = filteredCalibrations
    .sort((a, b) => a.reported_confidence - b.reported_confidence)
    .map(cal => ({
      confidence: cal.reported_confidence,
      actual: cal.actual_accuracy,
      reported: cal.reported_confidence,
      gap: Math.abs(cal.calibration_gap),
    }));

  const avgCalibrationGap = filteredCalibrations.length > 0
    ? filteredCalibrations.reduce((sum, cal) => sum + Math.abs(cal.calibration_gap), 0) / filteredCalibrations.length
    : 0;

  const isWellCalibrated = avgCalibrationGap < 10;

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <div className="flex justify-between items-start">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Activity className="h-6 w-6" />
                AI Confidence Calibration
              </CardTitle>
              <CardDescription>
                Analyze and calibrate AI confidence scores against actual accuracy
              </CardDescription>
            </div>
            <Button 
              onClick={runCalibration} 
              disabled={calibrating}
              className="gap-2"
            >
              <RefreshCw className={`h-4 w-4 ${calibrating ? 'animate-spin' : ''}`} />
              Run Calibration
            </Button>
          </div>
        </CardHeader>
      </Card>

      {/* Overall Calibration Status */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="text-center">
              <p className="text-sm text-muted-foreground">Calibration Status</p>
              <p className="text-3xl font-bold mt-2">
                {isWellCalibrated ? (
                  <Badge variant="default" className="bg-green-600 text-lg px-4 py-2">
                    Well Calibrated
                  </Badge>
                ) : (
                  <Badge variant="secondary" className="text-lg px-4 py-2">
                    Needs Adjustment
                  </Badge>
                )}
              </p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="text-center">
              <p className="text-sm text-muted-foreground">Avg Calibration Gap</p>
              <p className={`text-3xl font-bold mt-2 ${avgCalibrationGap < 10 ? 'text-green-600' : 'text-orange-600'}`}>
                ±{avgCalibrationGap.toFixed(1)}%
              </p>
              <p className="text-xs text-muted-foreground mt-2">
                Target: &lt;10%
              </p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="text-center">
              <p className="text-sm text-muted-foreground">Calibration Points</p>
              <p className="text-3xl font-bold mt-2">{filteredCalibrations.length}</p>
              <p className="text-xs text-muted-foreground mt-2">
                Total samples: {filteredCalibrations.reduce((sum, c) => sum + c.sample_size, 0)}
              </p>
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

      {loading ? (
        <div className="text-center py-8 text-muted-foreground">
          Loading calibration data...
        </div>
      ) : filteredCalibrations.length === 0 ? (
        <Alert>
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription>
            No calibration data available yet. Run calibration to analyze AI confidence accuracy.
          </AlertDescription>
        </Alert>
      ) : (
        <>
          {/* Calibration Curve Chart */}
          <Card>
            <CardHeader>
              <CardTitle>Calibration Curve</CardTitle>
              <CardDescription>
                How AI reported confidence compares to actual accuracy
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <LineChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis 
                    dataKey="confidence" 
                    label={{ value: 'Reported Confidence (%)', position: 'insideBottom', offset: -5 }}
                  />
                  <YAxis 
                    label={{ value: 'Accuracy (%)', angle: -90, position: 'insideLeft' }}
                  />
                  <Tooltip />
                  <Legend />
                  <ReferenceLine 
                    stroke="hsl(var(--muted-foreground))" 
                    strokeDasharray="5 5" 
                    segment={[{ x: 0, y: 0 }, { x: 100, y: 100 }]}
                    label="Perfect Calibration"
                  />
                  <Line 
                    type="monotone" 
                    dataKey="actual" 
                    stroke="hsl(var(--primary))" 
                    strokeWidth={3}
                    name="Actual Accuracy"
                    dot={{ r: 6 }}
                  />
                  <Line 
                    type="monotone" 
                    dataKey="reported" 
                    stroke="hsl(var(--muted-foreground))" 
                    strokeWidth={2}
                    strokeDasharray="5 5"
                    name="Reported Confidence"
                    dot={false}
                  />
                </LineChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          {/* Detailed Calibration Table */}
          <Card>
            <CardHeader>
              <CardTitle>Calibration Details</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {filteredCalibrations.map((cal, idx) => (
                  <div key={idx} className="border rounded-lg p-4">
                    <div className="flex justify-between items-start mb-3">
                      <div>
                        <p className="font-semibold">{cal.subject}</p>
                        <p className="text-sm text-muted-foreground">
                          Confidence Range: {cal.confidence_range}
                        </p>
                      </div>
                      <Badge variant={Math.abs(cal.calibration_gap) < 10 ? 'default' : 'secondary'}>
                        Gap: {cal.calibration_gap > 0 ? '+' : ''}{cal.calibration_gap.toFixed(1)}%
                      </Badge>
                    </div>

                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm mb-3">
                      <div>
                        <p className="text-muted-foreground">Reported</p>
                        <p className="font-semibold">{cal.reported_confidence.toFixed(1)}%</p>
                      </div>
                      <div>
                        <p className="text-muted-foreground">Actual</p>
                        <p className="font-semibold">{cal.actual_accuracy.toFixed(1)}%</p>
                      </div>
                      <div>
                        <p className="text-muted-foreground">Sample Size</p>
                        <p className="font-semibold">{cal.sample_size}</p>
                      </div>
                      <div>
                        <p className="text-muted-foreground">Calibration</p>
                        <p className="font-semibold">
                          {Math.abs(cal.calibration_gap) < 5 ? 'Excellent' : 
                           Math.abs(cal.calibration_gap) < 10 ? 'Good' : 'Needs Work'}
                        </p>
                      </div>
                    </div>

                    <div>
                      <div className="flex justify-between text-xs mb-1">
                        <span>Calibration Quality</span>
                        <span>{(100 - Math.abs(cal.calibration_gap)).toFixed(0)}%</span>
                      </div>
                      <Progress value={100 - Math.abs(cal.calibration_gap)} className="h-2" />
                    </div>

                    {Math.abs(cal.calibration_gap) > 10 && (
                      <Alert className="mt-3">
                        <AlertTriangle className="h-4 w-4" />
                        <AlertDescription>
                          {cal.calibration_gap > 0 
                            ? 'AI is overconfident - reports higher confidence than actual accuracy'
                            : 'AI is underconfident - actual accuracy exceeds reported confidence'}
                        </AlertDescription>
                      </Alert>
                    )}
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
};

import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  Activity, TrendingUp, TrendingDown, AlertTriangle, 
  CheckCircle, Clock, RefreshCw, Zap, Target 
} from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';

interface CalibrationData {
  id: string;
  subject: string;
  reported_confidence_range: any;
  actual_accuracy: number;
  sample_size: number;
  created_at: string;
}

interface ThresholdData {
  id: string;
  subject: string;
  confidence_min: number;
  confidence_max: number;
  sampling_rate: number;
  auto_accept_threshold: number;
  calibration_quality: number;
  last_adjusted: string;
}

interface MetricData {
  id: string;
  metric_type: string;
  value: number;
  sample_size: number;
  calculated_at: string;
  subject: string;
}

export const CalibrationMonitoringDashboard = () => {
  const [calibrationData, setCalibrationData] = useState<CalibrationData[]>([]);
  const [thresholds, setThresholds] = useState<ThresholdData[]>([]);
  const [metrics, setMetrics] = useState<MetricData[]>([]);
  const [loading, setLoading] = useState(false);
  const [runningCalibration, setRunningCalibration] = useState(false);
  const [automationStatus, setAutomationStatus] = useState({
    autoAssign: true,
    calibration: true,
    thresholdAdjust: true
  });
  const { toast } = useToast();

  useEffect(() => {
    fetchAllData();
  }, []);

  const fetchAllData = async () => {
    setLoading(true);
    try {
      await Promise.all([
        fetchCalibrationData(),
        fetchThresholds(),
        fetchMetrics()
      ]);
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchCalibrationData = async () => {
    const { data, error } = await supabase
      .from('ai_confidence_calibration')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(50);

    if (error) {
      console.error('Error fetching calibration:', error);
      return;
    }
    setCalibrationData(data || []);
  };

  const fetchThresholds = async () => {
    const { data, error } = await supabase
      .from('confidence_thresholds')
      .select('*')
      .order('subject');

    if (error) {
      console.error('Error fetching thresholds:', error);
      return;
    }
    setThresholds(data || []);
  };

  const fetchMetrics = async () => {
    const { data, error } = await supabase
      .from('algorithm_metrics')
      .select('*')
      .order('calculated_at', { ascending: false })
      .limit(100);

    if (error) {
      console.error('Error fetching metrics:', error);
      return;
    }
    setMetrics(data || []);
  };

  const runManualCalibration = async () => {
    setRunningCalibration(true);
    try {
      const { error } = await supabase.functions.invoke('calibrate-ai-confidence', {
        body: { manual_trigger: true }
      });

      if (error) throw error;

      toast({
        title: 'Calibration Started',
        description: 'AI confidence calibration is running. This may take a few minutes.',
      });

      // Refresh data after 5 seconds
      setTimeout(fetchAllData, 5000);
    } catch (error) {
      console.error('Error running calibration:', error);
      toast({
        title: 'Error',
        description: 'Failed to run calibration',
        variant: 'destructive',
      });
    } finally {
      setRunningCalibration(false);
    }
  };

  const runManualAssignment = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke('auto-assign-reviews');

      if (error) throw error;

      toast({
        title: 'Assignment Complete',
        description: `Assigned ${data.assigned || 0} reviews to experts`,
      });

      fetchAllData();
    } catch (error) {
      console.error('Error running assignment:', error);
      toast({
        title: 'Error',
        description: 'Failed to run auto-assignment',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const runManualThresholdAdjustment = async () => {
    setLoading(true);
    try {
      const { error } = await supabase.functions.invoke('adjust-confidence-thresholds');

      if (error) throw error;

      toast({
        title: 'Thresholds Adjusted',
        description: 'Confidence thresholds have been recalculated',
      });

      fetchAllData();
    } catch (error) {
      console.error('Error adjusting thresholds:', error);
      toast({
        title: 'Error',
        description: 'Failed to adjust thresholds',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const getCalibrationQualityBadge = (quality: number) => {
    if (quality >= 95) return <Badge className="bg-green-500">Excellent</Badge>;
    if (quality >= 85) return <Badge className="bg-blue-500">Good</Badge>;
    if (quality >= 70) return <Badge className="bg-yellow-500">Fair</Badge>;
    return <Badge variant="destructive">Poor</Badge>;
  };

  const calculateCalibrationGap = (accuracy: number, confidenceRange: any) => {
    const midpoint = (confidenceRange.min + confidenceRange.max) / 2;
    return Math.abs(accuracy - midpoint * 100);
  };

  const subjectStats = thresholds.reduce((acc, t) => {
    if (!acc[t.subject]) {
      acc[t.subject] = {
        samplingRate: t.sampling_rate,
        autoAccept: t.auto_accept_threshold,
        quality: t.calibration_quality,
        lastAdjusted: t.last_adjusted
      };
    }
    return acc;
  }, {} as Record<string, any>);

  return (
    <div className="space-y-6">
      {/* Header Stats */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Subjects Calibrated</CardTitle>
            <Target className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{thresholds.length}</div>
            <p className="text-xs text-muted-foreground">
              Tracking {Object.keys(subjectStats).length} subjects
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Avg Calibration Quality</CardTitle>
            <Activity className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {Math.round(thresholds.reduce((sum, t) => sum + (t.calibration_quality || 0), 0) / thresholds.length || 0)}%
            </div>
            <p className="text-xs text-muted-foreground">
              Based on {calibrationData.reduce((sum, c) => sum + c.sample_size, 0)} samples
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Automation Status</CardTitle>
            <Zap className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <CheckCircle className="h-5 w-5 text-green-500" />
              <span className="text-sm font-medium">All Active</span>
            </div>
            <p className="text-xs text-muted-foreground">
              3 cron jobs running
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Last Calibration</CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-sm font-bold">
              {calibrationData[0] ? new Date(calibrationData[0].created_at).toLocaleString() : 'Never'}
            </div>
            <p className="text-xs text-muted-foreground">
              Next run in ~{Math.ceil((new Date().getHours() + 6) % 24)} hours
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Manual Controls */}
      <Card>
        <CardHeader>
          <CardTitle>Manual Controls</CardTitle>
          <CardDescription>Run calibration tasks manually (automated jobs run on schedule)</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-3">
            <Button 
              onClick={runManualCalibration} 
              disabled={runningCalibration || loading}
            >
              <RefreshCw className={`h-4 w-4 mr-2 ${runningCalibration ? 'animate-spin' : ''}`} />
              Run Calibration
            </Button>
            <Button 
              variant="outline" 
              onClick={runManualAssignment}
              disabled={loading}
            >
              <Target className="h-4 w-4 mr-2" />
              Auto-Assign Reviews
            </Button>
            <Button 
              variant="outline" 
              onClick={runManualThresholdAdjustment}
              disabled={loading}
            >
              <TrendingUp className="h-4 w-4 mr-2" />
              Adjust Thresholds
            </Button>
          </div>
          <div className="mt-4 p-4 bg-muted rounded-lg">
            <h4 className="text-sm font-semibold mb-2">Automated Schedule:</h4>
            <ul className="text-sm space-y-1 text-muted-foreground">
              <li>• <strong>Auto-Assignment:</strong> Every hour</li>
              <li>• <strong>Calibration:</strong> Every 6 hours</li>
              <li>• <strong>Sliding Window:</strong> Daily at 2 AM</li>
              <li>• <strong>Threshold Adjustment:</strong> Daily at 3 AM</li>
            </ul>
          </div>
        </CardContent>
      </Card>

      <Tabs defaultValue="thresholds" className="space-y-4">
        <TabsList>
          <TabsTrigger value="thresholds">Subject Thresholds</TabsTrigger>
          <TabsTrigger value="calibration">Calibration Data</TabsTrigger>
          <TabsTrigger value="metrics">Performance Metrics</TabsTrigger>
        </TabsList>

        <TabsContent value="thresholds" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Confidence Thresholds by Subject</CardTitle>
              <CardDescription>Current sampling rates and auto-accept thresholds</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {thresholds.map((threshold) => (
                  <Card key={threshold.id}>
                    <CardContent className="p-4">
                      <div className="flex items-start justify-between mb-3">
                        <div>
                          <h3 className="font-semibold text-lg">{threshold.subject}</h3>
                          <p className="text-sm text-muted-foreground">
                            Last adjusted: {new Date(threshold.last_adjusted).toLocaleString()}
                          </p>
                        </div>
                        {getCalibrationQualityBadge(threshold.calibration_quality || 0)}
                      </div>
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                        <div>
                          <span className="text-muted-foreground">Sampling Rate:</span>
                          <div className="font-bold text-lg">{Math.round(threshold.sampling_rate * 100)}%</div>
                        </div>
                        <div>
                          <span className="text-muted-foreground">Auto-Accept:</span>
                          <div className="font-bold text-lg">{Math.round(threshold.auto_accept_threshold * 100)}%</div>
                        </div>
                        <div>
                          <span className="text-muted-foreground">Confidence Range:</span>
                          <div className="font-bold text-lg">{threshold.confidence_min.toFixed(2)} - {threshold.confidence_max.toFixed(2)}</div>
                        </div>
                        <div>
                          <span className="text-muted-foreground">Quality Score:</span>
                          <div className="font-bold text-lg">{threshold.calibration_quality || 0}%</div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="calibration" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Calibration Data</CardTitle>
              <CardDescription>AI confidence vs actual accuracy by subject</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {calibrationData.slice(0, 10).map((data) => {
                  const gap = calculateCalibrationGap(data.actual_accuracy, data.reported_confidence_range);
                  const isWellCalibrated = gap < 10;
                  
                  return (
                    <div key={data.id} className="flex items-center justify-between p-3 border rounded-lg">
                      <div>
                        <h4 className="font-semibold">{data.subject}</h4>
                        <p className="text-sm text-muted-foreground">
                          Confidence: {(data.reported_confidence_range.min * 100).toFixed(0)}%-{(data.reported_confidence_range.max * 100).toFixed(0)}% | 
                          Actual: {data.actual_accuracy.toFixed(1)}%
                        </p>
                      </div>
                      <div className="flex items-center gap-3">
                        <Badge variant="outline">{data.sample_size} samples</Badge>
                        {isWellCalibrated ? (
                          <CheckCircle className="h-5 w-5 text-green-500" />
                        ) : (
                          <AlertTriangle className="h-5 w-5 text-yellow-500" />
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="metrics" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Performance Metrics</CardTitle>
              <CardDescription>Algorithm performance over time</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="h-80">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={metrics.slice(0, 20).reverse()}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis 
                      dataKey="calculated_at" 
                      tickFormatter={(value) => new Date(value).toLocaleDateString()}
                    />
                    <YAxis />
                    <Tooltip 
                      labelFormatter={(value) => new Date(value).toLocaleString()}
                    />
                    <Legend />
                    <Line 
                      type="monotone" 
                      dataKey="value" 
                      stroke="hsl(var(--primary))" 
                      name="Metric Value"
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
              <div className="mt-4 grid grid-cols-3 gap-4 text-center">
                <div>
                  <p className="text-sm text-muted-foreground">Total Metrics</p>
                  <p className="text-2xl font-bold">{metrics.length}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Avg Sample Size</p>
                  <p className="text-2xl font-bold">
                    {Math.round(metrics.reduce((sum, m) => sum + m.sample_size, 0) / metrics.length || 0)}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Last Calculated</p>
                  <p className="text-sm font-bold">
                    {metrics[0] ? new Date(metrics[0].calculated_at).toLocaleString() : 'Never'}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

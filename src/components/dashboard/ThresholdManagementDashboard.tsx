import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Slider } from '@/components/ui/slider';
import { Settings, TrendingUp, RefreshCw, History, CheckCircle, AlertTriangle } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

interface ThresholdConfig {
  id: string;
  subject: string;
  confidence_min: number;
  confidence_max: number;
  sampling_rate: number;
  auto_accept_threshold: number;
  calibration_quality: number | null;
  last_adjusted: string;
}

interface ThresholdAdjustment {
  id: string;
  subject: string;
  adjustment_type: string;
  previous_value: number;
  new_value: number;
  calibration_gap: number | null;
  reason: string;
  automated: boolean;
  created_at: string;
}

export const ThresholdManagementDashboard = () => {
  const [thresholds, setThresholds] = useState<ThresholdConfig[]>([]);
  const [history, setHistory] = useState<ThresholdAdjustment[]>([]);
  const [loading, setLoading] = useState(false);
  const [adjusting, setAdjusting] = useState(false);
  const [selectedSubject, setSelectedSubject] = useState<string | null>(null);
  const [editedThreshold, setEditedThreshold] = useState<Partial<ThresholdConfig> | null>(null);
  const { toast } = useToast();

  useEffect(() => {
    fetchThresholds();
    fetchHistory();
  }, []);

  const fetchThresholds = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('confidence_thresholds')
        .select('*')
        .order('subject', { ascending: true });

      if (error) throw error;
      setThresholds(data || []);
    } catch (error) {
      console.error('Error fetching thresholds:', error);
      toast({
        title: 'Error',
        description: 'Failed to load threshold configurations',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const fetchHistory = async () => {
    try {
      const { data, error } = await supabase
        .from('threshold_adjustments')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(50);

      if (error) throw error;
      setHistory(data || []);
    } catch (error) {
      console.error('Error fetching history:', error);
    }
  };

  const runAutoAdjustment = async () => {
    setAdjusting(true);
    try {
      const { data, error } = await supabase.functions.invoke('adjust-confidence-thresholds');

      if (error) throw error;

      toast({
        title: 'Adjustment Complete',
        description: `Automatically adjusted ${data.adjustments?.length || 0} subjects`,
      });

      await fetchThresholds();
      await fetchHistory();
    } catch (error) {
      console.error('Error running auto-adjustment:', error);
      toast({
        title: 'Adjustment Failed',
        description: error instanceof Error ? error.message : 'Unknown error',
        variant: 'destructive',
      });
    } finally {
      setAdjusting(false);
    }
  };

  const updateThreshold = async () => {
    if (!editedThreshold || !selectedSubject) return;

    try {
      const { error } = await supabase
        .from('confidence_thresholds')
        .update(editedThreshold)
        .eq('subject', selectedSubject);

      if (error) throw error;

      // Log manual adjustment
      if (editedThreshold.sampling_rate !== undefined) {
        const original = thresholds.find(t => t.subject === selectedSubject);
        if (original) {
          await supabase.from('threshold_adjustments').insert({
            subject: selectedSubject,
            adjustment_type: 'sampling_rate',
            previous_value: original.sampling_rate,
            new_value: editedThreshold.sampling_rate,
            reason: 'Manual adjustment by admin',
            automated: false,
          });
        }
      }

      toast({
        title: 'Threshold Updated',
        description: `Successfully updated ${selectedSubject} configuration`,
      });

      await fetchThresholds();
      await fetchHistory();
      setSelectedSubject(null);
      setEditedThreshold(null);
    } catch (error) {
      console.error('Error updating threshold:', error);
      toast({
        title: 'Update Failed',
        description: error instanceof Error ? error.message : 'Unknown error',
        variant: 'destructive',
      });
    }
  };

  const startEdit = (threshold: ThresholdConfig) => {
    setSelectedSubject(threshold.subject);
    setEditedThreshold(threshold);
  };

  const cancelEdit = () => {
    setSelectedSubject(null);
    setEditedThreshold(null);
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <div className="flex justify-between items-start">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Settings className="h-6 w-6" />
                Confidence Threshold Management
              </CardTitle>
              <CardDescription>
                Configure and manage AI confidence thresholds for intelligent sampling
              </CardDescription>
            </div>
            <Button 
              onClick={runAutoAdjustment} 
              disabled={adjusting}
              className="gap-2"
            >
              <RefreshCw className={`h-4 w-4 ${adjusting ? 'animate-spin' : ''}`} />
              Auto-Adjust Thresholds
            </Button>
          </div>
        </CardHeader>
      </Card>

      {/* Threshold Configuration Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {loading ? (
          <div className="col-span-2 text-center py-8 text-muted-foreground">
            Loading configurations...
          </div>
        ) : thresholds.length === 0 ? (
          <Alert className="col-span-2">
            <AlertTriangle className="h-4 w-4" />
            <AlertDescription>
              No threshold configurations found. Run calibration first.
            </AlertDescription>
          </Alert>
        ) : (
          thresholds.map((threshold) => (
            <Card key={threshold.id}>
              <CardHeader>
                <div className="flex justify-between items-start">
                  <div>
                    <CardTitle className="text-lg">{threshold.subject}</CardTitle>
                    <CardDescription>
                      Last adjusted: {new Date(threshold.last_adjusted).toLocaleDateString()}
                    </CardDescription>
                  </div>
                  {threshold.calibration_quality !== null && (
                    <Badge variant={threshold.calibration_quality >= 90 ? 'default' : 'secondary'}>
                      Quality: {threshold.calibration_quality.toFixed(0)}%
                    </Badge>
                  )}
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                {selectedSubject === threshold.subject && editedThreshold ? (
                  // Edit Mode
                  <div className="space-y-4">
                    <div>
                      <Label>Sampling Rate: {((editedThreshold.sampling_rate || 0) * 100).toFixed(0)}%</Label>
                      <Slider
                        value={[(editedThreshold.sampling_rate || 0) * 100]}
                        onValueChange={(val) => setEditedThreshold({ ...editedThreshold, sampling_rate: val[0] / 100 })}
                        min={5}
                        max={50}
                        step={5}
                        className="mt-2"
                      />
                      <p className="text-xs text-muted-foreground mt-1">
                        Percentage of evaluations to sample for expert review
                      </p>
                    </div>

                    <div>
                      <Label>Auto-Accept Threshold: {((editedThreshold.auto_accept_threshold || 0) * 100).toFixed(0)}%</Label>
                      <Slider
                        value={[(editedThreshold.auto_accept_threshold || 0) * 100]}
                        onValueChange={(val) => setEditedThreshold({ ...editedThreshold, auto_accept_threshold: val[0] / 100 })}
                        min={85}
                        max={99}
                        step={1}
                        className="mt-2"
                      />
                      <p className="text-xs text-muted-foreground mt-1">
                        Confidence level required for automatic acceptance
                      </p>
                    </div>

                    <div className="flex gap-2">
                      <Button onClick={updateThreshold} size="sm" className="flex-1">
                        <CheckCircle className="h-4 w-4 mr-2" />
                        Save Changes
                      </Button>
                      <Button onClick={cancelEdit} size="sm" variant="outline" className="flex-1">
                        Cancel
                      </Button>
                    </div>
                  </div>
                ) : (
                  // View Mode
                  <>
                    <div className="grid grid-cols-2 gap-4 text-sm">
                      <div>
                        <p className="text-muted-foreground">Sampling Rate</p>
                        <p className="font-semibold text-lg">{(threshold.sampling_rate * 100).toFixed(0)}%</p>
                      </div>
                      <div>
                        <p className="text-muted-foreground">Auto-Accept At</p>
                        <p className="font-semibold text-lg">{(threshold.auto_accept_threshold * 100).toFixed(0)}%</p>
                      </div>
                      <div>
                        <p className="text-muted-foreground">Confidence Range</p>
                        <p className="font-semibold">
                          {(threshold.confidence_min * 100).toFixed(0)}% - {(threshold.confidence_max * 100).toFixed(0)}%
                        </p>
                      </div>
                      <div>
                        <p className="text-muted-foreground">Status</p>
                        <Badge variant={threshold.calibration_quality && threshold.calibration_quality >= 85 ? 'default' : 'secondary'}>
                          {threshold.calibration_quality && threshold.calibration_quality >= 85 ? 'Optimized' : 'Active'}
                        </Badge>
                      </div>
                    </div>

                    <Button onClick={() => startEdit(threshold)} size="sm" variant="outline" className="w-full">
                      <Settings className="h-4 w-4 mr-2" />
                      Edit Configuration
                    </Button>
                  </>
                )}
              </CardContent>
            </Card>
          ))
        )}
      </div>

      {/* Adjustment History */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <History className="h-5 w-5" />
            Adjustment History
          </CardTitle>
          <CardDescription>
            Recent threshold adjustments and their rationale
          </CardDescription>
        </CardHeader>
        <CardContent>
          {history.length === 0 ? (
            <p className="text-center py-4 text-muted-foreground">No adjustment history yet</p>
          ) : (
            <div className="space-y-3">
              {history.slice(0, 10).map((adjustment) => (
                <div key={adjustment.id} className="border rounded-lg p-3">
                  <div className="flex justify-between items-start mb-2">
                    <div>
                      <p className="font-semibold">{adjustment.subject}</p>
                      <p className="text-sm text-muted-foreground">
                        {adjustment.adjustment_type.replace('_', ' ')}
                      </p>
                    </div>
                    <Badge variant={adjustment.automated ? 'default' : 'secondary'}>
                      {adjustment.automated ? 'Automated' : 'Manual'}
                    </Badge>
                  </div>
                  <div className="flex items-center gap-4 text-sm mb-2">
                    <span className="text-muted-foreground">
                      {(adjustment.previous_value * 100).toFixed(1)}%
                    </span>
                    <TrendingUp className="h-4 w-4 text-primary" />
                    <span className="font-semibold text-primary">
                      {(adjustment.new_value * 100).toFixed(1)}%
                    </span>
                    {adjustment.calibration_gap !== null && (
                      <span className="text-xs text-muted-foreground">
                        (Gap: ±{adjustment.calibration_gap.toFixed(1)}%)
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {adjustment.reason}
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">
                    {new Date(adjustment.created_at).toLocaleString()}
                  </p>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

import { useEffect, useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  LineChart, 
  Line, 
  Area, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  ResponsiveContainer,
  ReferenceLine,
  Tooltip,
  Legend
} from 'recharts';
import { 
  TrendingUp, 
  TrendingDown, 
  Target,
  Download,
  Maximize2,
  Loader2
} from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { format, parseISO, subMonths } from 'date-fns';
import { useTranslation } from '@/hooks/useTranslation';

interface GradeTrendDataPoint {
  date: string;
  baseline: number | null;
  predicted: number | null;
  actual: number | null;
  confidence: number | null;
  confidenceUpper?: number | null;
  confidenceLower?: number | null;
  examType?: string;
}

interface GradeTrendChartProps {
  studentId: string;
  subject?: string;
  height?: number;
  showControls?: boolean;
}

export function GradeTrendChart({ 
  studentId, 
  subject = null,
  height = 400,
  showControls = true 
}: GradeTrendChartProps) {
  const { t } = useTranslation();
  const [chartData, setChartData] = useState<GradeTrendDataPoint[]>([]);
  const [selectedSubject, setSelectedSubject] = useState<string>(subject || 'all');
  const [timeRange, setTimeRange] = useState<'3m' | '6m' | '1y' | 'all'>('6m');
  const [loading, setLoading] = useState(true);
  const [subjects, setSubjects] = useState<string[]>([]);
  const [stats, setStats] = useState({
    baseline: 0,
    current: 0,
    predicted: 0,
    improvement: 0,
    confidence: 0
  });

  useEffect(() => {
    loadChartData();
  }, [studentId, selectedSubject, timeRange]);

  const loadChartData = async () => {
    setLoading(true);
    try {
      // Fetch baseline grades
      const { data: baselines } = await supabase
        .from('student_grades')
        .select('subject, percentage, upload_date')
        .eq('student_id', studentId)
        .eq('grade_type', 'baseline');

      // Fetch predictions with confidence intervals (time series)
      const { data: predictions } = await supabase
        .from('grade_predictions')
        .select('subject, predicted_grade, prediction_date, confidence_score, baseline_grade, based_on_metrics')
        .eq('student_id', studentId)
        .order('prediction_date', { ascending: true });

      // Fetch actual grades
      const { data: actuals } = await supabase
        .from('student_grades')
        .select('subject, percentage, exam_date, grade_type')
        .eq('student_id', studentId)
        .in('grade_type', ['quarterly', 'midterm', 'final'])
        .order('exam_date', { ascending: true });

      // Extract unique subjects
      const uniqueSubjects = [...new Set([
        ...(baselines?.map(b => b.subject) || []),
        ...(predictions?.map(p => p.subject) || [])
      ])];
      setSubjects(uniqueSubjects);

      // Process and merge data
      const processedData = mergeGradeData(
        baselines || [],
        predictions || [],
        actuals || [],
        selectedSubject === 'all' ? null : selectedSubject
      );

      // Filter by time range
      const filteredData = filterByTimeRange(processedData, timeRange);
      
      setChartData(filteredData);
      
      // Calculate stats
      if (filteredData.length > 0) {
        const baselineVal = filteredData.find(d => d.baseline !== null)?.baseline || 0;
        const latestActual = [...filteredData].reverse().find(d => d.actual !== null);
        const latestPredicted = [...filteredData].reverse().find(d => d.predicted !== null);
        
        setStats({
          baseline: baselineVal,
          current: latestActual?.actual || baselineVal,
          predicted: latestPredicted?.predicted || baselineVal,
          improvement: (latestActual?.actual || baselineVal) - baselineVal,
          confidence: latestPredicted?.confidence || 0
        });
      }
      
    } catch (error) {
      console.error('Error loading chart data:', error);
    } finally {
      setLoading(false);
    }
  };

  const mergeGradeData = (
    baselines: any[],
    predictions: any[],
    actuals: any[],
    filterSubject: string | null
  ): GradeTrendDataPoint[] => {
    const timeline: GradeTrendDataPoint[] = [];
    
    // Filter by subject if specified
    const filteredBaselines = filterSubject 
      ? baselines.filter(b => b.subject === filterSubject)
      : baselines;
    const filteredPredictions = filterSubject
      ? predictions.filter(p => p.subject === filterSubject)
      : predictions;
    const filteredActuals = filterSubject
      ? actuals.filter(a => a.subject === filterSubject)
      : actuals;

    // Add EARLIEST baseline as first point (not average!)
    if (filteredBaselines.length > 0) {
      const sortedBaselines = [...filteredBaselines].sort(
        (a, b) => new Date(a.upload_date).getTime() - new Date(b.upload_date).getTime()
      );
      const originalBaseline = sortedBaselines[0];
      
      timeline.push({
        date: originalBaseline.upload_date,
        baseline: originalBaseline.percentage,
        predicted: null,
        actual: null,
        confidence: null
      });
    }

    // Add predictions with real confidence intervals
    filteredPredictions.forEach(pred => {
      const baselineVal = pred.baseline_grade || timeline[0]?.baseline || null;
      const ci = pred.based_on_metrics?.confidenceInterval;
      
      timeline.push({
        date: pred.prediction_date,
        baseline: baselineVal,
        predicted: pred.predicted_grade,
        actual: null,
        confidence: pred.confidence_score,
        // Use real statistical confidence intervals if available, otherwise null
        confidenceUpper: ci ? ci.upper : null,
        confidenceLower: ci ? ci.lower : null
      });
    });

    // Add actual grades
    filteredActuals.forEach(actual => {
      const dateStr = format(parseISO(actual.exam_date), 'yyyy-MM-dd');
      const existingPoint = timeline.find(p => 
        format(parseISO(p.date), 'yyyy-MM-dd') === dateStr
      );
      
      const baselineVal = timeline[0]?.baseline || null;
      
      if (existingPoint) {
        existingPoint.actual = actual.percentage;
        existingPoint.examType = actual.grade_type;
      } else {
        timeline.push({
          date: actual.exam_date,
          baseline: baselineVal,
          predicted: null,
          actual: actual.percentage,
          confidence: null,
          examType: actual.grade_type
        });
      }
    });

    // Sort by date
    timeline.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
    
    return timeline;
  };

  const filterByTimeRange = (data: GradeTrendDataPoint[], range: string): GradeTrendDataPoint[] => {
    if (range === 'all') return data;
    
    const now = new Date();
    const monthsMap = { '3m': 3, '6m': 6, '1y': 12 };
    const cutoffDate = subMonths(now, monthsMap[range as keyof typeof monthsMap] || 6);
    
    return data.filter(d => new Date(d.date) >= cutoffDate);
  };

  const CustomTooltip = ({ active, payload }: any) => {
    if (!active || !payload?.length) return null;
    
    const data = payload[0].payload;
    
    return (
      <div className="bg-background border rounded-lg shadow-lg p-4 space-y-2">
        <div className="font-semibold text-sm">
          {format(parseISO(data.date), 'MMM dd, yyyy')}
        </div>
        
        {data.baseline !== null && (
          <div className="flex items-center justify-between gap-4 text-sm">
            <span className="text-muted-foreground">Baseline:</span>
            <span className="font-semibold">{data.baseline.toFixed(1)}%</span>
          </div>
        )}
        
        {data.predicted !== null && (
          <div className="flex items-center justify-between gap-4 text-sm">
            <span className="text-primary">Predicted:</span>
            <div className="flex items-center gap-2">
              <span className="font-semibold text-primary">{data.predicted.toFixed(1)}%</span>
              {data.confidence !== null && (
                <Badge variant="secondary" className="text-xs">
                  {data.confidence.toFixed(0)}% confidence
                </Badge>
              )}
            </div>
          </div>
        )}
        
        {data.actual !== null && (
          <div className="flex items-center justify-between gap-4 text-sm">
            <span className="text-green-600">Actual:</span>
            <div className="flex items-center gap-2">
              <span className="font-semibold text-green-600">{data.actual.toFixed(1)}%</span>
              {data.examType && (
                <Badge className="text-xs capitalize">{data.examType}</Badge>
              )}
            </div>
          </div>
        )}
        
        {data.actual !== null && data.baseline !== null && (
          <div className="pt-2 border-t mt-2">
            <div className="flex items-center gap-2">
              {data.actual > data.baseline ? (
                <>
                  <TrendingUp className="w-4 h-4 text-green-600" />
                  <span className="text-green-600 font-semibold text-sm">
                    +{(data.actual - data.baseline).toFixed(1)}% improvement
                  </span>
                </>
              ) : data.actual < data.baseline ? (
                <>
                  <TrendingDown className="w-4 h-4 text-red-600" />
                  <span className="text-red-600 font-semibold text-sm">
                    {(data.actual - data.baseline).toFixed(1)}% change
                  </span>
                </>
              ) : (
                <span className="text-muted-foreground text-sm">No change</span>
              )}
            </div>
          </div>
        )}
      </div>
    );
  };

  const CustomDot = (props: any) => {
    const { cx, cy, payload } = props;
    if (!payload.actual) return null;
    
    const improvement = payload.actual - (payload.baseline || 0);
    const color = improvement > 0 ? '#10b981' : improvement < 0 ? '#ef4444' : '#6b7280';
    
    return (
      <g>
        <circle
          cx={cx}
          cy={cy}
          r={6}
          fill={color}
          stroke="white"
          strokeWidth={2}
        />
        {payload.examType && (
          <circle
            cx={cx}
            cy={cy}
            r={10}
            fill="none"
            stroke={color}
            strokeWidth={2}
            opacity={0.3}
          />
        )}
      </g>
    );
  };

  if (loading) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center py-12">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </CardContent>
      </Card>
    );
  }

  if (chartData.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>{t('dashboard.progressReports.gradeTrendChart')}</CardTitle>
          <CardDescription>
            {t('dashboard.progressReports.gradeTrendDesc')}
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col items-center justify-center py-12 text-center">
          <Target className="w-12 h-12 text-muted-foreground mb-4" />
          <p className="text-muted-foreground mb-2">{t('dashboard.progressReports.noDataYet')}</p>
          <p className="text-sm text-muted-foreground">
            {t('dashboard.progressReports.uploadGradesPrompt')}
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div>
            <CardTitle>{t('dashboard.progressReports.gradeTrendChart')}</CardTitle>
            <CardDescription>
              {t('dashboard.progressReports.gradeTrendDesc')}
            </CardDescription>
          </div>
          {showControls && (
            <div className="flex gap-2">
              <Button variant="outline" size="sm">
                <Download className="w-4 h-4 mr-2" />
                {t('dashboard.progressReports.exportData')}
              </Button>
              <Button variant="outline" size="sm">
                <Maximize2 className="w-4 h-4 mr-2" />
                {t('dashboard.progressReports.fullscreen')}
              </Button>
            </div>
          )}
        </div>
      </CardHeader>
      <CardContent>
        {showControls && subjects.length > 0 && (
          <div className="flex items-center gap-4 mb-6 flex-wrap">
            <Select value={selectedSubject} onValueChange={setSelectedSubject}>
              <SelectTrigger className="w-[180px]">
                <SelectValue placeholder={t('dashboard.progressReports.selectSubject')} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t('dashboard.progressReports.allSubjects')}</SelectItem>
                {subjects.map(s => (
                  <SelectItem key={s} value={s}>{s}</SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Tabs value={timeRange} onValueChange={(v) => setTimeRange(v as any)}>
              <TabsList>
                <TabsTrigger value="3m">3M</TabsTrigger>
                <TabsTrigger value="6m">6M</TabsTrigger>
                <TabsTrigger value="1y">1Y</TabsTrigger>
                <TabsTrigger value="all">All</TabsTrigger>
              </TabsList>
            </Tabs>
          </div>
        )}

        <div className="w-full" style={{ height: height }}>
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData} margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
              <XAxis 
                dataKey="date" 
                tickFormatter={(value) => format(parseISO(value), 'MMM dd')}
                className="text-xs"
              />
              <YAxis 
                domain={[0, 100]}
                label={{ value: 'Grade (%)', angle: -90, position: 'insideLeft' }}
                className="text-xs"
              />
              <Tooltip content={<CustomTooltip />} />
              <Legend />
              
              {/* Confidence band (area) */}
              {chartData.some(d => d.confidenceUpper) && (
                <>
                  <Area
                    type="monotone"
                    dataKey="confidenceUpper"
                    stroke="none"
                    fill="hsl(var(--primary))"
                    fillOpacity={0.1}
                    name="Confidence Band"
                  />
                  <Area
                    type="monotone"
                    dataKey="confidenceLower"
                    stroke="none"
                    fill="hsl(var(--primary))"
                    fillOpacity={0.1}
                  />
                </>
              )}
              
              {/* Baseline (reference line) */}
              {chartData[0]?.baseline && (
                <ReferenceLine
                  y={chartData[0].baseline}
                  stroke="hsl(var(--muted-foreground))"
                  strokeDasharray="5 5"
                  label={{ value: 'Baseline', position: 'insideTopLeft' }}
                />
              )}
              
              {/* Predicted line */}
              <Line
                type="monotone"
                dataKey="predicted"
                stroke="hsl(var(--primary))"
                strokeWidth={2}
                dot={false}
                name="Predicted"
                connectNulls
              />
              
              {/* Actual line with markers */}
              <Line
                type="monotone"
                dataKey="actual"
                stroke="#10b981"
                strokeWidth={3}
                dot={<CustomDot />}
                name="Actual"
                connectNulls={false}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>

        {/* Stats Summary */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mt-6 pt-6 border-t">
          <div className="text-center">
            <div className="text-2xl font-bold">{stats.baseline.toFixed(1)}%</div>
            <div className="text-xs text-muted-foreground">{t('dashboard.progressReports.baseline')}</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-green-600">{stats.current.toFixed(1)}%</div>
            <div className="text-xs text-muted-foreground">{t('dashboard.progressReports.current')}</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-primary">{stats.predicted.toFixed(1)}%</div>
            <div className="text-xs text-muted-foreground">{t('dashboard.progressReports.predicted')}</div>
          </div>
          <div className="text-center">
            <div className={`text-2xl font-bold ${stats.improvement > 0 ? 'text-green-600' : 'text-red-600'}`}>
              {stats.improvement > 0 ? '+' : ''}{stats.improvement.toFixed(1)}%
            </div>
            <div className="text-xs text-muted-foreground">{t('dashboard.progressReports.improvement')}</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold">{stats.confidence.toFixed(0)}%</div>
            <div className="text-xs text-muted-foreground">{t('dashboard.progressReports.confidence')}</div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

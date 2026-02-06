import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { supabase } from "@/integrations/supabase/client";
import { 
  Brain, 
  Users, 
  TrendingUp, 
  BarChart3, 
  RefreshCw,
  Eye,
  Zap,
  Heart,
  Lightbulb,
  Target,
  AlertTriangle,
  CheckCircle2
} from "lucide-react";
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
  Legend
} from "recharts";

interface DNAStats {
  totalStudents: number;
  activeStudents: number;
  totalInteractions: number;
  avgPatternsPerStudent: number;
}

interface PatternAggregate {
  pattern_name: string;
  pattern_category: string;
  avg_confidence: number;
  student_count: number;
  total_occurrences: number;
}

interface CategoryDistribution {
  category: string;
  count: number;
  percentage: number;
  avgConfidence: number;
}

interface LearningSegment {
  segment: string;
  count: number;
  characteristics: string[];
}

const CATEGORY_COLORS: Record<string, string> = {
  cognitive: "hsl(var(--primary))",
  error_mastery: "hsl(var(--destructive))",
  behavioral: "hsl(var(--chart-3))",
  affective: "hsl(var(--chart-4))",
  meta_cognitive: "hsl(var(--chart-5))",
  performance: "hsl(var(--secondary))"
};

const CATEGORY_ICONS: Record<string, React.ReactNode> = {
  cognitive: <Brain className="h-4 w-4" />,
  error_mastery: <AlertTriangle className="h-4 w-4" />,
  behavioral: <Zap className="h-4 w-4" />,
  affective: <Heart className="h-4 w-4" />,
  meta_cognitive: <Lightbulb className="h-4 w-4" />,
  performance: <Target className="h-4 w-4" />
};

const CATEGORY_LABELS: Record<string, string> = {
  cognitive: "Cognitive Patterns",
  error_mastery: "Error & Mastery",
  behavioral: "Behavioral Patterns",
  affective: "Affective Patterns",
  meta_cognitive: "Meta-Cognitive",
  performance: "Performance Patterns"
};

export const DNAAnalyticsDashboard = () => {
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [stats, setStats] = useState<DNAStats>({
    totalStudents: 0,
    activeStudents: 0,
    totalInteractions: 0,
    avgPatternsPerStudent: 0
  });
  const [topPatterns, setTopPatterns] = useState<PatternAggregate[]>([]);
  const [categoryDistribution, setCategoryDistribution] = useState<CategoryDistribution[]>([]);
  const [learningSegments, setLearningSegments] = useState<LearningSegment[]>([]);
  const [recentEvents, setRecentEvents] = useState<any[]>([]);
  const [adaptationUsage, setAdaptationUsage] = useState<any[]>([]);

  useEffect(() => {
    fetchDNAAnalytics();
  }, []);

  const fetchDNAAnalytics = async () => {
    setLoading(true);
    try {
      // Fetch all DNA profiles
      const { data: dnaProfiles, error: dnaError } = await supabase
        .from('student_learning_dna')
        .select('*');

      if (dnaError) throw dnaError;

      // Fetch recent DNA events
      const { data: events, error: eventsError } = await supabase
        .from('dna_update_events')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(100);

      if (eventsError) throw eventsError;

      // Fetch teaching adaptations usage
      const { data: adaptations, error: adaptError } = await supabase
        .from('dna_teaching_adaptations')
        .select('*')
        .eq('is_active', true);

      if (adaptError) throw adaptError;

      // Calculate stats
      const profiles = dnaProfiles || [];
      const totalInteractions = profiles.reduce((sum, p) => sum + (p.total_interactions || 0), 0);
      const activeStudents = profiles.filter(p => (p.total_interactions || 0) > 0).length;
      
      // Calculate average patterns per student (from top_5_patterns)
      const avgPatterns = profiles.length > 0 
        ? profiles.reduce((sum, p) => {
            const top5 = Array.isArray(p.top_5_patterns) ? p.top_5_patterns : [];
            return sum + top5.length;
          }, 0) / profiles.length
        : 0;

      setStats({
        totalStudents: profiles.length,
        activeStudents,
        totalInteractions,
        avgPatternsPerStudent: Math.round(avgPatterns * 10) / 10
      });

      // Aggregate patterns across all students
      const patternAggregates = aggregatePatterns(profiles);
      setTopPatterns(patternAggregates.slice(0, 20));

      // Calculate category distribution
      const categoryDist = calculateCategoryDistribution(profiles);
      setCategoryDistribution(categoryDist);

      // Identify learning segments
      const segments = identifyLearningSegments(profiles);
      setLearningSegments(segments);

      // Set recent events
      setRecentEvents(events || []);

      // Set adaptation usage
      setAdaptationUsage(adaptations || []);

    } catch (error) {
      console.error('Error fetching DNA analytics:', error);
    } finally {
      setLoading(false);
    }
  };

  const safePatternData = (data: unknown): Record<string, number> => {
    if (!data || typeof data !== 'object' || Array.isArray(data)) return {};
    return data as Record<string, number>;
  };

  const getProfileCategories = (profile: any) => [
    { data: safePatternData(profile.cognitive_patterns), category: 'cognitive' },
    { data: safePatternData(profile.error_mastery_patterns), category: 'error_mastery' },
    { data: safePatternData(profile.behavioral_patterns), category: 'behavioral' },
    { data: safePatternData(profile.affective_patterns), category: 'affective' },
    { data: safePatternData(profile.meta_cognitive_patterns), category: 'meta_cognitive' },
    { data: safePatternData(profile.performance_patterns), category: 'performance' }
  ];

  const aggregatePatterns = (profiles: any[]): PatternAggregate[] => {
    const patternMap = new Map<string, { 
      confidences: number[], 
      category: string, 
      count: number 
    }>();

    profiles.forEach(profile => {
      try {
        const categories = getProfileCategories(profile);

        categories.forEach(({ data, category }) => {
          Object.entries(data).forEach(([pattern, confidence]) => {
            const conf = Number(confidence);
            if (!isNaN(conf) && conf > 0.5) {
              const key = `${category}:${pattern}`;
              if (!patternMap.has(key)) {
                patternMap.set(key, { confidences: [], category, count: 0 });
              }
              const entry = patternMap.get(key)!;
              entry.confidences.push(conf);
              entry.count++;
            }
          });
        });
      } catch (e) {
        console.warn('Skipping profile with invalid pattern data:', profile.id, e);
      }
    });

    // Convert to array and sort by occurrence
    return Array.from(patternMap.entries())
      .map(([key, value]) => {
        const [category, pattern_name] = key.split(':');
        const avg_confidence = value.confidences.reduce((a, b) => a + b, 0) / value.confidences.length;
        return {
          pattern_name: formatPatternName(pattern_name),
          pattern_category: category,
          avg_confidence: Math.round(avg_confidence * 100) / 100,
          student_count: value.count,
          total_occurrences: value.confidences.length
        };
      })
      .sort((a, b) => b.student_count - a.student_count);
  };

  const calculateCategoryDistribution = (profiles: any[]): CategoryDistribution[] => {
    const categoryStats: Record<string, { activeCount: number; totalConfidence: number }> = {
      cognitive: { activeCount: 0, totalConfidence: 0 },
      error_mastery: { activeCount: 0, totalConfidence: 0 },
      behavioral: { activeCount: 0, totalConfidence: 0 },
      affective: { activeCount: 0, totalConfidence: 0 },
      meta_cognitive: { activeCount: 0, totalConfidence: 0 },
      performance: { activeCount: 0, totalConfidence: 0 }
    };

    const activeProfiles = profiles.filter(p => (p.total_interactions || 0) > 0);

    activeProfiles.forEach(profile => {
      try {
        const categories = getProfileCategories(profile);
        categories.forEach(({ data, category }) => {
          Object.values(data).forEach(val => {
            const v = Number(val);
            if (!isNaN(v) && Math.abs(v - 0.5) > 0.01) {
              categoryStats[category].activeCount++;
              categoryStats[category].totalConfidence += v;
            }
          });
        });
      } catch (e) {
        console.warn('Skipping profile in category distribution:', profile.id, e);
      }
    });

    const totalActive = Object.values(categoryStats).reduce((sum, s) => sum + s.activeCount, 0);

    return Object.entries(categoryStats).map(([category, stats]) => ({
      category,
      count: stats.activeCount,
      percentage: totalActive > 0 ? Math.round((stats.activeCount / totalActive) * 100) : 0,
      avgConfidence: stats.activeCount > 0
        ? Math.round((stats.totalConfidence / stats.activeCount) * 100)
        : 50
    }));
  };

  const identifyLearningSegments = (profiles: any[]): LearningSegment[] => {
    const segments: Record<string, { count: number, characteristics: Set<string> }> = {
      'Visual Learners': { count: 0, characteristics: new Set(['visual_diagram', 'visual_spatial']) },
      'Verbal Learners': { count: 0, characteristics: new Set(['verbal_step', 'verbal_analogy']) },
      'Fast Learners': { count: 0, characteristics: new Set(['fast_pacing', 'first_try_success']) },
      'Methodical Learners': { count: 0, characteristics: new Set(['slow_deliberate', 'deliberate_practice']) },
      'Morning Studiers': { count: 0, characteristics: new Set(['morning_peak']) },
      'Night Owls': { count: 0, characteristics: new Set(['late_night_peak', 'evening_peak']) },
      'Growth Mindset': { count: 0, characteristics: new Set(['growth_mindset', 'resilience_setbacks']) },
      'Needs Support': { count: 0, characteristics: new Set(['frustration_high', 'self_doubt']) }
    };

    // Only analyze profiles with actual interactions
    const activeProfiles = profiles.filter(p => (p.total_interactions || 0) > 0);

    activeProfiles.forEach(profile => {
      const allPatterns = {
        ...safePatternData(profile.cognitive_patterns),
        ...safePatternData(profile.behavioral_patterns),
        ...safePatternData(profile.affective_patterns)
      };

      Object.entries(segments).forEach(([segmentName, segment]) => {
        let matchCount = 0;
        segment.characteristics.forEach(char => {
          if (allPatterns[char] && allPatterns[char] > 0.6) {
            matchCount++;
          }
        });
        if (matchCount > 0) {
          segments[segmentName].count++;
        }
      });
    });

    return Object.entries(segments)
      .map(([segment, data]) => ({
        segment,
        count: data.count,
        characteristics: Array.from(data.characteristics)
      }))
      .sort((a, b) => b.count - a.count);
  };

  const formatPatternName = (name: string): string => {
    return name
      .split('_')
      .map(word => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ');
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await fetchDNAAnalytics();
    setRefreshing(false);
  };

  const pieData = categoryDistribution.map(cat => ({
    name: CATEGORY_LABELS[cat.category] || cat.category,
    value: cat.percentage,
    fill: CATEGORY_COLORS[cat.category] || 'hsl(var(--muted))'
  }));

  const radarData = categoryDistribution.map(cat => ({
    subject: CATEGORY_LABELS[cat.category]?.split(' ')[0] || cat.category,
    A: cat.avgConfidence,
    fullMark: 100
  }));

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="grid gap-4 md:grid-cols-4">
          {[1, 2, 3, 4].map(i => (
            <Card key={i} className="animate-pulse">
              <CardHeader className="pb-2">
                <div className="h-4 bg-muted rounded w-24" />
              </CardHeader>
              <CardContent>
                <div className="h-8 bg-muted rounded w-16" />
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold flex items-center gap-2">
            <Brain className="h-6 w-6 text-primary" />
            DNA Analytics Dashboard
          </h2>
          <p className="text-muted-foreground">
            Aggregate learning patterns across all students
          </p>
        </div>
        <Button 
          variant="outline" 
          onClick={handleRefresh}
          disabled={refreshing}
        >
          <RefreshCw className={`h-4 w-4 mr-2 ${refreshing ? 'animate-spin' : ''}`} />
          Refresh
        </Button>
      </div>

      {/* Stats Cards */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <Users className="h-4 w-4 text-primary" />
              Total DNA Profiles
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">{stats.totalStudents}</div>
            <p className="text-xs text-muted-foreground">
              {stats.activeStudents} active ({stats.totalStudents > 0 ? Math.round((stats.activeStudents / stats.totalStudents) * 100) : 0}%)
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <Zap className="h-4 w-4 text-chart-3" />
              Total Interactions
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">{stats.totalInteractions.toLocaleString()}</div>
            <p className="text-xs text-muted-foreground">
              DNA-tracked learning events
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-chart-4" />
              Avg Patterns/Student
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">{stats.avgPatternsPerStudent}</div>
            <p className="text-xs text-muted-foreground">
              Top patterns identified
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-chart-5" />
              Active Adaptations
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">{adaptationUsage.length}</div>
            <p className="text-xs text-muted-foreground">
              Teaching strategies available
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Main Content Tabs */}
      <Tabs defaultValue="patterns" className="space-y-4">
        <TabsList>
          <TabsTrigger value="patterns">Top Patterns</TabsTrigger>
          <TabsTrigger value="distribution">Category Distribution</TabsTrigger>
          <TabsTrigger value="segments">Learning Segments</TabsTrigger>
          <TabsTrigger value="events">Recent Events</TabsTrigger>
        </TabsList>

        {/* Top Patterns Tab */}
        <TabsContent value="patterns" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Most Common Learning Patterns</CardTitle>
              <CardDescription>
                Patterns that appear most frequently across student profiles
              </CardDescription>
            </CardHeader>
            <CardContent>
              {topPatterns.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <Brain className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>No pattern data yet. Patterns will appear as students use the platform.</p>
                </div>
              ) : (
                <>
                  <div className="h-[300px] mb-6">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={topPatterns.slice(0, 10)} layout="vertical">
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis type="number" />
                        <YAxis 
                          dataKey="pattern_name" 
                          type="category" 
                          width={150}
                          tick={{ fontSize: 12 }}
                        />
                        <Tooltip 
                          formatter={(value: number, name: string) => [
                            name === 'student_count' ? `${value} students` : `${(value * 100).toFixed(0)}%`,
                            name === 'student_count' ? 'Students' : 'Avg Confidence'
                          ]}
                        />
                        <Bar 
                          dataKey="student_count" 
                          fill="hsl(var(--primary))" 
                          radius={[0, 4, 4, 0]}
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>

                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Pattern</TableHead>
                        <TableHead>Category</TableHead>
                        <TableHead>Students</TableHead>
                        <TableHead>Avg Confidence</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {topPatterns.slice(0, 15).map((pattern, idx) => (
                        <TableRow key={idx}>
                          <TableCell className="font-medium">{pattern.pattern_name}</TableCell>
                          <TableCell>
                            <Badge variant="outline" className="flex items-center gap-1 w-fit">
                              {CATEGORY_ICONS[pattern.pattern_category]}
                              {CATEGORY_LABELS[pattern.pattern_category]?.split(' ')[0] || pattern.pattern_category}
                            </Badge>
                          </TableCell>
                          <TableCell>{pattern.student_count}</TableCell>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              <Progress 
                                value={pattern.avg_confidence * 100} 
                                className="w-16 h-2"
                              />
                              <span className="text-sm">{(pattern.avg_confidence * 100).toFixed(0)}%</span>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Distribution Tab */}
        <TabsContent value="distribution" className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Pattern Category Distribution</CardTitle>
                <CardDescription>
                  How learning patterns are distributed across categories
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="h-[300px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={pieData}
                        cx="50%"
                        cy="50%"
                        labelLine={false}
                        outerRadius={100}
                        dataKey="value"
                        label={({ name, percent }) => `${name.split(' ')[0]} ${(percent * 100).toFixed(0)}%`}
                      >
                        {pieData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.fill} />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Category Strength Radar</CardTitle>
                <CardDescription>
                  Overall pattern strength by category
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="h-[300px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <RadarChart data={radarData}>
                      <PolarGrid />
                      <PolarAngleAxis dataKey="subject" tick={{ fontSize: 12 }} />
                      <PolarRadiusAxis angle={30} domain={[0, 100]} />
                      <Radar
                        name="Pattern Strength"
                        dataKey="A"
                        stroke="hsl(var(--primary))"
                        fill="hsl(var(--primary))"
                        fillOpacity={0.5}
                      />
                      <Legend />
                    </RadarChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Category Breakdown */}
          <Card>
            <CardHeader>
              <CardTitle>Category Breakdown</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid gap-4 md:grid-cols-3">
                {categoryDistribution.map(cat => (
                  <div 
                    key={cat.category}
                    className="p-4 rounded-lg border bg-card"
                  >
                    <div className="flex items-center gap-2 mb-2">
                      {CATEGORY_ICONS[cat.category]}
                      <span className="font-medium">
                        {CATEGORY_LABELS[cat.category] || cat.category}
                      </span>
                    </div>
                    <Progress 
                      value={cat.avgConfidence} 
                      className="h-2 mb-1"
                    />
                    <p className="text-sm text-muted-foreground">
                      {cat.percentage}% of patterns · {cat.avgConfidence}% avg strength
                    </p>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Learning Segments Tab */}
        <TabsContent value="segments" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Student Learning Segments</CardTitle>
              <CardDescription>
                Students grouped by their dominant learning characteristics
              </CardDescription>
            </CardHeader>
            <CardContent>
              {learningSegments.every(s => s.count === 0) ? (
                <div className="text-center py-8 text-muted-foreground">
                  <Users className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>No segment data yet. Segments will form as student patterns develop.</p>
                </div>
              ) : (
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                  {learningSegments.map(segment => (
                    <Card key={segment.segment} className="border-2">
                      <CardHeader className="pb-2">
                        <CardTitle className="text-lg">{segment.segment}</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <div className="text-3xl font-bold text-primary mb-2">
                          {segment.count}
                        </div>
                        <p className="text-xs text-muted-foreground">
                          Students in this segment
                        </p>
                        <div className="mt-3 flex flex-wrap gap-1">
                          {segment.characteristics.slice(0, 2).map(char => (
                            <Badge key={char} variant="secondary" className="text-xs">
                              {formatPatternName(char)}
                            </Badge>
                          ))}
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Recent Events Tab */}
        <TabsContent value="events" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Recent DNA Update Events</CardTitle>
              <CardDescription>
                Latest learning events that updated student DNA profiles
              </CardDescription>
            </CardHeader>
            <CardContent>
              {recentEvents.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <Eye className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>No events recorded yet. Events will appear as students interact with tutors.</p>
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Event Type</TableHead>
                      <TableHead>Source</TableHead>
                      <TableHead>Subject</TableHead>
                      <TableHead>Patterns Changed</TableHead>
                      <TableHead>Time</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {recentEvents.slice(0, 20).map((event, idx) => (
                      <TableRow key={idx}>
                        <TableCell>
                          <Badge variant="outline">
                            {formatPatternName(event.event_type)}
                          </Badge>
                        </TableCell>
                        <TableCell>{event.event_source || '-'}</TableCell>
                        <TableCell>{event.subject || '-'}</TableCell>
                        <TableCell>
                          {Array.isArray(event.patterns_changed) 
                            ? event.patterns_changed.length 
                            : Object.keys(event.patterns_changed || {}).length}
                        </TableCell>
                        <TableCell className="text-muted-foreground">
                          {new Date(event.created_at).toLocaleString()}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

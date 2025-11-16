import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { 
  TrendingUp, 
  TrendingDown, 
  Target, 
  Brain, 
  AlertCircle,
  Trophy,
  Clock,
  BarChart3
} from "lucide-react";
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
  Area,
  AreaChart
} from "recharts";

interface LearningVelocityData {
  week_start_date: string;
  subject: string;
  velocity_score: number;
  questions_attempted: number;
  questions_correct: number;
  topics_completed: number;
  time_spent_minutes: number;
  consistency_score: number;
}

interface GradePrediction {
  subject: string;
  baseline_grade: number;
  predicted_grade: number;
  predicted_improvement: number;
  confidence_score: number;
}

interface WeakArea {
  topic: string;
  subject: string;
  mastery_score: number;
  attempts: number;
  last_attempted: string;
}

interface SubjectPerformance {
  subject: string;
  mastery: number;
  questionsAnswered: number;
  accuracy: number;
  timeSpent: number;
}

export const StudentAnalyticsDashboard = ({ studentId }: { studentId: string }) => {
  const [velocityData, setVelocityData] = useState<LearningVelocityData[]>([]);
  const [predictions, setPredictions] = useState<GradePrediction[]>([]);
  const [weakAreas, setWeakAreas] = useState<WeakArea[]>([]);
  const [subjectPerformance, setSubjectPerformance] = useState<SubjectPerformance[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedSubject, setSelectedSubject] = useState<string | null>(null);

  useEffect(() => {
    fetchAnalyticsData();
    
    // Set up realtime subscription for learning velocity updates
    const channel = supabase
      .channel('analytics-updates')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'learning_velocity',
          filter: `student_id=eq.${studentId}`
        },
        () => fetchAnalyticsData()
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [studentId]);

  const fetchAnalyticsData = async () => {
    try {
      // Fetch learning velocity (last 8 weeks)
      const { data: velocityData } = await supabase
        .from('learning_velocity')
        .select('*')
        .eq('student_id', studentId)
        .order('week_start_date', { ascending: true })
        .limit(8);

      if (velocityData) setVelocityData(velocityData);

      // Fetch grade predictions
      const { data: predictionsData } = await supabase
        .from('grade_predictions')
        .select('*')
        .eq('student_id', studentId)
        .order('prediction_date', { ascending: false })
        .limit(5);

      if (predictionsData) setPredictions(predictionsData);

      // Fetch weak areas (topics with low mastery)
      const { data: weakAreasData } = await supabase
        .from('topic_mastery')
        .select('topic, subject, mastery_score, questions_answered, last_test_at')
        .eq('student_id', studentId)
        .lt('mastery_score', 70)
        .order('mastery_score', { ascending: true })
        .limit(10);

      if (weakAreasData) {
        setWeakAreas(weakAreasData.map(area => ({
          topic: area.topic,
          subject: area.subject,
          mastery_score: area.mastery_score || 0,
          attempts: area.questions_answered || 0,
          last_attempted: area.last_test_at || new Date().toISOString()
        })));
      }

      // Calculate subject-wise performance
      const { data: masteryData } = await supabase
        .from('topic_mastery')
        .select('subject, mastery_score, questions_answered, questions_correct')
        .eq('student_id', studentId);

      if (masteryData) {
        const subjectMap = new Map<string, SubjectPerformance>();
        
        masteryData.forEach(item => {
          const existing = subjectMap.get(item.subject);
          if (existing) {
            existing.mastery = (existing.mastery + (item.mastery_score || 0)) / 2;
            existing.questionsAnswered += item.questions_answered || 0;
            const totalCorrect = (existing.questionsAnswered * existing.accuracy / 100) + (item.questions_correct || 0);
            const totalQuestions = existing.questionsAnswered + (item.questions_answered || 0);
            existing.accuracy = totalQuestions > 0 ? (totalCorrect / totalQuestions) * 100 : 0;
            existing.timeSpent += 0; // No time_spent_minutes in topic_mastery
          } else {
            subjectMap.set(item.subject, {
              subject: item.subject,
              mastery: item.mastery_score || 0,
              questionsAnswered: item.questions_answered || 0,
              accuracy: (item.questions_answered || 0) > 0 
                ? ((item.questions_correct || 0) / (item.questions_answered || 0)) * 100 
                : 0,
              timeSpent: 0 // No time_spent_minutes in topic_mastery
            });
          }
        });

        setSubjectPerformance(Array.from(subjectMap.values()));
      }

    } catch (error) {
      console.error("Error fetching analytics:", error);
    } finally {
      setLoading(false);
    }
  };

  const getVelocityTrend = () => {
    if (velocityData.length < 2) return null;
    const recent = velocityData.slice(-3);
    const avgRecent = recent.reduce((sum, d) => sum + (d.velocity_score || 0), 0) / recent.length;
    const older = velocityData.slice(-6, -3);
    const avgOlder = older.length > 0 
      ? older.reduce((sum, d) => sum + (d.velocity_score || 0), 0) / older.length 
      : avgRecent;
    
    return avgRecent > avgOlder ? 'up' : 'down';
  };

  const velocityTrend = getVelocityTrend();

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <p>Loading analytics...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold">Performance Analytics</h2>
          <p className="text-muted-foreground">Track your learning journey and progress</p>
        </div>
        {velocityTrend && (
          <Badge variant={velocityTrend === 'up' ? 'default' : 'secondary'} className="gap-2">
            {velocityTrend === 'up' ? (
              <TrendingUp className="h-4 w-4" />
            ) : (
              <TrendingDown className="h-4 w-4" />
            )}
            {velocityTrend === 'up' ? 'Improving' : 'Needs Attention'}
          </Badge>
        )}
      </div>

      {/* Key Metrics Summary */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Learning Velocity</CardTitle>
            <BarChart3 className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {velocityData.length > 0 
                ? Math.round(velocityData[velocityData.length - 1]?.velocity_score || 0)
                : 0}
            </div>
            <p className="text-xs text-muted-foreground">Current week score</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Topics Mastered</CardTitle>
            <Trophy className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {subjectPerformance.reduce((sum, s) => sum + Math.round(s.mastery / 10), 0)}
            </div>
            <p className="text-xs text-muted-foreground">Across all subjects</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Study Time</CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {velocityData.length > 0 
                ? Math.round(velocityData.reduce((sum, v) => sum + (v.time_spent_minutes || 0), 0) / 60)
                : 0}h
            </div>
            <p className="text-xs text-muted-foreground">From velocity tracking</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Weak Areas</CardTitle>
            <AlertCircle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{weakAreas.length}</div>
            <p className="text-xs text-muted-foreground">Topics need review</p>
          </CardContent>
        </Card>
      </div>

      {/* Main Analytics Tabs */}
      <Tabs defaultValue="velocity" className="space-y-4">
        <TabsList>
          <TabsTrigger value="velocity">Learning Velocity</TabsTrigger>
          <TabsTrigger value="predictions">Grade Predictions</TabsTrigger>
          <TabsTrigger value="subjects">Subject Performance</TabsTrigger>
          <TabsTrigger value="weak">Weak Areas</TabsTrigger>
        </TabsList>

        {/* Learning Velocity Tab */}
        <TabsContent value="velocity" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Weekly Learning Velocity Trend</CardTitle>
              <CardDescription>Your learning speed and consistency over time</CardDescription>
            </CardHeader>
            <CardContent>
              {velocityData.length > 0 ? (
                <ResponsiveContainer width="100%" height={300}>
                  <AreaChart data={velocityData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis 
                      dataKey="week_start_date" 
                      tickFormatter={(date) => new Date(date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                    />
                    <YAxis />
                    <Tooltip 
                      labelFormatter={(date) => new Date(date).toLocaleDateString()}
                    />
                    <Legend />
                    <Area 
                      type="monotone" 
                      dataKey="velocity_score" 
                      name="Velocity Score"
                      stroke="hsl(var(--primary))" 
                      fill="hsl(var(--primary))"
                      fillOpacity={0.3}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              ) : (
                <p className="text-center text-muted-foreground py-8">No velocity data yet</p>
              )}
            </CardContent>
          </Card>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Card>
              <CardHeader>
                <CardTitle>Questions Attempted</CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={200}>
                  <BarChart data={velocityData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis 
                      dataKey="week_start_date" 
                      tickFormatter={(date) => new Date(date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                    />
                    <YAxis />
                    <Tooltip />
                    <Bar dataKey="questions_attempted" fill="hsl(var(--primary))" />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Consistency Score</CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={200}>
                  <LineChart data={velocityData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis 
                      dataKey="week_start_date" 
                      tickFormatter={(date) => new Date(date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                    />
                    <YAxis />
                    <Tooltip />
                    <Line 
                      type="monotone" 
                      dataKey="consistency_score" 
                      stroke="hsl(var(--primary))" 
                      strokeWidth={2}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Grade Predictions Tab */}
        <TabsContent value="predictions" className="space-y-4">
          {predictions.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {predictions.map((pred, idx) => (
                <Card key={idx}>
                  <CardHeader>
                    <CardTitle className="flex items-center justify-between">
                      <span>{pred.subject}</span>
                      <Badge variant={pred.predicted_improvement >= 0 ? 'default' : 'secondary'}>
                        {pred.predicted_improvement >= 0 ? '+' : ''}{pred.predicted_improvement.toFixed(1)}%
                      </Badge>
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-muted-foreground">Baseline Grade:</span>
                      <span className="font-bold">{pred.baseline_grade.toFixed(1)}%</span>
                    </div>
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-muted-foreground">Predicted Grade:</span>
                      <span className="font-bold text-lg">{pred.predicted_grade.toFixed(1)}%</span>
                    </div>
                    <div>
                      <div className="flex items-center justify-between text-xs mb-2">
                        <span>Confidence</span>
                        <span>{(pred.confidence_score * 100).toFixed(0)}%</span>
                      </div>
                      <Progress value={pred.confidence_score * 100} />
                    </div>
                    <Alert>
                      <Target className="h-4 w-4" />
                      <AlertDescription>
                        {pred.predicted_improvement >= 10 
                          ? "Excellent progress! Keep up the great work."
                          : pred.predicted_improvement >= 5
                          ? "Good improvement trend. Stay consistent."
                          : "Focus on weak areas to boost your grade."}
                      </AlertDescription>
                    </Alert>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            <Card>
              <CardContent className="py-8">
                <p className="text-center text-muted-foreground">
                  Complete more practice to generate grade predictions
                </p>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        {/* Subject Performance Tab */}
        <TabsContent value="subjects" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Subject-wise Performance Radar</CardTitle>
              <CardDescription>Compare your mastery across subjects</CardDescription>
            </CardHeader>
            <CardContent>
              {subjectPerformance.length > 0 ? (
                <ResponsiveContainer width="100%" height={400}>
                  <RadarChart data={subjectPerformance}>
                    <PolarGrid />
                    <PolarAngleAxis dataKey="subject" />
                    <PolarRadiusAxis angle={90} domain={[0, 100]} />
                    <Radar 
                      name="Mastery" 
                      dataKey="mastery" 
                      stroke="hsl(var(--primary))" 
                      fill="hsl(var(--primary))" 
                      fillOpacity={0.6} 
                    />
                    <Tooltip />
                  </RadarChart>
                </ResponsiveContainer>
              ) : (
                <p className="text-center text-muted-foreground py-8">No subject data yet</p>
              )}
            </CardContent>
          </Card>

          <div className="grid grid-cols-1 gap-4">
            {subjectPerformance.map((subject, idx) => (
              <Card key={idx}>
                <CardHeader>
                  <CardTitle className="flex items-center justify-between">
                    <span>{subject.subject}</span>
                    <Badge variant={subject.mastery >= 70 ? 'default' : 'secondary'}>
                      {subject.mastery.toFixed(0)}% Mastery
                    </Badge>
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div>
                    <div className="flex items-center justify-between text-sm mb-2">
                      <span>Progress</span>
                      <span>{subject.mastery.toFixed(0)}%</span>
                    </div>
                    <Progress value={subject.mastery} />
                  </div>
                  <div className="grid grid-cols-3 gap-4 text-center text-sm">
                    <div>
                      <p className="text-muted-foreground">Questions</p>
                      <p className="font-bold">{subject.questionsAnswered}</p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">Accuracy</p>
                      <p className="font-bold">{subject.accuracy.toFixed(0)}%</p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">Mastery</p>
                      <p className="font-bold">{subject.mastery.toFixed(0)}%</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        {/* Weak Areas Tab */}
        <TabsContent value="weak" className="space-y-4">
          <Alert>
            <Brain className="h-4 w-4" />
            <AlertDescription>
              Focus on these topics to improve your overall performance. Regular practice will boost your mastery.
            </AlertDescription>
          </Alert>

          {weakAreas.length > 0 ? (
            <div className="grid grid-cols-1 gap-4">
              {weakAreas.map((area, idx) => (
                <Card key={idx}>
                  <CardHeader>
                    <CardTitle className="flex items-center justify-between">
                      <span className="text-base">{area.topic}</span>
                      <Badge variant="destructive">{area.mastery_score.toFixed(0)}%</Badge>
                    </CardTitle>
                    <CardDescription>{area.subject}</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div>
                      <div className="flex items-center justify-between text-sm mb-2">
                        <span>Current Mastery</span>
                        <span>{area.mastery_score.toFixed(0)}%</span>
                      </div>
                      <Progress value={area.mastery_score} className="h-2" />
                    </div>
                    <div className="flex items-center justify-between text-sm text-muted-foreground">
                      <span>Attempts: {area.attempts}</span>
                      <span>Last: {new Date(area.last_attempted).toLocaleDateString()}</span>
                    </div>
                    <Alert variant="default">
                      <AlertDescription className="text-xs">
                        💡 Recommended: Practice 5-10 more questions on this topic
                      </AlertDescription>
                    </Alert>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            <Card>
              <CardContent className="py-8">
                <div className="text-center space-y-2">
                  <Trophy className="h-12 w-12 mx-auto text-primary" />
                  <p className="font-semibold">Excellent Work!</p>
                  <p className="text-muted-foreground">No weak areas identified. Keep up the great performance!</p>
                </div>
              </CardContent>
            </Card>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
};

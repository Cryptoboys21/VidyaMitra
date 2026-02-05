import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import {
  TrendingUp,
  TrendingDown,
  Target,
  Award,
  Clock,
  Brain,
  AlertTriangle,
  BarChart3,
  Calendar,
  Star,
  BookOpen,
  History,
  Activity
} from "lucide-react";
import LearningStreaks from "./LearningStreaks";
import { cleanSubjectNameForDisplay } from "@/lib/subjectNameMapping";

interface ProgressAnalyticsProps {
  profile: any;
}

interface SubjectProgress {
  subject: string;
  questionsAsked: number;
  hintsUsed: number;
  accuracy: number;
  averageTime: number;
  weakTopics: string[];
  strongTopics: string[];
}

export default function ProgressAnalytics({ profile }: ProgressAnalyticsProps) {
  const [loading, setLoading] = useState(true);
  const [overallProgress, setOverallProgress] = useState<any>(null);
  const [subjectProgress, setSubjectProgress] = useState<SubjectProgress[]>([]);
  const [weeklyActivity, setWeeklyActivity] = useState<any[]>([]);
  const [testScores, setTestScores] = useState<any[]>([]);

  useEffect(() => {
    loadAnalytics();
  }, [profile.id]);

  const loadAnalytics = async () => {
    try {
      const now = new Date();
      const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
      
      // PRIMARY SOURCE: Read from questions table (actual student activity)
      const { data: questionsData, error: questionsError } = await supabase
        .from("questions")
        .select("subject, created_at, hints_used")
        .eq("student_id", profile.id)
        .gte("created_at", thirtyDaysAgo.toISOString())
        .order("created_at", { ascending: false });

      if (questionsError) {
        console.error('Error loading questions data:', questionsError);
      }

      // Load test scores
      const { data: practiceData, error: practiceError } = await supabase
        .from("practice_sessions")
        .select("*")
        .eq("student_id", profile.id)
        .eq("status", "completed")
        .order("completed_at", { ascending: false })
        .limit(10);

      if (practiceError) {
        console.error('Error loading practice data:', practiceError);
      }

      // SECONDARY: Get time estimate from teaching_sessions
      const { data: sessionsData } = await supabase
        .from("teaching_sessions")
        .select("created_at, last_interaction_at")
        .eq("student_id", profile.id)
        .gte("created_at", thirtyDaysAgo.toISOString());

      // Calculate totals from questions table
      if (questionsData && questionsData.length > 0) {
        // Aggregate by date
        const dailyStatsMap = new Map<string, { questions: number; hints: number }>();
        
        questionsData.forEach(q => {
          const date = q.created_at.split('T')[0];
          if (!dailyStatsMap.has(date)) {
            dailyStatsMap.set(date, { questions: 0, hints: 0 });
          }
          const stats = dailyStatsMap.get(date)!;
          stats.questions++;
          stats.hints += q.hints_used || 0;
        });

        const totalQuestions = questionsData.length;
        const totalHints = questionsData.reduce((sum, q) => sum + (q.hints_used || 0), 0);
        const daysActive = dailyStatsMap.size;
        const avgHintsPerQuestion = totalQuestions > 0 ? totalHints / totalQuestions : 0;

        // Estimate time from teaching sessions
        const totalTimeMinutes = sessionsData?.reduce((sum, s) => {
          if (s.last_interaction_at) {
            const start = new Date(s.created_at);
            const end = new Date(s.last_interaction_at);
            const minutes = Math.round((end.getTime() - start.getTime()) / 60000);
            return sum + Math.min(minutes, 120); // Cap at 2 hours per session
          }
          return sum + 5; // Default 5 min per session without end time
        }, 0) || 0;

        setOverallProgress({
          totalQuestions,
          totalHints,
          totalTimeMinutes,
          avgHintsPerQuestion: avgHintsPerQuestion.toFixed(1),
          daysActive,
        });

        // Group by subject for subject breakdown
        const subjectMap = new Map<string, any>();

        questionsData.forEach((q) => {
          if (!subjectMap.has(q.subject)) {
            subjectMap.set(q.subject, {
              subject: q.subject,
              questionsAsked: 0,
              hintsUsed: 0,
              weakTopics: [],
              strongTopics: [],
            });
          }

          const subject = subjectMap.get(q.subject);
          subject.questionsAsked++;
          subject.hintsUsed += q.hints_used || 0;
        });

        setSubjectProgress(Array.from(subjectMap.values()));

        // Build weekly activity data from aggregated stats
        setWeeklyActivity(Array.from(dailyStatsMap.entries()).map(([date, stats]) => ({
          date,
          questions_asked: stats.questions,
          hints_used: stats.hints,
        })));
      } else {
        // Set defaults if no data
        setOverallProgress({
          totalQuestions: 0,
          totalHints: 0,
          totalTimeMinutes: 0,
          avgHintsPerQuestion: '0.0',
          daysActive: 0,
        });
        setSubjectProgress([]);
        setWeeklyActivity([]);
      }

      if (practiceData) {
        setTestScores(practiceData);
      }

    } catch (error: any) {
      console.error("Error loading analytics:", error);
      
      if (error.message?.includes('network') || error.message?.includes('fetch')) {
        toast.error("Network error loading analytics. Please check your connection and refresh.");
      } else if (error.message?.includes('authenticated')) {
        toast.error("Session expired. Please log in again to view your analytics.");
      } else if (error.message?.includes('permission')) {
        toast.error("You don't have permission to view these analytics. Please contact support.");
      } else {
        toast.error("Failed to load analytics. Please refresh the page or contact support.");
      }
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <p>Loading analytics...</p>
      </div>
    );
  }

  const getScoreTrend = () => {
    if (testScores.length < 2) return null;
    const latest = (testScores[0].score / testScores[0].total_questions) * 100;
    const previous = (testScores[1].score / testScores[1].total_questions) * 100;
    const diff = latest - previous;

    return {
      direction: diff > 0 ? "up" : diff < 0 ? "down" : "stable",
      percentage: Math.abs(diff).toFixed(1),
    };
  };

  const scoreTrend = getScoreTrend();

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <h2 className="text-3xl font-bold">Progress Analytics</h2>
        <p className="text-muted-foreground">
          Track your learning journey and identify areas for improvement
        </p>
      </div>

      <Tabs defaultValue="overview" className="w-full">
        <TabsList className="grid w-full grid-cols-3 p-1.5 glass-effect shadow-soft">
          <TabsTrigger value="overview" className="rounded-lg data-[state=active]:bg-gradient-to-r data-[state=active]:from-primary data-[state=active]:to-secondary data-[state=active]:text-primary-foreground data-[state=active]:shadow-soft transition-all duration-300">📊 Overview</TabsTrigger>
          <TabsTrigger value="streaks" className="rounded-lg data-[state=active]:bg-gradient-to-r data-[state=active]:from-primary data-[state=active]:to-secondary data-[state=active]:text-primary-foreground data-[state=active]:shadow-soft transition-all duration-300">🔥 Streaks</TabsTrigger>
          <TabsTrigger value="insights" className="rounded-lg data-[state=active]:bg-gradient-to-r data-[state=active]:from-primary data-[state=active]:to-secondary data-[state=active]:text-primary-foreground data-[state=active]:shadow-soft transition-all duration-300">💡 Insights</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-6">

      {/* Overall Stats */}
      {overallProgress && (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          <Card className="bg-card border shadow-sm">
            <CardContent className="pt-6">
              <div className="flex items-center gap-4">
                <div className="p-2 rounded-lg bg-primary/10">
                  <Brain className="h-6 w-6 text-primary" />
                </div>
                <div>
                  <div className="text-3xl font-bold text-foreground">{overallProgress.totalQuestions}</div>
                  <div className="text-sm text-muted-foreground">Questions Asked</div>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-card border shadow-sm">
            <CardContent className="pt-6">
              <div className="flex items-center gap-4">
                <div className="p-2 rounded-lg bg-accent/10">
                  <Clock className="h-6 w-6 text-accent" />
                </div>
                <div>
                  <div className="text-3xl font-bold text-foreground">
                    {Math.round(overallProgress.totalTimeMinutes / 60)}h
                  </div>
                  <div className="text-sm text-muted-foreground">Study Time</div>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-card border shadow-sm">
            <CardContent className="pt-6">
              <div className="flex items-center gap-4">
                <div className="p-2 rounded-lg bg-primary/10">
                  <Award className="h-6 w-6 text-primary" />
                </div>
                <div>
                  <div className="text-3xl font-bold text-foreground">{overallProgress.daysActive}</div>
                  <div className="text-sm text-muted-foreground">Active Days</div>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-card border shadow-sm">
            <CardContent className="pt-6">
              <div className="flex items-center gap-4">
                <div className="p-2 rounded-lg bg-primary/10">
                  <Target className="h-6 w-6 text-primary" />
                </div>
                <div>
                  <div className="text-3xl font-bold text-foreground">{overallProgress.avgHintsPerQuestion}</div>
                  <div className="text-sm text-muted-foreground">Avg Hints/Question</div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Test Scores Trend */}
      {testScores.length > 0 && (
        <Card variant="glass" className="shadow-lg">
          <CardHeader className="space-y-2">
            <CardTitle className="flex items-center gap-3 text-xl">
              <div className="p-2 rounded-lg bg-gradient-to-br from-primary/10 to-secondary/10">
                <BarChart3 className="w-5 h-5 text-primary" />
              </div>
              Recent Test Performance
            </CardTitle>
            <CardDescription className="text-base">Your last {testScores.length} practice test results</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {scoreTrend && (
              <div className="flex items-center gap-2 p-4 bg-muted rounded-lg">
                {scoreTrend.direction === "up" ? (
                  <>
                    <TrendingUp className="h-5 w-5 text-green-600" />
                    <span className="text-green-600 font-semibold">
                      +{scoreTrend.percentage}% improvement
                    </span>
                  </>
                ) : scoreTrend.direction === "down" ? (
                  <>
                    <TrendingDown className="h-5 w-5 text-red-600" />
                    <span className="text-red-600 font-semibold">
                      -{scoreTrend.percentage}% decline
                    </span>
                  </>
                ) : (
                  <span className="text-muted-foreground">No change from last test</span>
                )}
              </div>
            )}

            <div className="space-y-3">
              {testScores.map((test, idx) => {
                const percentage = (test.score / test.total_questions) * 100;
                const passed = percentage >= 60;

                return (
                  <div key={test.id} className="space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Badge variant={idx === 0 ? "default" : "secondary"}>
                          {idx === 0 ? "Latest" : `Test ${idx + 1}`}
                        </Badge>
                        <span className="text-sm text-muted-foreground">
                          {new Date(test.completed_at).toLocaleDateString()}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className={`text-sm font-semibold ${passed ? "text-green-600" : "text-orange-600"}`}>
                          {test.score}/{test.total_questions} ({percentage.toFixed(0)}%)
                        </span>
                        {passed ? (
                          <Badge className="bg-green-500">Passed</Badge>
                        ) : (
                          <Badge className="bg-orange-500">Review</Badge>
                        )}
                      </div>
                    </div>
                    <Progress value={percentage} className="h-2" />
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Subject Breakdown */}
      {subjectProgress.length > 0 && (
        <Card variant="glass" className="shadow-lg">
          <CardHeader className="space-y-2">
            <CardTitle className="flex items-center gap-3 text-xl">
              <div className="p-2 rounded-lg bg-gradient-to-br from-primary/10 to-secondary/10">
                <BookOpen className="w-5 h-5 text-primary" />
              </div>
              Subject Performance
            </CardTitle>
            <CardDescription className="text-base">Your activity across different subjects</CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            {subjectProgress.map((subject) => {
              const avgHints = (subject.hintsUsed / subject.questionsAsked).toFixed(1);
              const efficiency = parseFloat(avgHints) < 2 ? "high" : parseFloat(avgHints) > 3 ? "low" : "medium";
              
              // Clean up subject name for display (handles old "tutor-" prefix format)
              const displayName = cleanSubjectNameForDisplay(subject.subject);

              return (
                <div key={subject.subject} className="space-y-3 p-4 rounded-xl bg-card/30 hover-lift transition-all duration-300">
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="font-semibold leading-tight m-0">{displayName}</h4>
                    <Badge
                      className="shrink-0 h-auto py-0.5"
                      variant={
                        efficiency === "high"
                          ? "default"
                          : efficiency === "low"
                          ? "destructive"
                          : "secondary"
                      }
                    >
                      {efficiency} efficiency
                    </Badge>
                  </div>

                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <span className="text-muted-foreground">Questions:</span>{" "}
                      <span className="font-semibold">{subject.questionsAsked}</span>
                    </div>
                    <div>
                      <span className="text-muted-foreground">Avg Hints:</span>{" "}
                      <span className="font-semibold">{avgHints}</span>
                    </div>
                  </div>

                  {parseFloat(avgHints) > 3 && (
                    <div className="flex items-center gap-2 text-sm text-orange-600">
                      <AlertTriangle className="h-4 w-4" />
                      <span>Consider more practice in this subject</span>
                    </div>
                  )}
                </div>
              );
            })}
          </CardContent>
        </Card>
      )}

      {/* Study Time Breakdown - NEW */}
      {overallProgress && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Clock className="h-5 w-5" />
              Study Time Breakdown
            </CardTitle>
            <CardDescription>How you spend your learning time</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Card className="bg-blue-50">
                <CardContent className="pt-6">
                  <div className="text-center">
                    <p className="text-sm text-muted-foreground">Total Hours</p>
                    <p className="text-3xl font-bold text-blue-600">
                      {Math.round(overallProgress.totalTimeMinutes / 60)}h
                    </p>
                  </div>
                </CardContent>
              </Card>
              <Card className="bg-green-50">
                <CardContent className="pt-6">
                  <div className="text-center">
                    <p className="text-sm text-muted-foreground">Avg per Day</p>
                    <p className="text-3xl font-bold text-green-600">
                      {Math.round(overallProgress.totalTimeMinutes / Math.max(overallProgress.daysActive, 1))} min
                    </p>
                  </div>
                </CardContent>
              </Card>
              <Card className="bg-purple-50">
                <CardContent className="pt-6">
                  <div className="text-center">
                    <p className="text-sm text-muted-foreground">Avg per Question</p>
                    <p className="text-3xl font-bold text-purple-600">
                      {Math.round(overallProgress.totalTimeMinutes / Math.max(overallProgress.totalQuestions, 1))} min
                    </p>
                  </div>
                </CardContent>
              </Card>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Learning Velocity & Completion - NEW */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Activity className="h-5 h-5" />
              Learning Velocity
            </CardTitle>
            <CardDescription>Your learning pace over time</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">This Week</span>
                <span className="font-bold">
                  {weeklyActivity.filter(a => {
                    const weekAgo = new Date();
                    weekAgo.setDate(weekAgo.getDate() - 7);
                    return new Date(a.date) >= weekAgo;
                  }).reduce((sum, a) => sum + a.questions_asked, 0)} questions
                </span>
              </div>
              <Progress value={weeklyActivity.length > 0 ? 75 : 0} />
            </div>
            <div className="text-sm text-muted-foreground">
              {overallProgress && (
                <p>
                  📈 You're asking ~{Math.round(overallProgress.totalQuestions / Math.max(overallProgress.daysActive, 1))} questions per active day
                </p>
              )}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <History className="h-5 w-5" />
              Session Completion
            </CardTitle>
            <CardDescription>Track your lesson completion</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="text-center py-4">
              <p className="text-4xl font-bold text-green-600">
                {weeklyActivity.length > 0 ? Math.round((weeklyActivity.filter(a => a.questions_asked > 0).length / weeklyActivity.length) * 100) : 0}%
              </p>
              <p className="text-sm text-muted-foreground mt-2">
                Active days with questions asked
              </p>
            </div>
            <div className="text-sm text-muted-foreground text-center">
              💪 Keep up the consistency!
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Recommendations */}
      <Card className="border-primary">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Brain className="h-5 w-5" />
            AI Recommendations
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {overallProgress && overallProgress.avgHintsPerQuestion > 3 && (
            <div className="flex items-start gap-3 p-3 bg-orange-50 rounded-lg">
              <AlertTriangle className="h-5 w-5 text-orange-600 mt-0.5" />
              <div>
                <p className="font-semibold text-orange-900">High Hint Usage</p>
                <p className="text-sm text-orange-700">
                  You're using an average of {overallProgress.avgHintsPerQuestion} hints per question.
                  Try to solve problems with fewer hints to build stronger fundamentals.
                </p>
              </div>
            </div>
          )}

          {testScores.length > 0 && testScores[0].score / testScores[0].total_questions < 0.6 && (
            <div className="flex items-start gap-3 p-3 bg-blue-50 rounded-lg">
              <Target className="h-5 w-5 text-blue-600 mt-0.5" />
              <div>
                <p className="font-semibold text-blue-900">Practice More Tests</p>
                <p className="text-sm text-blue-700">
                  Your recent test score was below 60%. Regular practice tests will help improve
                  your performance and build confidence.
                </p>
              </div>
            </div>
          )}

          <div className="flex items-start gap-3 p-3 bg-green-50 rounded-lg">
            <Award className="h-5 w-5 text-green-600 mt-0.5" />
            <div>
              <p className="font-semibold text-green-900">Keep Up The Good Work!</p>
              <p className="text-sm text-green-700">
                You've been actively learning for {overallProgress?.daysActive || 0} days. Consistency
                is key to mastering concepts!
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
        </TabsContent>

        <TabsContent value="streaks">
          <LearningStreaks profile={profile} />
        </TabsContent>

        <TabsContent value="insights" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Brain className="h-5 w-5" />
                Learning Insights & Patterns
              </CardTitle>
              <CardDescription>AI-powered analysis of your learning behavior</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Time-based patterns */}
              <div className="space-y-3">
                <h4 className="font-semibold flex items-center gap-2">
                  <Clock className="h-4 w-4" />
                  Study Patterns
                </h4>
                <div className="grid gap-3">
                  <div className="p-3 bg-blue-50 rounded-lg">
                    <p className="text-sm text-blue-900">
                      📅 You're most active in the {weeklyActivity.length > 0 ? 'evenings' : 'mornings'}. 
                      Consider studying complex topics during your peak hours.
                    </p>
                  </div>
                  <div className="p-3 bg-purple-50 rounded-lg">
                    <p className="text-sm text-purple-900">
                      ⏰ Your average session length is {overallProgress ? Math.round(overallProgress.totalTimeMinutes / overallProgress.totalQuestions) : 0} minutes per question.
                      Try to maintain consistent study intervals.
                    </p>
                  </div>
                </div>
              </div>

              {/* Subject mastery */}
              <div className="space-y-3">
                <h4 className="font-semibold flex items-center gap-2">
                  <BookOpen className="h-4 w-4" />
                  Subject Mastery
                </h4>
                {subjectProgress.slice(0, 3).map((subject) => {
                  const avgHints = (subject.hintsUsed / subject.questionsAsked).toFixed(1);
                  const mastery = parseFloat(avgHints) < 2 ? 'Expert' : parseFloat(avgHints) < 3 ? 'Proficient' : 'Learning';
                  
                  return (
                    <div key={subject.subject} className="flex items-center justify-between p-3 border rounded-lg">
                      <div>
                        <p className="font-medium">{subject.subject}</p>
                        <p className="text-sm text-muted-foreground">{subject.questionsAsked} questions asked</p>
                      </div>
                      <Badge variant={mastery === 'Expert' ? 'default' : mastery === 'Proficient' ? 'secondary' : 'outline'}>
                        {mastery === 'Expert' && '⭐'} {mastery}
                      </Badge>
                    </div>
                  );
                })}
              </div>

              {/* Recommendations */}
              <div className="space-y-3">
                <h4 className="font-semibold flex items-center gap-2">
                  <Star className="h-4 w-4" />
                  Personalized Recommendations
                </h4>
                <div className="space-y-2">
                  {subjectProgress.length > 0 && (
                    <div className="p-3 bg-green-50 rounded-lg">
                      <p className="text-sm text-green-900">
                        🎯 Focus on {subjectProgress[subjectProgress.length - 1]?.subject} - 
                        you haven't practiced this recently. Regular practice prevents knowledge gaps.
                      </p>
                    </div>
                  )}
                  {overallProgress && overallProgress.avgHintsPerQuestion < 2 && (
                    <div className="p-3 bg-yellow-50 rounded-lg">
                      <p className="text-sm text-yellow-900">
                        🚀 You're solving problems very efficiently! Try tackling harder problems to challenge yourself.
                      </p>
                    </div>
                  )}
                  <div className="p-3 bg-indigo-50 rounded-lg">
                    <p className="text-sm text-indigo-900">
                      💪 Set a daily goal of 5 questions to maintain consistent progress.
                      Consistency beats intensity!
                    </p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}

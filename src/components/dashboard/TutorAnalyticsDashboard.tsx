import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { DateRangeFilter } from "./DateRangeFilter";
import { 
  GraduationCap, 
  Clock, 
  MessageSquare, 
  TrendingUp,
  RefreshCw,
  BookOpen,
  Target,
  Award
} from "lucide-react";
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";
import { BarChart, Bar, XAxis, YAxis, ResponsiveContainer, Tooltip, Cell } from "recharts";
import { startOfDay, endOfDay, subDays } from "date-fns";

interface TutorMetrics {
  totalSessions: number;
  completedSessions: number;
  avgSessionDuration: number;
  totalQuestions: number;
  subjectDistribution: Array<{ subject: string; count: number; avgDuration: number }>;
  topTopics: Array<{ topic: string; subject: string; count: number }>;
  completionRate: number;
  sessionsToday: number;
  sessionsThisWeek: number;
}

const SUBJECT_COLORS = [
  "#3b82f6", "#22c55e", "#eab308", "#ef4444", "#8b5cf6",
  "#ec4899", "#14b8a6", "#f97316", "#6366f1", "#84cc16"
];

export const TutorAnalyticsDashboard = () => {
  const [dateFrom, setDateFrom] = useState<Date>(startOfDay(subDays(new Date(), 30)));
  const [dateTo, setDateTo] = useState<Date>(endOfDay(new Date()));
  const [metrics, setMetrics] = useState<TutorMetrics>({
    totalSessions: 0,
    completedSessions: 0,
    avgSessionDuration: 0,
    totalQuestions: 0,
    subjectDistribution: [],
    topTopics: [],
    completionRate: 0,
    sessionsToday: 0,
    sessionsThisWeek: 0
  });
  const [loading, setLoading] = useState(true);

  const fetchTutorMetrics = async () => {
    setLoading(true);
    try {
      const now = new Date();
      const todayStart = startOfDay(now);
      const weekStart = subDays(now, 7);

      // Fetch teaching sessions for selected range
      const { data: sessions } = await supabase
        .from("teaching_sessions")
        .select("id, subject, topic, started_at, completed_at, session_duration_minutes")
        .gte("started_at", dateFrom.toISOString())
        .lte("started_at", dateTo.toISOString())
        .order("started_at", { ascending: false });

      // Fetch questions count
      const { count: questionsCount } = await supabase
        .from("questions")
        .select("*", { count: "exact", head: true });

      if (!sessions) {
        setLoading(false);
        return;
      }

      // Calculate metrics
      const completedSessions = sessions.filter(s => s.completed_at);
      const sessionsToday = sessions.filter(s => new Date(s.started_at) >= todayStart);
      const sessionsThisWeek = sessions.filter(s => new Date(s.started_at) >= weekStart);

      // Calculate average duration
      const durationsArray = completedSessions
        .filter(s => s.session_duration_minutes)
        .map(s => s.session_duration_minutes || 0);
      const avgDuration = durationsArray.length > 0
        ? durationsArray.reduce((a, b) => a + b, 0) / durationsArray.length
        : 0;

      // Subject distribution
      const subjectMap: Record<string, { count: number; durations: number[] }> = {};
      sessions.forEach(session => {
        const subject = session.subject || "Unknown";
        if (!subjectMap[subject]) {
          subjectMap[subject] = { count: 0, durations: [] };
        }
        subjectMap[subject].count++;
        if (session.session_duration_minutes) {
          subjectMap[subject].durations.push(session.session_duration_minutes);
        }
      });

      const subjectDistribution = Object.entries(subjectMap)
        .map(([subject, data]) => ({
          subject,
          count: data.count,
          avgDuration: data.durations.length > 0
            ? data.durations.reduce((a, b) => a + b, 0) / data.durations.length
            : 0
        }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 10);

      // Top topics
      const topicMap: Record<string, { count: number; subject: string }> = {};
      sessions.forEach(session => {
        if (session.topic) {
          const key = `${session.subject}-${session.topic}`;
          if (!topicMap[key]) {
            topicMap[key] = { count: 0, subject: session.subject || "Unknown" };
          }
          topicMap[key].count++;
        }
      });

      const topTopics = Object.entries(topicMap)
        .map(([key, data]) => ({
          topic: key.split("-").slice(1).join("-"),
          subject: data.subject,
          count: data.count
        }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 10);

      setMetrics({
        totalSessions: sessions.length,
        completedSessions: completedSessions.length,
        avgSessionDuration: avgDuration,
        totalQuestions: questionsCount || 0,
        subjectDistribution,
        topTopics,
        completionRate: sessions.length > 0 ? (completedSessions.length / sessions.length) * 100 : 0,
        sessionsToday: sessionsToday.length,
        sessionsThisWeek: sessionsThisWeek.length
      });
    } catch (error) {
      console.error("Error fetching tutor metrics:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTutorMetrics();
    const interval = setInterval(fetchTutorMetrics, 60000);
    return () => clearInterval(interval);
  }, [dateFrom, dateTo]);

  const chartConfig = {
    sessions: {
      label: "Sessions",
      color: "hsl(var(--primary))"
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold">Tutor Analytics</h2>
            <p className="text-muted-foreground">AI tutor performance and usage patterns</p>
          </div>
          <Button variant="outline" size="sm" onClick={fetchTutorMetrics} disabled={loading}>
            <RefreshCw className={`h-4 w-4 mr-2 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </Button>
        </div>
        <DateRangeFilter
          dateFrom={dateFrom}
          dateTo={dateTo}
          onDateFromChange={setDateFrom}
          onDateToChange={setDateTo}
        />
      </div>

      {/* Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Sessions</CardTitle>
            <GraduationCap className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{metrics.totalSessions}</div>
            <p className="text-xs text-muted-foreground">
              {metrics.sessionsToday} today, {metrics.sessionsThisWeek} this week
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Avg. Duration</CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{metrics.avgSessionDuration.toFixed(1)} min</div>
            <p className="text-xs text-muted-foreground">Per completed session</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Questions</CardTitle>
            <MessageSquare className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{metrics.totalQuestions.toLocaleString()}</div>
            <p className="text-xs text-muted-foreground">Asked across all sessions</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Completion Rate</CardTitle>
            <Target className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{metrics.completionRate.toFixed(1)}%</div>
            <p className="text-xs text-muted-foreground">
              {metrics.completedSessions} of {metrics.totalSessions} completed
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Subject Distribution Chart */}
      <Card>
        <CardHeader>
          <CardTitle>Subject Usage Distribution</CardTitle>
          <CardDescription>Top 10 most used subjects by session count</CardDescription>
        </CardHeader>
        <CardContent>
          {metrics.subjectDistribution.length > 0 ? (
            <div className="h-[300px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart 
                  data={metrics.subjectDistribution} 
                  layout="vertical"
                  margin={{ top: 5, right: 30, left: 100, bottom: 5 }}
                >
                  <XAxis type="number" />
                  <YAxis 
                    type="category" 
                    dataKey="subject" 
                    width={90}
                    tick={{ fontSize: 12 }}
                  />
                  <Tooltip 
                    content={({ active, payload }) => {
                      if (active && payload && payload.length) {
                        const data = payload[0].payload;
                        return (
                          <div className="bg-popover border rounded-lg p-3 shadow-lg">
                            <p className="font-semibold">{data.subject}</p>
                            <p className="text-sm">Sessions: {data.count}</p>
                            <p className="text-sm">Avg. Duration: {data.avgDuration.toFixed(1)} min</p>
                          </div>
                        );
                      }
                      return null;
                    }}
                  />
                  <Bar dataKey="count" radius={[0, 4, 4, 0]}>
                    {metrics.subjectDistribution.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={SUBJECT_COLORS[index % SUBJECT_COLORS.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="text-center text-muted-foreground py-8">
              <BookOpen className="h-8 w-8 mx-auto mb-2 opacity-50" />
              <p>No session data available</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Subject Details & Top Topics */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Subject Performance</CardTitle>
            <CardDescription>Average session duration by subject</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {metrics.subjectDistribution.slice(0, 8).map((subject, index) => (
                <div key={subject.subject} className="space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div 
                        className="w-3 h-3 rounded-full" 
                        style={{ backgroundColor: SUBJECT_COLORS[index % SUBJECT_COLORS.length] }}
                      />
                      <span className="text-sm font-medium">{subject.subject}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant="secondary">{subject.count} sessions</Badge>
                      <span className="text-xs text-muted-foreground">
                        ~{subject.avgDuration.toFixed(0)} min avg
                      </span>
                    </div>
                  </div>
                  <Progress 
                    value={(subject.count / (metrics.subjectDistribution[0]?.count || 1)) * 100} 
                    className="h-2"
                  />
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Top Topics</CardTitle>
            <CardDescription>Most frequently studied topics</CardDescription>
          </CardHeader>
          <CardContent>
            {metrics.topTopics.length > 0 ? (
              <div className="space-y-3">
                {metrics.topTopics.map((topic, index) => (
                  <div 
                    key={`${topic.subject}-${topic.topic}`}
                    className="flex items-center justify-between p-3 border rounded-lg"
                  >
                    <div className="flex items-center gap-3">
                      <div className="flex items-center justify-center w-8 h-8 rounded-full bg-primary/10 text-primary font-bold text-sm">
                        {index + 1}
                      </div>
                      <div>
                        <p className="font-medium text-sm truncate max-w-[200px]">{topic.topic}</p>
                        <p className="text-xs text-muted-foreground">{topic.subject}</p>
                      </div>
                    </div>
                    <Badge variant="outline">{topic.count} sessions</Badge>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center text-muted-foreground py-8">
                <Award className="h-8 w-8 mx-auto mb-2 opacity-50" />
                <p>No topic data available</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Session Trends (Simplified) */}
      <Card>
        <CardHeader>
          <CardTitle>Quick Stats</CardTitle>
          <CardDescription>Platform activity summary</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="text-center p-4 border rounded-lg">
              <p className="text-3xl font-bold text-primary">{metrics.sessionsToday}</p>
              <p className="text-sm text-muted-foreground">Sessions Today</p>
            </div>
            <div className="text-center p-4 border rounded-lg">
              <p className="text-3xl font-bold text-green-600">{metrics.sessionsThisWeek}</p>
              <p className="text-sm text-muted-foreground">Sessions This Week</p>
            </div>
            <div className="text-center p-4 border rounded-lg">
              <p className="text-3xl font-bold text-blue-600">{metrics.subjectDistribution.length}</p>
              <p className="text-sm text-muted-foreground">Active Subjects</p>
            </div>
            <div className="text-center p-4 border rounded-lg">
              <p className="text-3xl font-bold text-purple-600">{metrics.topTopics.length}</p>
              <p className="text-sm text-muted-foreground">Unique Topics</p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

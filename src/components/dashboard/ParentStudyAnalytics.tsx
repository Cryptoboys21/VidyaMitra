import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { supabase } from "@/integrations/supabase/client";
import { BookOpen, Clock, HelpCircle, MessageSquare, BarChart3 } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Legend, LineChart, Line } from "recharts";

interface ParentStudyAnalyticsProps {
  studentId: string;
  studentName: string;
}

interface SubjectBreakdown {
  subject: string;
  questions: number;
  hints: number;
  timeMinutes: number;
}

interface DailyData {
  date: string;
  label: string;
  questions: number;
  hints: number;
  timeMinutes: number;
  subjects: Map<string, SubjectBreakdown>;
}

type Period = "daily" | "weekly" | "monthly";

export function ParentStudyAnalytics({ studentId, studentName }: ParentStudyAnalyticsProps) {
  const [period, setPeriod] = useState<Period>("weekly");
  const [loading, setLoading] = useState(true);
  const [subjectBreakdown, setSubjectBreakdown] = useState<SubjectBreakdown[]>([]);
  const [dailyTrend, setDailyTrend] = useState<{ date: string; questions: number; timeMinutes: number }[]>([]);
  const [totals, setTotals] = useState({ questions: 0, hints: 0, timeMinutes: 0, subjects: 0 });

  useEffect(() => {
    loadData();
  }, [studentId, period]);

  const getPeriodStart = (): Date => {
    const now = new Date();
    switch (period) {
      case "daily":
        return new Date(now.getFullYear(), now.getMonth(), now.getDate());
      case "weekly":
        const weekAgo = new Date(now);
        weekAgo.setDate(weekAgo.getDate() - 7);
        return weekAgo;
      case "monthly":
        const monthAgo = new Date(now);
        monthAgo.setDate(monthAgo.getDate() - 30);
        return monthAgo;
    }
  };

  const loadData = async () => {
    setLoading(true);
    try {
      const periodStart = getPeriodStart();

      const [questionsRes, sessionsRes] = await Promise.all([
        supabase
          .from("questions")
          .select("created_at, hints_used, subject")
          .eq("student_id", studentId)
          .gte("created_at", periodStart.toISOString())
          .order("created_at", { ascending: true }),
        supabase
          .from("teaching_sessions")
          .select("created_at, last_interaction_at, subject")
          .eq("student_id", studentId)
          .gte("created_at", periodStart.toISOString()),
      ]);

      const questions = questionsRes.data || [];
      const sessions = sessionsRes.data || [];

      // Subject breakdown
      const subjectMap = new Map<string, SubjectBreakdown>();
      questions.forEach((q) => {
        const subj = q.subject || "Unknown";
        const entry = subjectMap.get(subj) || { subject: subj, questions: 0, hints: 0, timeMinutes: 0 };
        entry.questions++;
        entry.hints += q.hints_used || 0;
        subjectMap.set(subj, entry);
      });

      // Add time from sessions per subject
      sessions.forEach((s) => {
        const subj = s.subject || "Unknown";
        const entry = subjectMap.get(subj) || { subject: subj, questions: 0, hints: 0, timeMinutes: 0 };
        const minutes = s.last_interaction_at
          ? Math.min(Math.round((new Date(s.last_interaction_at).getTime() - new Date(s.created_at).getTime()) / 60000), 120)
          : 5;
        entry.timeMinutes += Math.max(minutes, 0);
        subjectMap.set(subj, entry);
      });

      const subjectArr = Array.from(subjectMap.values()).sort((a, b) => b.questions - a.questions);
      setSubjectBreakdown(subjectArr);

      // Daily trend
      const dailyMap = new Map<string, { date: string; questions: number; timeMinutes: number }>();
      questions.forEach((q) => {
        const date = q.created_at.split("T")[0];
        const entry = dailyMap.get(date) || { date, questions: 0, timeMinutes: 0 };
        entry.questions++;
        dailyMap.set(date, entry);
      });
      sessions.forEach((s) => {
        const date = s.created_at.split("T")[0];
        const entry = dailyMap.get(date) || { date, questions: 0, timeMinutes: 0 };
        const minutes = s.last_interaction_at
          ? Math.min(Math.round((new Date(s.last_interaction_at).getTime() - new Date(s.created_at).getTime()) / 60000), 120)
          : 5;
        entry.timeMinutes += Math.max(minutes, 0);
        dailyMap.set(date, entry);
      });

      const trendArr = Array.from(dailyMap.values()).sort((a, b) => a.date.localeCompare(b.date));
      setDailyTrend(trendArr);

      // Totals
      const totalQuestions = questions.length;
      const totalHints = questions.reduce((s, q) => s + (q.hints_used || 0), 0);
      const totalTime = subjectArr.reduce((s, e) => s + e.timeMinutes, 0);
      setTotals({ questions: totalQuestions, hints: totalHints, timeMinutes: totalTime, subjects: subjectArr.length });
    } catch (err) {
      console.error("Error loading study analytics:", err);
    } finally {
      setLoading(false);
    }
  };

  const formatTime = (minutes: number) => {
    if (minutes < 60) return `${minutes}m`;
    return `${Math.floor(minutes / 60)}h ${minutes % 60}m`;
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-10 w-full" />
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-24" />)}
        </div>
        <Skeleton className="h-64" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Tabs value={period} onValueChange={(v) => setPeriod(v as Period)}>
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="daily">Today</TabsTrigger>
          <TabsTrigger value="weekly">Last 7 Days</TabsTrigger>
          <TabsTrigger value="monthly">Last 30 Days</TabsTrigger>
        </TabsList>
      </Tabs>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-full bg-primary/10">
                <MessageSquare className="h-5 w-5 text-primary" />
              </div>
              <div>
                <p className="text-2xl font-bold">{totals.questions}</p>
                <p className="text-xs text-muted-foreground">Questions Asked</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-full bg-primary/10">
                <Clock className="h-5 w-5 text-primary" />
              </div>
              <div>
                <p className="text-2xl font-bold">{formatTime(totals.timeMinutes)}</p>
                <p className="text-xs text-muted-foreground">Study Time</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-full bg-primary/10">
                <BookOpen className="h-5 w-5 text-primary" />
              </div>
              <div>
                <p className="text-2xl font-bold">{totals.subjects}</p>
                <p className="text-xs text-muted-foreground">Subjects Studied</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-full bg-primary/10">
                <HelpCircle className="h-5 w-5 text-primary" />
              </div>
              <div>
                <p className="text-2xl font-bold">{totals.hints}</p>
                <p className="text-xs text-muted-foreground">Hints Used</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Subject Breakdown Table */}
      {subjectBreakdown.length > 0 ? (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <BarChart3 className="h-5 w-5" />
              Subject-wise Breakdown
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b">
                    <th className="text-left py-2 font-medium text-muted-foreground">Subject</th>
                    <th className="text-right py-2 font-medium text-muted-foreground">Questions</th>
                    <th className="text-right py-2 font-medium text-muted-foreground">Time</th>
                    <th className="text-right py-2 font-medium text-muted-foreground">Hints</th>
                  </tr>
                </thead>
                <tbody>
                  {subjectBreakdown.map((s) => (
                    <tr key={s.subject} className="border-b last:border-0">
                      <td className="py-3 font-medium">{s.subject}</td>
                      <td className="text-right py-3">
                        <Badge variant="secondary">{s.questions}</Badge>
                      </td>
                      <td className="text-right py-3 text-muted-foreground">{formatTime(s.timeMinutes)}</td>
                      <td className="text-right py-3">
                        <Badge variant={s.hints > s.questions * 2 ? "destructive" : "outline"}>{s.hints}</Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="py-12 text-center">
            <BookOpen className="h-12 w-12 mx-auto mb-4 text-muted-foreground/30" />
            <p className="font-medium mb-1">No Study Activity</p>
            <p className="text-sm text-muted-foreground">
              {studentName} hasn't studied during this period yet.
            </p>
          </CardContent>
        </Card>
      )}

      {/* Daily Trend Chart */}
      {dailyTrend.length > 1 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Study Trend</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={dailyTrend}>
                  <CartesianGrid strokeDasharray="3 3" className="opacity-30" />
                  <XAxis
                    dataKey="date"
                    tickFormatter={(d) => new Date(d + "T00:00:00").toLocaleDateString(undefined, { month: "short", day: "numeric" })}
                    fontSize={12}
                  />
                  <YAxis fontSize={12} />
                  <Tooltip
                    labelFormatter={(d) => new Date(d + "T00:00:00").toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" })}
                  />
                  <Legend />
                  <Bar dataKey="questions" name="Questions" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="timeMinutes" name="Time (min)" fill="hsl(var(--primary) / 0.5)" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

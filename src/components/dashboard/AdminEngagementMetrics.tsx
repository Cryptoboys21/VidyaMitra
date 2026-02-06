import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { DateRangeFilter } from "./DateRangeFilter";
import { 
  Users, 
  TrendingUp, 
  Calendar,
  RefreshCw,
  Activity,
  Clock,
  Target,
  BarChart3
} from "lucide-react";
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";
import { LineChart, Line, XAxis, YAxis, ResponsiveContainer, Tooltip, AreaChart, Area } from "recharts";
import { format, subDays, startOfDay, endOfDay, eachDayOfInterval } from "date-fns";

interface EngagementMetrics {
  dau: number;
  wau: number;
  mau: number;
  avgSessionsPerUser: number;
  avgSessionDuration: number;
  totalActiveMinutes: number;
  dailyTrend: Array<{ date: string; sessions: number; users: number; tests: number }>;
  peakHours: Array<{ hour: number; sessions: number }>;
  retentionRate: number;
}

export const AdminEngagementMetrics = () => {
  const [dateFrom, setDateFrom] = useState<Date>(startOfDay(subDays(new Date(), 30)));
  const [dateTo, setDateTo] = useState<Date>(endOfDay(new Date()));
  const [metrics, setMetrics] = useState<EngagementMetrics>({
    dau: 0,
    wau: 0,
    mau: 0,
    avgSessionsPerUser: 0,
    avgSessionDuration: 0,
    totalActiveMinutes: 0,
    dailyTrend: [],
    peakHours: [],
    retentionRate: 0
  });
  const [loading, setLoading] = useState(true);

  const fetchEngagementMetrics = async () => {
    setLoading(true);
    try {
      const now = new Date();
      const rangeStart = dateFrom;
      const rangeEnd = dateTo;

      // Fetch sessions for selected range
      const { data: sessions } = await supabase
        .from("teaching_sessions")
        .select("id, student_id, started_at, completed_at, session_duration_minutes")
        .gte("started_at", rangeStart.toISOString())
        .lte("started_at", rangeEnd.toISOString())
        .order("started_at", { ascending: true });

      // Fetch tests for selected range
      const { data: tests } = await supabase
        .from("mastery_test_sessions")
        .select("id, student_id, created_at, completed_at, status")
        .gte("created_at", rangeStart.toISOString())
        .lte("created_at", rangeEnd.toISOString());

      if (!sessions) {
        setLoading(false);
        return;
      }

      // Calculate DAU/WAU/MAU within range
      const todayStart = startOfDay(now);
      const weekStart = subDays(now, 7);
      const todaySessions = sessions.filter(s => new Date(s.started_at) >= todayStart);
      const weekSessions = sessions.filter(s => new Date(s.started_at) >= weekStart);
      
      const dauUsers = new Set(todaySessions.map(s => s.student_id));
      const wauUsers = new Set(weekSessions.map(s => s.student_id));
      const mauUsers = new Set(sessions.map(s => s.student_id));

      // Calculate average sessions per user
      const userSessionCounts: Record<string, number> = {};
      sessions.forEach(s => {
        if (s.student_id) {
          userSessionCounts[s.student_id] = (userSessionCounts[s.student_id] || 0) + 1;
        }
      });
      const avgSessionsPerUser = Object.keys(userSessionCounts).length > 0
        ? Object.values(userSessionCounts).reduce((a, b) => a + b, 0) / Object.keys(userSessionCounts).length
        : 0;

      // Calculate average duration
      const completedSessions = sessions.filter(s => s.session_duration_minutes);
      const avgDuration = completedSessions.length > 0
        ? completedSessions.reduce((sum, s) => sum + (s.session_duration_minutes || 0), 0) / completedSessions.length
        : 0;

      // Total active minutes
      const totalActiveMinutes = completedSessions.reduce((sum, s) => sum + (s.session_duration_minutes || 0), 0);

      // Daily trend for the selected range
      const dailyTrend: Array<{ date: string; sessions: number; users: number; tests: number }> = [];
      const days = eachDayOfInterval({ start: rangeStart, end: rangeEnd > now ? now : rangeEnd });
      const displayDays = days.slice(-14); // Show max 14 days in chart
      
      displayDays.forEach(date => {
        const dayStart = startOfDay(date);
        const dayEnd = endOfDay(date);
        
        const daySessions = sessions.filter(s => {
          const sessionDate = new Date(s.started_at);
          return sessionDate >= dayStart && sessionDate <= dayEnd;
        });

        const dayTests = tests?.filter(t => {
          const testDate = new Date(t.created_at);
          return testDate >= dayStart && testDate <= dayEnd && t.status === "completed";
        }) || [];

        const dayUsers = new Set(daySessions.map(s => s.student_id));

        dailyTrend.push({
          date: format(date, "MMM d"),
          sessions: daySessions.length,
          users: dayUsers.size,
          tests: dayTests.length
        });
      });

      // Peak hours analysis
      const hourCounts: Record<number, number> = {};
      sessions.forEach(s => {
        const hour = new Date(s.started_at).getHours();
        hourCounts[hour] = (hourCounts[hour] || 0) + 1;
      });

      const peakHours = Object.entries(hourCounts)
        .map(([hour, sessions]) => ({ hour: parseInt(hour), sessions }))
        .sort((a, b) => a.hour - b.hour);

      // Retention rate (simplified: users who returned within 7 days)
      const firstSessionUsers: Record<string, Date> = {};
      const returnedUsers = new Set<string>();
      
      sessions.forEach(s => {
        if (!s.student_id) return;
        if (!firstSessionUsers[s.student_id]) {
          firstSessionUsers[s.student_id] = new Date(s.started_at);
        } else {
          const firstSession = firstSessionUsers[s.student_id];
          const currentSession = new Date(s.started_at);
          const daysDiff = (currentSession.getTime() - firstSession.getTime()) / (1000 * 60 * 60 * 24);
          if (daysDiff >= 1 && daysDiff <= 7) {
            returnedUsers.add(s.student_id);
          }
        }
      });

      const totalFirstTimeUsers = Object.keys(firstSessionUsers).length;
      const retentionRate = totalFirstTimeUsers > 0
        ? (returnedUsers.size / totalFirstTimeUsers) * 100
        : 0;

      setMetrics({
        dau: dauUsers.size,
        wau: wauUsers.size,
        mau: mauUsers.size,
        avgSessionsPerUser,
        avgSessionDuration: avgDuration,
        totalActiveMinutes,
        dailyTrend,
        peakHours,
        retentionRate
      });
    } catch (error) {
      console.error("Error fetching engagement metrics:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEngagementMetrics();
    const interval = setInterval(fetchEngagementMetrics, 60000);
    return () => clearInterval(interval);
  }, [dateFrom, dateTo]);

  const formatMinutes = (minutes: number) => {
    if (minutes < 60) return `${minutes.toFixed(0)} min`;
    const hours = Math.floor(minutes / 60);
    const mins = Math.round(minutes % 60);
    return `${hours}h ${mins}m`;
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold">User Engagement</h2>
            <p className="text-muted-foreground">Active users and engagement patterns</p>
          </div>
          <Button variant="outline" size="sm" onClick={fetchEngagementMetrics} disabled={loading}>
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

      {/* Active Users */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Daily Active Users</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">{metrics.dau}</div>
            <p className="text-xs text-muted-foreground">Users active today</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Weekly Active Users</CardTitle>
            <Calendar className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">{metrics.wau}</div>
            <p className="text-xs text-muted-foreground">Users active this week</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Monthly Active Users</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">{metrics.mau}</div>
            <p className="text-xs text-muted-foreground">Users active this month</p>
          </CardContent>
        </Card>
      </div>

      {/* Engagement Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Avg Sessions/User</CardTitle>
            <Activity className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{metrics.avgSessionsPerUser.toFixed(1)}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Avg Session Duration</CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatMinutes(metrics.avgSessionDuration)}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Learning Time</CardTitle>
            <BarChart3 className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatMinutes(metrics.totalActiveMinutes)}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">7-Day Retention</CardTitle>
            <Target className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{metrics.retentionRate.toFixed(1)}%</div>
          </CardContent>
        </Card>
      </div>

      {/* Daily Trend Chart */}
      <Card>
        <CardHeader>
          <CardTitle>7-Day Activity Trend</CardTitle>
          <CardDescription>Sessions, unique users, and completed tests per day</CardDescription>
        </CardHeader>
        <CardContent>
          {metrics.dailyTrend.length > 0 ? (
            <div className="h-[300px]">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={metrics.dailyTrend}>
                  <defs>
                    <linearGradient id="colorSessions" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                    </linearGradient>
                    <linearGradient id="colorUsers" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#22c55e" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="#22c55e" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <XAxis dataKey="date" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 12 }} />
                  <Tooltip 
                    content={({ active, payload, label }) => {
                      if (active && payload && payload.length) {
                        return (
                          <div className="bg-popover border rounded-lg p-3 shadow-lg">
                            <p className="font-semibold">{label}</p>
                            <p className="text-sm text-blue-600">Sessions: {payload[0]?.value ?? 0}</p>
                            <p className="text-sm text-green-600">Users: {payload[1]?.value ?? 0}</p>
                            <p className="text-sm text-purple-600">Tests: {payload[2]?.value ?? 0}</p>
                          </div>
                        );
                      }
                      return null;
                    }}
                  />
                  <Area 
                    type="monotone" 
                    dataKey="sessions" 
                    stroke="#3b82f6" 
                    fillOpacity={1} 
                    fill="url(#colorSessions)" 
                  />
                  <Area 
                    type="monotone" 
                    dataKey="users" 
                    stroke="#22c55e" 
                    fillOpacity={1} 
                    fill="url(#colorUsers)" 
                  />
                  <Line type="monotone" dataKey="tests" stroke="#a855f7" strokeWidth={2} dot={false} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="text-center text-muted-foreground py-8">
              <Activity className="h-8 w-8 mx-auto mb-2 opacity-50" />
              <p>No activity data available</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Peak Hours */}
      <Card>
        <CardHeader>
          <CardTitle>Peak Usage Hours</CardTitle>
          <CardDescription>When students are most active (24-hour format)</CardDescription>
        </CardHeader>
        <CardContent>
          {metrics.peakHours.length > 0 ? (
            <div className="h-[200px]">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={metrics.peakHours}>
                  <defs>
                    <linearGradient id="colorPeak" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="#f59e0b" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <XAxis 
                    dataKey="hour" 
                    tick={{ fontSize: 10 }}
                    tickFormatter={(hour) => `${hour}:00`}
                  />
                  <YAxis tick={{ fontSize: 10 }} />
                  <Tooltip 
                    content={({ active, payload }) => {
                      if (active && payload && payload.length) {
                        const data = payload[0].payload;
                        return (
                          <div className="bg-popover border rounded-lg p-2 shadow-lg">
                            <p className="font-semibold">{data.hour}:00 - {data.hour + 1}:00</p>
                            <p className="text-sm">{data.sessions} sessions</p>
                          </div>
                        );
                      }
                      return null;
                    }}
                  />
                  <Area 
                    type="monotone" 
                    dataKey="sessions" 
                    stroke="#f59e0b" 
                    fillOpacity={1} 
                    fill="url(#colorPeak)" 
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="text-center text-muted-foreground py-8">
              <Clock className="h-8 w-8 mx-auto mb-2 opacity-50" />
              <p>No peak hour data available</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

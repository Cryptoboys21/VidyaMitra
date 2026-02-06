import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Button } from "@/components/ui/button";
import { DateRangeFilter } from "./DateRangeFilter";
import { 
  Activity, 
  UserPlus, 
  BookOpen, 
  CheckCircle2, 
  MessageSquare,
  Coins,
  RefreshCw,
  Circle
} from "lucide-react";
import { formatDistanceToNow, startOfDay, endOfDay, subDays } from "date-fns";

interface ActivityEvent {
  id: string;
  type: "signup" | "session_start" | "session_complete" | "test_complete" | "educoin" | "question";
  description: string;
  timestamp: Date;
  metadata?: Record<string, unknown>;
}

export const AdminLiveActivityFeed = () => {
  const [dateFrom, setDateFrom] = useState<Date>(startOfDay(subDays(new Date(), 1)));
  const [dateTo, setDateTo] = useState<Date>(endOfDay(new Date()));
  const [activities, setActivities] = useState<ActivityEvent[]>([]);
  const [isLive, setIsLive] = useState(true);
  const [loading, setLoading] = useState(true);

  const fetchRecentActivity = useCallback(async () => {
    try {
      
      // Fetch recent signups
      const { data: signups } = await supabase
        .from("profiles")
        .select("id, email, full_name, created_at")
        .gte("created_at", dateFrom.toISOString())
        .lte("created_at", dateTo.toISOString())
        .order("created_at", { ascending: false })
        .limit(10);

      const { data: sessions } = await supabase
        .from("teaching_sessions")
        .select("id, subject, topic, started_at, completed_at, student_id")
        .gte("started_at", dateFrom.toISOString())
        .lte("started_at", dateTo.toISOString())
        .order("started_at", { ascending: false })
        .limit(20);

      const { data: tests } = await supabase
        .from("mastery_test_sessions")
        .select("id, subject, topic, score, status, completed_at, created_at")
        .gte("created_at", dateFrom.toISOString())
        .lte("created_at", dateTo.toISOString())
        .order("created_at", { ascending: false })
        .limit(10);

      const { data: educoins } = await supabase
        .from("educoin_transactions")
        .select("id, amount, source_type, description, created_at")
        .gte("created_at", dateFrom.toISOString())
        .lte("created_at", dateTo.toISOString())
        .order("created_at", { ascending: false })
        .limit(10);

      // Combine and sort all activities
      const allActivities: ActivityEvent[] = [];

      signups?.forEach(signup => {
        allActivities.push({
          id: `signup-${signup.id}`,
          type: "signup",
          description: `New student signup: ${signup.email || "Unknown"}`,
          timestamp: new Date(signup.created_at),
          metadata: { name: signup.full_name }
        });
      });

      sessions?.forEach(session => {
        if (session.completed_at) {
          allActivities.push({
            id: `session-complete-${session.id}`,
            type: "session_complete",
            description: `${session.subject || "Learning"} session completed${session.topic ? `: ${session.topic}` : ""}`,
            timestamp: new Date(session.completed_at),
            metadata: { subject: session.subject }
          });
        } else {
          allActivities.push({
            id: `session-start-${session.id}`,
            type: "session_start",
            description: `${session.subject || "Learning"} session started${session.topic ? `: ${session.topic}` : ""}`,
            timestamp: new Date(session.started_at),
            metadata: { subject: session.subject }
          });
        }
      });

      tests?.forEach(test => {
        if (test.status === "completed" && test.completed_at) {
          const passed = (test.score || 0) >= 70;
          allActivities.push({
            id: `test-${test.id}`,
            type: "test_complete",
            description: `Mastery test ${passed ? "passed" : "failed"} (${test.score?.toFixed(0) || 0}%) - ${test.subject || "Unknown"}${test.topic ? `: ${test.topic}` : ""}`,
            timestamp: new Date(test.completed_at),
            metadata: { score: test.score, passed }
          });
        }
      });

      educoins?.forEach(tx => {
        if (tx.amount > 0) {
          allActivities.push({
            id: `educoin-${tx.id}`,
            type: "educoin",
            description: `EduCoins earned: +${tx.amount} (${tx.source_type})`,
            timestamp: new Date(tx.created_at),
            metadata: { amount: tx.amount }
          });
        }
      });

      // Sort by timestamp descending
      allActivities.sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());
      
      setActivities(allActivities.slice(0, 50));
    } catch (error) {
      console.error("Error fetching activity:", error);
    } finally {
      setLoading(false);
    }
  }, [dateFrom, dateTo]);

  useEffect(() => {
    fetchRecentActivity();
    
    if (!isLive) return;

    // Set up realtime subscriptions
    const profilesChannel = supabase
      .channel("admin-profiles-realtime")
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "profiles" },
        (payload) => {
          const newSignup: ActivityEvent = {
            id: `signup-${payload.new.id}-${Date.now()}`,
            type: "signup",
            description: `New student signup: ${payload.new.email || "Unknown"}`,
            timestamp: new Date(),
            metadata: { name: payload.new.full_name }
          };
          setActivities(prev => [newSignup, ...prev].slice(0, 50));
        }
      )
      .subscribe();

    const sessionsChannel = supabase
      .channel("admin-sessions-realtime")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "teaching_sessions" },
        (payload) => {
          if (payload.eventType === "INSERT") {
            const newSession: ActivityEvent = {
              id: `session-start-${payload.new.id}-${Date.now()}`,
              type: "session_start",
              description: `${payload.new.subject || "Learning"} session started`,
              timestamp: new Date(),
              metadata: { subject: payload.new.subject }
            };
            setActivities(prev => [newSession, ...prev].slice(0, 50));
          } else if (payload.eventType === "UPDATE" && payload.new.completed_at && !payload.old?.completed_at) {
            const completedSession: ActivityEvent = {
              id: `session-complete-${payload.new.id}-${Date.now()}`,
              type: "session_complete",
              description: `${payload.new.subject || "Learning"} session completed`,
              timestamp: new Date(),
              metadata: { subject: payload.new.subject }
            };
            setActivities(prev => [completedSession, ...prev].slice(0, 50));
          }
        }
      )
      .subscribe();

    const testsChannel = supabase
      .channel("admin-tests-realtime")
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "mastery_test_sessions" },
        (payload) => {
          if (payload.new.status === "completed" && payload.old?.status !== "completed") {
            const passed = (payload.new.score || 0) >= 70;
            const completedTest: ActivityEvent = {
              id: `test-${payload.new.id}-${Date.now()}`,
              type: "test_complete",
              description: `Mastery test ${passed ? "passed" : "failed"} (${payload.new.score?.toFixed(0) || 0}%)`,
              timestamp: new Date(),
              metadata: { score: payload.new.score, passed }
            };
            setActivities(prev => [completedTest, ...prev].slice(0, 50));
          }
        }
      )
      .subscribe();

    const interval = setInterval(fetchRecentActivity, 30000); // Refresh every 30 seconds

    return () => {
      supabase.removeChannel(profilesChannel);
      supabase.removeChannel(sessionsChannel);
      supabase.removeChannel(testsChannel);
      clearInterval(interval);
    };
  }, [isLive, fetchRecentActivity]);

  const getActivityIcon = (type: ActivityEvent["type"]) => {
    switch (type) {
      case "signup":
        return <UserPlus className="h-4 w-4 text-green-600" />;
      case "session_start":
        return <BookOpen className="h-4 w-4 text-blue-600" />;
      case "session_complete":
        return <CheckCircle2 className="h-4 w-4 text-purple-600" />;
      case "test_complete":
        return <CheckCircle2 className="h-4 w-4 text-orange-600" />;
      case "educoin":
        return <Coins className="h-4 w-4 text-yellow-600" />;
      case "question":
        return <MessageSquare className="h-4 w-4 text-cyan-600" />;
      default:
        return <Activity className="h-4 w-4" />;
    }
  };

  const getActivityBadgeColor = (type: ActivityEvent["type"]) => {
    switch (type) {
      case "signup": return "bg-green-100 text-green-800";
      case "session_start": return "bg-blue-100 text-blue-800";
      case "session_complete": return "bg-purple-100 text-purple-800";
      case "test_complete": return "bg-orange-100 text-orange-800";
      case "educoin": return "bg-yellow-100 text-yellow-800";
      default: return "bg-gray-100 text-gray-800";
    }
  };

  return (
    <Card className="h-full">
      <CardHeader className="flex flex-col space-y-4 pb-4">
        <div className="flex flex-row items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Circle className={`h-3 w-3 ${isLive ? "fill-green-500 text-green-500 animate-pulse" : "fill-gray-400 text-gray-400"}`} />
              Live Activity Feed
            </CardTitle>
            <CardDescription>Platform activity for selected range</CardDescription>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={() => setIsLive(!isLive)}>
              {isLive ? "Pause" : "Resume"}
            </Button>
            <Button variant="outline" size="sm" onClick={fetchRecentActivity} disabled={loading}>
              <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
            </Button>
          </div>
        </div>
        <DateRangeFilter
          dateFrom={dateFrom}
          dateTo={dateTo}
          onDateFromChange={setDateFrom}
          onDateToChange={setDateTo}
        />
      </CardHeader>
      <CardContent>
        <ScrollArea className="h-[400px] pr-4">
          {activities.length === 0 ? (
            <div className="text-center text-muted-foreground py-8">
              <Activity className="h-8 w-8 mx-auto mb-2 opacity-50" />
              <p>No recent activity</p>
              <p className="text-sm">Activity will appear here as it happens</p>
            </div>
          ) : (
            <div className="space-y-3">
              {activities.map((activity) => (
                <div
                  key={activity.id}
                  className="flex items-start gap-3 p-3 rounded-lg border bg-card hover:bg-accent/50 transition-colors"
                >
                  <div className="mt-0.5">{getActivityIcon(activity.type)}</div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">{activity.description}</p>
                    <p className="text-xs text-muted-foreground">
                      {formatDistanceToNow(activity.timestamp, { addSuffix: true })}
                    </p>
                  </div>
                  <Badge variant="secondary" className={`text-xs shrink-0 ${getActivityBadgeColor(activity.type)}`}>
                    {activity.type.replace("_", " ")}
                  </Badge>
                </div>
              ))}
            </div>
          )}
        </ScrollArea>
      </CardContent>
    </Card>
  );
};

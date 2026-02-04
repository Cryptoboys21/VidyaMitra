import { useState, useEffect } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import {
  ArrowRight,
  BookOpen,
  MessageSquare,
  Target,
  TrendingUp,
  Clock,
  Flame,
} from "lucide-react";

interface DashboardHomeProps {
  profile: any;
  onNavigate: (view: string) => void;
}

export function DashboardHome({ profile, onNavigate }: DashboardHomeProps) {
  const [streak, setStreak] = useState(0);
  const [todayMinutes, setTodayMinutes] = useState(0);
  const [weeklyProgress, setWeeklyProgress] = useState(0);
  const [recentSubject, setRecentSubject] = useState<string | null>(null);

  useEffect(() => {
    loadDashboardData();
  }, [profile.id]);

  const loadDashboardData = async () => {
    try {
      // Get recent subject from questions
      const { data: recentQuestion } = await supabase
        .from("questions")
        .select("subject")
        .eq("student_id", profile.id)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();

      if (recentQuestion) {
        setRecentSubject(recentQuestion.subject);
      }

      // Get weekly progress (questions answered)
      const weekAgo = new Date();
      weekAgo.setDate(weekAgo.getDate() - 7);
      const { count } = await supabase
        .from("questions")
        .select("id", { count: "exact", head: true })
        .eq("student_id", profile.id)
        .gte("created_at", weekAgo.toISOString());

      setWeeklyProgress(count || 0);

      // Estimate study time based on questions (approx 5 min per question)
      const today = new Date().toISOString().split("T")[0];
      const { count: todayCount } = await supabase
        .from("questions")
        .select("id", { count: "exact", head: true })
        .eq("student_id", profile.id)
        .gte("created_at", today);
      
      setTodayMinutes((todayCount || 0) * 5);

      // Get streak from consecutive days with questions
      const { data: recentDays } = await supabase
        .from("questions")
        .select("created_at")
        .eq("student_id", profile.id)
        .order("created_at", { ascending: false })
        .limit(30);

      if (recentDays && recentDays.length > 0) {
        // Calculate streak
        let currentStreak = 0;
        const uniqueDays = new Set(
          recentDays.map((q) => q.created_at.split("T")[0])
        );
        const sortedDays = Array.from(uniqueDays).sort().reverse();
        
        const todayStr = new Date().toISOString().split("T")[0];
        const yesterdayStr = new Date(Date.now() - 86400000).toISOString().split("T")[0];
        
        if (sortedDays[0] === todayStr || sortedDays[0] === yesterdayStr) {
          currentStreak = 1;
          for (let i = 1; i < sortedDays.length; i++) {
            const prevDate = new Date(sortedDays[i - 1]);
            const currDate = new Date(sortedDays[i]);
            const diffDays = Math.round((prevDate.getTime() - currDate.getTime()) / 86400000);
            if (diffDays === 1) {
              currentStreak++;
            } else {
              break;
            }
          }
        }
        setStreak(currentStreak);
      }
    } catch (error) {
      console.error("Error loading dashboard data:", error);
    }
  };

  const greeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return "Good morning";
    if (hour < 17) return "Good afternoon";
    return "Good evening";
  };

  const quickActions = [
    {
      label: "Ask a Question",
      icon: MessageSquare,
      action: () => onNavigate("learn"),
      primary: true,
    },
    {
      label: "View Roadmap",
      icon: Target,
      action: () => onNavigate("roadmap"),
    },
    {
      label: "Check Progress",
      icon: TrendingUp,
      action: () => onNavigate("progress"),
    },
  ];

  return (
    <div className="space-y-8">
      {/* Welcome Section */}
      <div>
        <h1 className="text-2xl md:text-3xl font-bold">
          {greeting()}, {profile.full_name?.split(" ")[0] || "Student"}! 👋
        </h1>
        <p className="text-muted-foreground mt-1">
          {streak > 0
            ? `You're on a ${streak}-day learning streak. Keep it up!`
            : "Ready to start learning today?"}
        </p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card className="p-4">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-accent/10">
              <Flame className="h-5 w-5 text-accent" />
            </div>
            <div>
              <p className="text-2xl font-bold">{streak}</p>
              <p className="text-xs text-muted-foreground">Day Streak</p>
            </div>
          </div>
        </Card>

        <Card className="p-4">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-primary/10">
              <Clock className="h-5 w-5 text-primary" />
            </div>
            <div>
              <p className="text-2xl font-bold">{todayMinutes}</p>
              <p className="text-xs text-muted-foreground">Minutes Today</p>
            </div>
          </div>
        </Card>

        <Card className="p-4">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-success/10">
              <TrendingUp className="h-5 w-5 text-success" />
            </div>
            <div>
              <p className="text-2xl font-bold">{weeklyProgress}</p>
              <p className="text-xs text-muted-foreground">This Week</p>
            </div>
          </div>
        </Card>

        <Card className="p-4">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-secondary shrink-0">
              <BookOpen className="h-5 w-5 text-secondary-foreground" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="font-semibold truncate" title={recentSubject || undefined}>
                {recentSubject || "—"}
              </p>
              <p className="text-xs text-muted-foreground">Last Subject</p>
            </div>
          </div>
        </Card>
      </div>

      {/* Today's Focus */}
      <Card className="p-6">
        <h2 className="text-lg font-semibold mb-4">Today's Focus</h2>
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <p className="text-muted-foreground">
              {recentSubject
                ? `Continue where you left off in ${recentSubject}`
                : "Start a new learning session"}
            </p>
          </div>
          <Button onClick={() => onNavigate("learn")} className="group">
            Start Learning
            <ArrowRight className="ml-2 h-4 w-4 group-hover:translate-x-1 transition-transform" />
          </Button>
        </div>
      </Card>

      {/* Quick Actions */}
      <div>
        <h2 className="text-lg font-semibold mb-4">Quick Actions</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {quickActions.map((action) => {
            const Icon = action.icon;
            return (
              <button
                key={action.label}
                onClick={action.action}
                className={`quick-action ${
                  action.primary ? "border-primary/30 bg-primary/5" : ""
                }`}
              >
                <Icon
                  className={`h-6 w-6 ${
                    action.primary ? "text-primary" : "text-muted-foreground"
                  }`}
                />
                <span className="text-sm font-medium">{action.label}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { supabase } from "@/integrations/supabase/client";
import { Brain, Sparkles, Target, TrendingUp, Lightbulb, AlertCircle, Activity, Clock, MessageSquare, BookOpen } from "lucide-react";
import { RadarChart, Radar, PolarGrid, PolarAngleAxis, PolarRadiusAxis, ResponsiveContainer, Tooltip } from "recharts";

interface ParentDNAInsightsProps {
  studentId: string;
  studentName: string;
}

const PATTERN_LABELS: Record<string, string> = {
  fast_pacing: "Prefers Fast-Paced Learning",
  slow_pacing: "Prefers Slow, Detailed Learning",
  visual_diagram: "Visual/Diagram Learner",
  text_preference: "Text-Based Learner",
  example_driven: "Learns Best Through Examples",
  careless_calc: "Prone to Calculation Errors",
  conceptual_errors: "Struggles with Core Concepts",
  sign_errors: "Makes Sign/Direction Errors",
  unit_confusion: "Unit Conversion Difficulties",
  incomplete_steps: "Skips Steps in Solutions",
  underconfidence: "Tends to Underestimate Abilities",
  overconfidence: "May Overestimate Understanding",
  test_anxiety: "Shows Test Anxiety Patterns",
  curiosity_driven: "Naturally Curious Learner",
  persistence: "High Persistence in Problem Solving",
  gives_up_quickly: "Gets Discouraged Easily",
  evening_peak: "Most Productive in Evening",
  morning_peak: "Most Productive in Morning",
  short_sessions: "Prefers Short Study Sessions",
  long_sessions: "Prefers Extended Study Sessions",
  hint_dependent: "Relies Heavily on Hints",
  independent: "Self-Directed Learner",
  reflective: "Takes Time to Reflect on Answers",
  impulsive: "Tends to Answer Quickly",
  metacognitive_awareness: "Good Self-Assessment Skills",
  revision_oriented: "Reviews and Revises Work",
  steady_improver: "Shows Steady Improvement",
  plateau_risk: "May Hit Learning Plateaus",
  rapid_mastery: "Achieves Quick Mastery",
  needs_repetition: "Benefits from Repetition",
};

const CATEGORY_LABELS: Record<string, string> = {
  cognitive: "Cognitive Style",
  error_mastery: "Error Mastery",
  behavioral: "Learning Behavior",
  affective: "Emotional Patterns",
  meta_cognitive: "Self-Awareness",
  performance: "Performance",
};

const CATEGORY_COLORS: Record<string, string> = {
  cognitive: "text-blue-600",
  error_mastery: "text-red-600",
  behavioral: "text-green-600",
  affective: "text-purple-600",
  meta_cognitive: "text-amber-600",
  performance: "text-cyan-600",
};

const CATEGORY_ICONS: Record<string, React.ReactNode> = {
  cognitive: <Brain className="h-4 w-4" />,
  error_mastery: <Target className="h-4 w-4" />,
  behavioral: <TrendingUp className="h-4 w-4" />,
  affective: <Sparkles className="h-4 w-4" />,
  meta_cognitive: <Lightbulb className="h-4 w-4" />,
  performance: <AlertCircle className="h-4 w-4" />,
};

interface PatternEntry {
  name: string;
  confidence: number;
  category: string;
}

export function ParentDNAInsights({ studentId, studentName }: ParentDNAInsightsProps) {
  const [loading, setLoading] = useState(true);
  const [topPatterns, setTopPatterns] = useState<PatternEntry[]>([]);
  const [radarData, setRadarData] = useState<{ category: string; value: number }[]>([]);
  const [stats, setStats] = useState({ interactions: 0, sessions: 0, studyMinutes: 0, lastUpdated: "" });
  const [hasData, setHasData] = useState(false);

  useEffect(() => {
    loadDNA();
  }, [studentId]);

  const loadDNA = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from("student_learning_dna")
        .select("*")
        .eq("student_id", studentId)
        .maybeSingle();

      if (error) throw error;
      if (!data || (data.total_interactions || 0) < 5) {
        setHasData(false);
        setLoading(false);
        return;
      }

      setHasData(true);

      // Extract top 5 patterns from the stored top_5_patterns field
      const top5Raw = data.top_5_patterns as any[];
      if (top5Raw && Array.isArray(top5Raw)) {
        setTopPatterns(
          top5Raw.map((p: any) => ({
            name: p.pattern_name || p.name || "",
            confidence: p.confidence || 0,
            category: p.category || "",
          }))
        );
      }

      // Build radar from category pattern averages
      const categories = ["cognitive", "error_mastery", "behavioral", "affective", "meta_cognitive", "performance"];
      const radar = categories.map((cat) => {
        const patterns = (data as any)[`${cat}_patterns`] as Record<string, number> | null;
        if (!patterns || typeof patterns !== "object") return { category: CATEGORY_LABELS[cat] || cat, value: 0 };
        const activeEntries = Object.values(patterns).filter((v) => typeof v === "number" && v > 0.3);
        const avg = activeEntries.length > 0 ? activeEntries.reduce((s, v) => s + v, 0) / activeEntries.length : 0;
        return { category: CATEGORY_LABELS[cat] || cat, value: Math.round(avg * 100) };
      });
      setRadarData(radar);

      setStats({
        interactions: data.total_interactions || 0,
        sessions: data.total_sessions || 0,
        studyMinutes: data.total_study_minutes || 0,
        lastUpdated: data.last_dna_update || "",
      });
    } catch (err) {
      console.error("Error loading DNA:", err);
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
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => <Skeleton key={i} className="h-24" />)}
        </div>
        <Skeleton className="h-64" />
      </div>
    );
  }

  if (!hasData) {
    return (
      <Card>
        <CardContent className="py-12 text-center">
          <Brain className="h-12 w-12 mx-auto mb-4 text-muted-foreground/30" />
          <p className="font-medium mb-1">Not Enough Data Yet</p>
          <p className="text-sm text-muted-foreground">
            {studentName} needs at least 5 interactions with the AI tutors before learning patterns can be detected.
            Patterns become more reliable after 20+ interactions.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Activity Summary */}
      <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
        <Card>
          <CardContent className="pt-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-full bg-primary/10">
                <Activity className="h-5 w-5 text-primary" />
              </div>
              <div>
                <p className="text-2xl font-bold">{stats.interactions}</p>
                <p className="text-xs text-muted-foreground">Total Interactions</p>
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
                <p className="text-2xl font-bold">{stats.sessions}</p>
                <p className="text-xs text-muted-foreground">Learning Sessions</p>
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
                <p className="text-2xl font-bold">{formatTime(stats.studyMinutes)}</p>
                <p className="text-xs text-muted-foreground">Study Time (DNA)</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Top 5 Patterns */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-primary" />
            Top Learning Patterns
          </CardTitle>
          <CardDescription>
            These patterns describe how {studentName} learns best, based on real interaction data.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {topPatterns.length > 0 ? (
            <div className="space-y-4">
              {topPatterns.map((p, idx) => (
                <div key={p.name} className="space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="text-lg font-semibold text-muted-foreground">#{idx + 1}</span>
                      <span className="font-medium">{PATTERN_LABELS[p.name] || p.name.split("_").map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(" ")}</span>
                      <Badge variant="secondary" className="text-xs">
                        {CATEGORY_LABELS[p.category] || p.category}
                      </Badge>
                    </div>
                    <span className="text-sm font-medium">{Math.round(p.confidence * 100)}%</span>
                  </div>
                  <Progress value={p.confidence * 100} className="h-2" />
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground text-center py-4">Pattern data is still being collected.</p>
          )}
        </CardContent>
      </Card>

      {/* Radar Chart */}
      {radarData.some((d) => d.value > 0) && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Learning Profile Overview</CardTitle>
            <CardDescription>Average pattern strength across 6 categories (0-100 scale)</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <RadarChart data={radarData} cx="50%" cy="50%" outerRadius="70%">
                  <PolarGrid />
                  <PolarAngleAxis dataKey="category" tick={{ fontSize: 11 }} />
                  <PolarRadiusAxis angle={30} domain={[0, 100]} tick={{ fontSize: 10 }} />
                  <Radar name="Strength" dataKey="value" stroke="hsl(var(--primary))" fill="hsl(var(--primary))" fillOpacity={0.3} />
                  <Tooltip />
                </RadarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      )}

      {stats.lastUpdated && (
        <p className="text-xs text-muted-foreground text-right">
          Last updated: {new Date(stats.lastUpdated).toLocaleString()}
        </p>
      )}
    </div>
  );
}

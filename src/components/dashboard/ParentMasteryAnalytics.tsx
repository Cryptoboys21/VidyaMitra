import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { supabase } from "@/integrations/supabase/client";
import { Target, CheckCircle2, XCircle, AlertTriangle, ShieldAlert, Shield, Eye, Copy, Scissors } from "lucide-react";

interface ParentMasteryAnalyticsProps {
  studentId: string;
  studentName: string;
}

interface TestRecord {
  id: string;
  subject: string;
  topic: string;
  score: number | null;
  correct_answers: number | null;
  total_questions: number;
  integrity_score: number | null;
  integrity_flags: Record<string, any> | null;
  is_flagged: boolean | null;
  flag_reason: string | null;
  completed_at: string | null;
  status: string | null;
}

interface SubjectStats {
  subject: string;
  totalTests: number;
  passed: number;
  avgScore: number;
  avgIntegrity: number;
  flaggedCount: number;
  topics: Map<string, TopicAttempts>;
}

interface TopicAttempts {
  topic: string;
  attempts: TestRecord[];
  bestScore: number;
  passed: boolean;
}

const INTEGRITY_FLAG_LABELS: Record<string, { label: string; icon: React.ReactNode }> = {
  tab_switches: { label: "Tab Switches", icon: <Eye className="h-3 w-3" /> },
  focus_lost: { label: "Focus Lost", icon: <Eye className="h-3 w-3" /> },
  copy_attempted: { label: "Copy Attempted", icon: <Copy className="h-3 w-3" /> },
  paste_attempted: { label: "Paste Attempted", icon: <Scissors className="h-3 w-3" /> },
  cut_attempted: { label: "Cut Attempted", icon: <Scissors className="h-3 w-3" /> },
};

export function ParentMasteryAnalytics({ studentId, studentName }: ParentMasteryAnalyticsProps) {
  const [loading, setLoading] = useState(true);
  const [tests, setTests] = useState<TestRecord[]>([]);
  const [subjectStats, setSubjectStats] = useState<SubjectStats[]>([]);
  const [summary, setSummary] = useState({ total: 0, passed: 0, avgScore: 0, avgIntegrity: 0, flaggedCount: 0 });

  useEffect(() => {
    loadData();
  }, [studentId]);

  const loadData = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from("mastery_test_sessions")
        .select("id, subject, topic, score, correct_answers, total_questions, integrity_score, integrity_flags, is_flagged, flag_reason, completed_at, status")
        .eq("student_id", studentId)
        .eq("status", "completed")
        .order("completed_at", { ascending: false });

      if (error) throw error;

      const records: TestRecord[] = (data || []).map((d) => ({
        ...d,
        integrity_flags: d.integrity_flags as Record<string, any> | null,
      }));
      setTests(records);

      // Group by subject
      const sMap = new Map<string, SubjectStats>();
      records.forEach((t) => {
        if (!sMap.has(t.subject)) {
          sMap.set(t.subject, {
            subject: t.subject,
            totalTests: 0,
            passed: 0,
            avgScore: 0,
            avgIntegrity: 0,
            flaggedCount: 0,
            topics: new Map(),
          });
        }
        const ss = sMap.get(t.subject)!;
        ss.totalTests++;
        const passed = (t.score || 0) >= 70;
        if (passed) ss.passed++;
        if (t.is_flagged) ss.flaggedCount++;

        // Topic-level
        if (!ss.topics.has(t.topic)) {
          ss.topics.set(t.topic, { topic: t.topic, attempts: [], bestScore: 0, passed: false });
        }
        const ta = ss.topics.get(t.topic)!;
        ta.attempts.push(t);
        if ((t.score || 0) > ta.bestScore) ta.bestScore = t.score || 0;
        if (passed) ta.passed = true;
      });

      // Calculate averages
      sMap.forEach((ss) => {
        const scores = records.filter((r) => r.subject === ss.subject);
        ss.avgScore = scores.length > 0 ? Math.round(scores.reduce((s, r) => s + (r.score || 0), 0) / scores.length) : 0;
        const withIntegrity = scores.filter((r) => r.integrity_score != null);
        ss.avgIntegrity = withIntegrity.length > 0 ? Math.round(withIntegrity.reduce((s, r) => s + (r.integrity_score || 0), 0) / withIntegrity.length) : 100;
      });

      const statsArr = Array.from(sMap.values()).sort((a, b) => b.totalTests - a.totalTests);
      setSubjectStats(statsArr);

      // Overall summary
      const total = records.length;
      const passedCount = records.filter((r) => (r.score || 0) >= 70).length;
      const avgScore = total > 0 ? Math.round(records.reduce((s, r) => s + (r.score || 0), 0) / total) : 0;
      const withInteg = records.filter((r) => r.integrity_score != null);
      const avgIntegrity = withInteg.length > 0 ? Math.round(withInteg.reduce((s, r) => s + (r.integrity_score || 0), 0) / withInteg.length) : 100;
      const flaggedCount = records.filter((r) => r.is_flagged).length;
      setSummary({ total, passed: passedCount, avgScore, avgIntegrity, flaggedCount });
    } catch (err) {
      console.error("Error loading mastery analytics:", err);
    } finally {
      setLoading(false);
    }
  };

  const getIntegrityColor = (score: number) => {
    if (score >= 90) return "text-green-600 bg-green-100";
    if (score >= 70) return "text-yellow-600 bg-yellow-100";
    return "text-red-600 bg-red-100";
  };

  const getScoreColor = (score: number) => {
    if (score >= 70) return "text-green-600";
    if (score >= 50) return "text-yellow-600";
    return "text-red-600";
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-24" />)}
        </div>
        <Skeleton className="h-64" />
      </div>
    );
  }

  if (tests.length === 0) {
    return (
      <Card>
        <CardContent className="py-12 text-center">
          <Target className="h-12 w-12 mx-auto mb-4 text-muted-foreground/30" />
          <p className="font-medium mb-1">No Mastery Tests Taken Yet</p>
          <p className="text-sm text-muted-foreground">
            {studentName} hasn't completed any mastery tests. Tests appear after completing topic lessons.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-full bg-primary/10">
                <Target className="h-5 w-5 text-primary" />
              </div>
              <div>
                <p className="text-2xl font-bold">{summary.total}</p>
                <p className="text-xs text-muted-foreground">Tests Taken</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-full bg-green-500/10">
                <CheckCircle2 className="h-5 w-5 text-green-600" />
              </div>
              <div>
                <p className="text-2xl font-bold">{summary.total > 0 ? Math.round((summary.passed / summary.total) * 100) : 0}%</p>
                <p className="text-xs text-muted-foreground">Pass Rate ({summary.passed}/{summary.total})</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-full bg-primary/10">
                <Target className="h-5 w-5 text-primary" />
              </div>
              <div>
                <p className={`text-2xl font-bold ${getScoreColor(summary.avgScore)}`}>{summary.avgScore}%</p>
                <p className="text-xs text-muted-foreground">Average Score</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <div className="flex items-center gap-3">
              <div className={`p-2 rounded-full ${summary.flaggedCount > 0 ? "bg-red-500/10" : "bg-green-500/10"}`}>
                {summary.flaggedCount > 0 ? (
                  <ShieldAlert className="h-5 w-5 text-red-600" />
                ) : (
                  <Shield className="h-5 w-5 text-green-600" />
                )}
              </div>
              <div>
                <p className="text-2xl font-bold">{summary.flaggedCount}</p>
                <p className="text-xs text-muted-foreground">Integrity Concerns</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Integrity Alert */}
      {summary.flaggedCount > 0 && (
        <Card className="border-destructive/30 bg-destructive/5">
          <CardContent className="pt-4">
            <div className="flex items-start gap-3">
              <AlertTriangle className="h-5 w-5 text-destructive mt-0.5" />
              <div>
                <p className="font-medium text-destructive">Integrity Alert</p>
                <p className="text-sm text-muted-foreground mt-1">
                  {summary.flaggedCount} out of {summary.total} tests had integrity concerns (tab switching, copy attempts, etc.). 
                  See details per topic below.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Subject-wise Accordion */}
      {subjectStats.map((ss) => (
        <Card key={ss.subject}>
          <CardHeader>
            <CardTitle className="text-lg flex items-center justify-between">
              <span>{ss.subject}</span>
              <div className="flex items-center gap-2">
                <Badge variant={ss.passed >= ss.totalTests * 0.7 ? "default" : "secondary"}>
                  {ss.passed}/{ss.totalTests} Passed
                </Badge>
                <Badge className={getIntegrityColor(ss.avgIntegrity)}>
                  Integrity: {ss.avgIntegrity}%
                </Badge>
              </div>
            </CardTitle>
            <CardDescription>
              Avg Score: {ss.avgScore}% · {ss.flaggedCount > 0 ? `${ss.flaggedCount} flagged tests` : "No integrity issues"}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Accordion type="multiple" className="w-full">
              {Array.from(ss.topics.values()).map((ta) => (
                <AccordionItem key={ta.topic} value={ta.topic}>
                  <AccordionTrigger className="text-sm hover:no-underline">
                    <div className="flex items-center gap-3 flex-1 mr-4">
                      {ta.passed ? (
                        <CheckCircle2 className="h-4 w-4 text-green-600 shrink-0" />
                      ) : (
                        <XCircle className="h-4 w-4 text-red-500 shrink-0" />
                      )}
                      <span className="text-left flex-1">{ta.topic}</span>
                      <Badge variant="outline" className="ml-auto">
                        {ta.attempts.length} attempt{ta.attempts.length !== 1 ? "s" : ""}
                      </Badge>
                      <span className={`font-semibold ${getScoreColor(ta.bestScore)}`}>
                        Best: {ta.bestScore}%
                      </span>
                    </div>
                  </AccordionTrigger>
                  <AccordionContent>
                    <div className="space-y-3 pt-2">
                      {ta.attempts.map((attempt, idx) => {
                        const flags = attempt.integrity_flags || {};
                        const hasFlags = Object.keys(flags).some((k) => (flags[k] as number) > 0);
                        return (
                          <div key={attempt.id} className="p-3 border rounded-lg space-y-2">
                            <div className="flex items-center justify-between">
                              <span className="text-sm font-medium">
                                Attempt #{ta.attempts.length - idx}
                              </span>
                              <span className="text-xs text-muted-foreground">
                                {attempt.completed_at ? new Date(attempt.completed_at).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" }) : "Unknown"}
                              </span>
                            </div>
                            <div className="flex items-center gap-4 text-sm">
                              <span className={`font-semibold ${getScoreColor(attempt.score || 0)}`}>
                                Score: {attempt.score || 0}%
                              </span>
                              <span className="text-muted-foreground">
                                {attempt.correct_answers}/{attempt.total_questions} correct
                              </span>
                              {attempt.integrity_score != null && (
                                <Badge className={getIntegrityColor(attempt.integrity_score)}>
                                  Integrity: {attempt.integrity_score}%
                                </Badge>
                              )}
                            </div>
                            <Progress value={attempt.score || 0} className="h-1.5" />

                            {/* Integrity Flags */}
                            {(hasFlags || attempt.is_flagged) && (
                              <div className="mt-2 p-2 bg-destructive/5 rounded border border-destructive/20">
                                <p className="text-xs font-medium text-destructive flex items-center gap-1 mb-1">
                                  <ShieldAlert className="h-3 w-3" />
                                  Integrity Violations
                                </p>
                                <div className="flex flex-wrap gap-2">
                                  {Object.entries(flags).map(([key, value]) => {
                                    if (!(value as number) || (value as number) <= 0) return null;
                                    const flagInfo = INTEGRITY_FLAG_LABELS[key] || { label: key.replace(/_/g, " "), icon: <AlertTriangle className="h-3 w-3" /> };
                                    return (
                                      <Badge key={key} variant="outline" className="text-xs border-destructive/30 text-destructive">
                                        {flagInfo.icon}
                                        <span className="ml-1">{flagInfo.label}: {value as number}×</span>
                                      </Badge>
                                    );
                                  })}
                                </div>
                                {attempt.flag_reason && (
                                  <p className="text-xs text-muted-foreground mt-1">{attempt.flag_reason}</p>
                                )}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { Loader2, Eye, Clock, CheckCircle2, XCircle, AlertTriangle, BarChart3 } from "lucide-react";

interface DrishtiMetrics {
  totalScans: number;
  correctScans: number;
  errorScans: number;
  unreadableScans: number;
  avgLatencyMs: number;
  p95LatencyMs: number;
  topConceptTags: { tag: string; count: number }[];
  topSubjects: { subject: string; count: number }[];
  scansLast7Days: number;
  scansLast30Days: number;
}

export function DrishtiMetricsDashboard() {
  const [metrics, setMetrics] = useState<DrishtiMetrics | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadMetrics();
  }, []);

  const loadMetrics = async () => {
    setLoading(true);
    try {
      // Fetch all scan events (up to 1000)
      const { data: scans, error } = await supabase
        .from("drishti_scan_events")
        .select("status, is_correct, processing_latency_ms, concept_tag, subject, created_at")
        .order("created_at", { ascending: false })
        .limit(1000);

      if (error) throw error;

      if (!scans || scans.length === 0) {
        setMetrics({
          totalScans: 0, correctScans: 0, errorScans: 0, unreadableScans: 0,
          avgLatencyMs: 0, p95LatencyMs: 0, topConceptTags: [], topSubjects: [],
          scansLast7Days: 0, scansLast30Days: 0,
        });
        setLoading(false);
        return;
      }

      const now = new Date();
      const d7 = new Date(now.getTime() - 7 * 86400000);
      const d30 = new Date(now.getTime() - 30 * 86400000);

      const correctScans = scans.filter(s => s.is_correct === true).length;
      const errorScans = scans.filter(s => s.status === "error_found").length;
      const unreadableScans = scans.filter(s => s.status === "unreadable").length;

      const latencies = scans
        .map(s => s.processing_latency_ms)
        .filter((l): l is number => l !== null && l > 0)
        .sort((a, b) => a - b);

      const avgLatency = latencies.length > 0
        ? Math.round(latencies.reduce((a, b) => a + b, 0) / latencies.length)
        : 0;
      const p95Latency = latencies.length > 0
        ? latencies[Math.floor(latencies.length * 0.95)] || latencies[latencies.length - 1]
        : 0;

      // Top concept tags
      const tagCounts: Record<string, number> = {};
      scans.forEach(s => {
        if (s.concept_tag) tagCounts[s.concept_tag] = (tagCounts[s.concept_tag] || 0) + 1;
      });
      const topConceptTags = Object.entries(tagCounts)
        .sort(([, a], [, b]) => b - a)
        .slice(0, 10)
        .map(([tag, count]) => ({ tag, count }));

      // Top subjects
      const subjectCounts: Record<string, number> = {};
      scans.forEach(s => {
        if (s.subject) subjectCounts[s.subject] = (subjectCounts[s.subject] || 0) + 1;
      });
      const topSubjects = Object.entries(subjectCounts)
        .sort(([, a], [, b]) => b - a)
        .slice(0, 8)
        .map(([subject, count]) => ({ subject, count }));

      setMetrics({
        totalScans: scans.length,
        correctScans,
        errorScans,
        unreadableScans,
        avgLatencyMs: avgLatency,
        p95LatencyMs: p95Latency,
        topConceptTags,
        topSubjects,
        scansLast7Days: scans.filter(s => new Date(s.created_at) >= d7).length,
        scansLast30Days: scans.filter(s => new Date(s.created_at) >= d30).length,
      });
    } catch (err) {
      console.error("Failed to load Drishti metrics:", err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center py-12">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!metrics) return null;

  const accuracyRate = metrics.totalScans > 0
    ? ((metrics.correctScans + metrics.errorScans) / metrics.totalScans * 100).toFixed(1)
    : "0";

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-xl font-bold flex items-center gap-2">
          <Eye className="h-5 w-5 text-primary" />
          Drishti Scan Metrics
        </h3>
        <p className="text-sm text-muted-foreground">
          Real-time accuracy, latency, and error pattern tracking from production scans
        </p>
      </div>

      {metrics.totalScans === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <Eye className="h-12 w-12 mx-auto text-muted-foreground/30 mb-3" />
            <p className="text-lg font-medium text-muted-foreground">No Production Data Yet</p>
            <p className="text-sm text-muted-foreground mt-1">
              Drishti scan metrics will appear here once students start scanning their notebooks.
              The infrastructure is fully deployed and ready.
            </p>
          </CardContent>
        </Card>
      ) : (
        <>
          {/* KPI Cards */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <Card>
              <CardContent className="p-4 text-center">
                <p className="text-3xl font-bold">{metrics.totalScans}</p>
                <p className="text-xs text-muted-foreground">Total Scans</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4 text-center">
                <p className="text-3xl font-bold text-green-600">{metrics.correctScans}</p>
                <p className="text-xs text-muted-foreground">Correct</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4 text-center">
                <p className="text-3xl font-bold text-destructive">{metrics.errorScans}</p>
                <p className="text-xs text-muted-foreground">Errors Found</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4 text-center">
                <p className="text-3xl font-bold text-yellow-600">{metrics.unreadableScans}</p>
                <p className="text-xs text-muted-foreground">Unreadable</p>
              </CardContent>
            </Card>
          </div>

          {/* Latency & Accuracy */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm flex items-center gap-1.5">
                  <Clock className="h-4 w-4" /> Avg Latency
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold">{(metrics.avgLatencyMs / 1000).toFixed(1)}s</p>
                <p className="text-xs text-muted-foreground">P95: {(metrics.p95LatencyMs / 1000).toFixed(1)}s</p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4" /> Readability Rate
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold">{accuracyRate}%</p>
                <p className="text-xs text-muted-foreground">Scans that produced a clear result</p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm flex items-center gap-1.5">
                  <BarChart3 className="h-4 w-4" /> Activity
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold">{metrics.scansLast7Days}</p>
                <p className="text-xs text-muted-foreground">Last 7 days ({metrics.scansLast30Days} in 30 days)</p>
              </CardContent>
            </Card>
          </div>

          {/* Top Error Patterns */}
          {metrics.topConceptTags.length > 0 && (
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm">Top Error Patterns</CardTitle>
                <CardDescription>Most frequent concept tags from scans</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex flex-wrap gap-2">
                  {metrics.topConceptTags.map(t => (
                    <Badge key={t.tag} variant="outline" className="text-xs">
                      {t.tag.replace(/_/g, " ")} ({t.count})
                    </Badge>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Top Subjects */}
          {metrics.topSubjects.length > 0 && (
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm">Scans by Subject</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex flex-wrap gap-2">
                  {metrics.topSubjects.map(s => (
                    <Badge key={s.subject} variant="secondary" className="text-xs">
                      {s.subject} ({s.count})
                    </Badge>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </>
      )}
    </div>
  );
}

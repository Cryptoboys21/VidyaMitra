import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Loader2, CheckCircle2, XCircle, AlertTriangle, TrendingUp } from "lucide-react";

interface ParentNotebookAnalysisProps {
  studentId: string;
  studentName: string;
}

export function ParentNotebookAnalysis({ studentId, studentName }: ParentNotebookAnalysisProps) {
  const [scans, setScans] = useState<any[]>([]);
  const [summary, setSummary] = useState<any>(null);
  const [topPatterns, setTopPatterns] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadHistory();
  }, [studentId]);

  const loadHistory = async () => {
    setLoading(true);
    try {
      const { supabase } = await import("@/integrations/supabase/client");
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return;

      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/drishti-history?student_id=${studentId}&limit=50`,
        {
          headers: {
            Authorization: `Bearer ${session.access_token}`,
            apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
          },
        }
      );

      if (!response.ok) return;
      const data = await response.json();
      setScans(data.scans || []);
      setSummary(data.summary || {});
      setTopPatterns(data.topErrorPatterns || []);
    } catch (err) {
      console.error("Failed to load notebook analysis:", err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center py-8">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <h3 className="text-xl font-semibold">{studentName}'s Notebook Analysis</h3>

      {/* Summary Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardContent className="pt-6 text-center">
            <p className="text-3xl font-bold">{summary?.totalScans || 0}</p>
            <p className="text-sm text-muted-foreground">Total Scans</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6 text-center">
            <p className="text-3xl font-bold">{summary?.correctScans || 0}</p>
            <p className="text-sm text-muted-foreground">Correct</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6 text-center">
            <p className="text-3xl font-bold">{summary?.errorRate || "0"}%</p>
            <p className="text-sm text-muted-foreground">Error Rate</p>
          </CardContent>
        </Card>
      </div>

      {/* Top Error Patterns */}
      {topPatterns.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <TrendingUp className="h-5 w-5" />
              Most Common Mistakes
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {topPatterns.map((p, i) => (
                <div key={i} className="flex items-center justify-between p-2 rounded-lg bg-muted/50">
                  <span className="text-sm">{p.conceptTag?.replace(/_/g, " ")}</span>
                  <Badge variant="secondary">{p.count}x</Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Recent Scans */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Recent Scans</CardTitle>
        </CardHeader>
        <CardContent>
          {scans.length === 0 ? (
            <p className="text-center text-muted-foreground py-4">
              No notebook scans yet. Your child can use Drishti to scan their work.
            </p>
          ) : (
            <div className="space-y-3">
              {scans.slice(0, 10).map((scan) => (
                <div key={scan.id} className="flex items-center gap-3 p-3 rounded-lg border border-border">
                  {scan.is_correct ? (
                    <CheckCircle2 className="h-5 w-5 text-green-500 shrink-0" />
                  ) : scan.status === "unreadable" ? (
                    <AlertTriangle className="h-5 w-5 text-yellow-500 shrink-0" />
                  ) : (
                    <XCircle className="h-5 w-5 text-destructive shrink-0" />
                  )}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      {scan.subject && <Badge variant="secondary" className="text-xs">{scan.subject}</Badge>}
                      {scan.concept_tag && (
                        <span className="text-xs text-muted-foreground">{scan.concept_tag.replace(/_/g, " ")}</span>
                      )}
                    </div>
                    {scan.socratic_hint && (
                      <p className="text-sm text-muted-foreground truncate mt-0.5">{scan.socratic_hint}</p>
                    )}
                  </div>
                  <span className="text-xs text-muted-foreground shrink-0">
                    {new Date(scan.created_at).toLocaleDateString()}
                  </span>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

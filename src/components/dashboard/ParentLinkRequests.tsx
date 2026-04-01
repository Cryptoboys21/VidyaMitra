import { useEffect, useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { UserCheck, UserX } from "lucide-react";

interface ParentLinkRequestsProps {
  studentId: string;
}

export function ParentLinkRequests({ studentId }: ParentLinkRequestsProps) {
  const [requests, setRequests] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState<string | null>(null);

  useEffect(() => {
    loadRequests();
  }, [studentId]);

  const loadRequests = async () => {
    try {
      const { data, error } = await supabase
        .from("parent_link_requests")
        .select("id, status, created_at, parent_id, parent:profiles!parent_link_requests_parent_id_fkey(full_name, email)")
        .eq("student_id", studentId)
        .eq("status", "pending")
        .order("created_at", { ascending: false });

      if (error) throw error;
      setRequests(data || []);
    } catch (error) {
      console.error("Error loading link requests:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async (requestId: string) => {
    setProcessing(requestId);
    try {
      const { error } = await supabase.rpc("approve_parent_link", { p_request_id: requestId });
      if (error) throw error;
      toast.success("Parent linked successfully!");
      loadRequests();
    } catch (error: any) {
      toast.error(error.message || "Failed to approve request");
    } finally {
      setProcessing(null);
    }
  };

  const handleReject = async (requestId: string) => {
    setProcessing(requestId);
    try {
      const { error } = await supabase
        .from("parent_link_requests")
        .update({ status: "rejected", resolved_at: new Date().toISOString() })
        .eq("id", requestId);
      if (error) throw error;
      toast.success("Request rejected.");
      loadRequests();
    } catch (error: any) {
      toast.error(error.message || "Failed to reject request");
    } finally {
      setProcessing(null);
    }
  };

  if (loading || requests.length === 0) return null;

  return (
    <Card className="border-primary/20 bg-primary/5">
      <CardHeader>
        <CardTitle className="text-lg">Parent Link Requests</CardTitle>
        <CardDescription>
          A parent wants to link to your account. Approve to let them view your learning progress.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        {requests.map((req) => (
          <div key={req.id} className="flex items-center justify-between p-3 rounded-lg border bg-background">
            <div>
              <p className="font-medium">{(req.parent as any)?.full_name || "Unknown"}</p>
              <p className="text-sm text-muted-foreground">{(req.parent as any)?.email}</p>
              <Badge variant="outline" className="mt-1">Pending</Badge>
            </div>
            <div className="flex gap-2">
              <Button
                size="sm"
                onClick={() => handleApprove(req.id)}
                disabled={processing === req.id}
              >
                <UserCheck className="h-4 w-4 mr-1" /> Approve
              </Button>
              <Button
                size="sm"
                variant="destructive"
                onClick={() => handleReject(req.id)}
                disabled={processing === req.id}
              >
                <UserX className="h-4 w-4 mr-1" /> Reject
              </Button>
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}

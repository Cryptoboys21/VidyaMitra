import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Mail, Clock } from "lucide-react";

interface DailyReportSettingsProps {
  parentId: string;
  studentId: string;
  studentName: string;
}

export default function DailyReportSettings({ parentId, studentId, studentName }: DailyReportSettingsProps) {
  const [enabled, setEnabled] = useState(true);
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);

  const sendTestReport = async () => {
    setSending(true);
    try {
      const { error } = await supabase.functions.invoke('send-daily-parent-report', {
        body: { parentId, studentId }
      });

      if (error) throw error;
      toast.success("Test report sent! Check your email.");
    } catch (error: any) {
      toast.error(error.message || "Failed to send test report");
    } finally {
      setSending(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Mail className="w-5 h-5" />
          Daily Email Reports
        </CardTitle>
        <CardDescription>
          Receive daily summaries of {studentName}'s learning activity
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="space-y-1">
            <Label htmlFor="daily-reports">Enable Daily Reports</Label>
            <p className="text-sm text-muted-foreground">
              Get an email every day at 8 PM with progress summary
            </p>
          </div>
          <Switch
            id="daily-reports"
            checked={enabled}
            onCheckedChange={setEnabled}
          />
        </div>

        {enabled && (
          <>
            <div className="flex items-start gap-2 p-4 bg-secondary/20 rounded-lg">
              <Clock className="w-5 h-5 text-primary mt-0.5" />
              <div className="text-sm space-y-1">
                <p className="font-medium">Report includes:</p>
                <ul className="list-disc list-inside text-muted-foreground space-y-0.5">
                  <li>Questions asked and topics covered</li>
                  <li>Practice test scores and performance</li>
                  <li>Time spent learning</li>
                  <li>Hints used and support needed</li>
                </ul>
              </div>
            </div>

            <Button 
              onClick={sendTestReport} 
              disabled={sending}
              variant="outline"
              className="w-full"
            >
              {sending ? "Sending..." : "Send Test Report Now"}
            </Button>
          </>
        )}
      </CardContent>
    </Card>
  );
}

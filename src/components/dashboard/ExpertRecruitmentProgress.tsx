import { useEffect, useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { 
  Users, 
  CheckCircle2, 
  Clock, 
  XCircle, 
  TrendingUp,
  Mail,
  Calendar
} from "lucide-react";

interface RecruitmentMetrics {
  totalApplications: number;
  pendingReview: number;
  approved: number;
  rejected: number;
  activeExperts: number;
  weeklyApplications: number;
}

export const ExpertRecruitmentProgress = () => {
  const [metrics, setMetrics] = useState<RecruitmentMetrics>({
    totalApplications: 0,
    pendingReview: 0,
    approved: 0,
    rejected: 0,
    activeExperts: 0,
    weeklyApplications: 0,
  });
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    fetchRecruitmentMetrics();

    const channel = supabase
      .channel('expert_profiles_changes')
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'expert_profiles'
      }, () => {
        fetchRecruitmentMetrics();
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const fetchRecruitmentMetrics = async () => {
    try {
      const { data: allExperts } = await supabase
        .from('expert_profiles')
        .select('*');

      const oneWeekAgo = new Date();
      oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);

      const totalApplications = allExperts?.length || 0;
      const pendingReview = allExperts?.filter(e => e.verification_status === 'pending').length || 0;
      const approved = allExperts?.filter(e => e.verification_status === 'verified').length || 0;
      const rejected = allExperts?.filter(e => e.verification_status === 'rejected').length || 0;
      const activeExperts = allExperts?.filter(e => 
        e.verification_status === 'verified' && (e.total_reviews_completed || 0) > 0
      ).length || 0;
      const weeklyApplications = allExperts?.filter(e => 
        new Date(e.created_at!) >= oneWeekAgo
      ).length || 0;

      setMetrics({
        totalApplications,
        pendingReview,
        approved,
        rejected,
        activeExperts,
        weeklyApplications,
      });
    } catch (error) {
      console.error("Error fetching recruitment metrics:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const targetExperts = 15;
  const approvalRate = metrics.totalApplications > 0 
    ? Math.round((metrics.approved / metrics.totalApplications) * 100) 
    : 0;
  const progressToTarget = Math.round((metrics.approved / targetExperts) * 100);

  if (isLoading) {
    return <div className="text-center py-8 text-muted-foreground">Loading recruitment progress...</div>;
  }

  return (
    <div className="space-y-6">
      {/* Target Progress */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <TrendingUp className="h-5 w-5" />
            Expert Recruitment Goal Progress
          </CardTitle>
          <CardDescription>
            Target: {targetExperts} verified experts for Phase 2 completion
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium">
                {metrics.approved} of {targetExperts} experts recruited
              </span>
              <span className="text-sm text-muted-foreground">
                {progressToTarget}%
              </span>
            </div>
            <Progress value={progressToTarget} className="h-3" />
          </div>

          {progressToTarget >= 100 ? (
            <Badge className="bg-green-600">🎉 Target Achieved!</Badge>
          ) : progressToTarget >= 50 ? (
            <Badge className="bg-blue-600">Halfway There!</Badge>
          ) : (
            <Badge variant="secondary">In Progress</Badge>
          )}
        </CardContent>
      </Card>

      {/* Metrics Grid */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <Users className="h-4 w-4 text-blue-600" />
              Total Applications
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{metrics.totalApplications}</div>
            <p className="text-xs text-muted-foreground mt-1">
              All time applications received
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <Clock className="h-4 w-4 text-orange-600" />
              Pending Review
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-orange-600">{metrics.pendingReview}</div>
            <p className="text-xs text-muted-foreground mt-1">
              Awaiting verification
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-green-600" />
              Approved
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">{metrics.approved}</div>
            <p className="text-xs text-muted-foreground mt-1">
              {approvalRate}% approval rate
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <Users className="h-4 w-4 text-purple-600" />
              Active Reviewers
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-purple-600">{metrics.activeExperts}</div>
            <p className="text-xs text-muted-foreground mt-1">
              Completed at least one review
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <Calendar className="h-4 w-4 text-indigo-600" />
              This Week
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-indigo-600">{metrics.weeklyApplications}</div>
            <p className="text-xs text-muted-foreground mt-1">
              New applications (last 7 days)
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <XCircle className="h-4 w-4 text-red-600" />
              Rejected
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">{metrics.rejected}</div>
            <p className="text-xs text-muted-foreground mt-1">
              Did not meet criteria
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Actions */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Mail className="h-5 w-5" />
            Recruitment Actions
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-3">
            <Button variant="outline" className="w-full justify-start">
              Send Reminder to Pending Applicants ({metrics.pendingReview})
            </Button>
            <Button variant="outline" className="w-full justify-start">
              Email Recruitment Campaign Template
            </Button>
            <Button variant="outline" className="w-full justify-start">
              View Expert Recruitment Landing Page
            </Button>
          </div>

          {metrics.approved < targetExperts && (
            <div className="bg-orange-50 dark:bg-orange-950 border border-orange-200 dark:border-orange-800 rounded-lg p-4">
              <p className="text-sm text-orange-800 dark:text-orange-200">
                <strong>Action Required:</strong> You need {targetExperts - metrics.approved} more 
                verified experts to complete Phase 2. Consider increasing outreach efforts.
              </p>
            </div>
          )}

          {metrics.approved >= targetExperts && (
            <div className="bg-green-50 dark:bg-green-950 border border-green-200 dark:border-green-800 rounded-lg p-4">
              <p className="text-sm text-green-800 dark:text-green-200">
                <strong>🎉 Phase 2 Complete!</strong> You've successfully recruited {metrics.approved} 
                verified experts. You can now proceed to Phase 3: Initial Validation Sprint.
              </p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};
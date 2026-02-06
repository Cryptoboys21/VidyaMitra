import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { DateRangeFilter } from "./DateRangeFilter";
import { 
  Database, 
  Users, 
  Brain, 
  Activity, 
  AlertCircle, 
  CheckCircle2,
  TrendingUp,
  Clock,
  RefreshCw,
  BookOpen,
  Target,
  Zap
} from "lucide-react";
import { Progress } from "@/components/ui/progress";
import { startOfDay, endOfDay } from "date-fns";

interface SystemMetrics {
  totalStudents: number;
  activeExperts: number;
  pendingReviews: number;
  calibratedSubjects: number;
  verifiedFacts: number;
  totalFacts: number;
  avgCalibrationQuality: number;
  lastCalibration: string | null;
  systemStatus: "healthy" | "warning" | "critical";
  // Activity metrics for selected range
  sessionsInRange: number;
  testsInRange: number;
  signupsInRange: number;
  activeSessions: number;
  totalSessions: number;
  totalTests: number;
  // 6-factor readiness components
  verificationRate: number;
  coreFeatureScore: number;
  userActivityScore: number;
  dataVolumeScore: number;
  expertScore: number;
}

export const SystemHealthDashboard = () => {
  const [dateFrom, setDateFrom] = useState<Date>(startOfDay(new Date()));
  const [dateTo, setDateTo] = useState<Date>(endOfDay(new Date()));
  const [metrics, setMetrics] = useState<SystemMetrics>({
    totalStudents: 0,
    activeExperts: 0,
    pendingReviews: 0,
    calibratedSubjects: 0,
    verifiedFacts: 0,
    totalFacts: 0,
    avgCalibrationQuality: 0,
    lastCalibration: null,
    systemStatus: "warning",
    sessionsInRange: 0,
    testsInRange: 0,
    signupsInRange: 0,
    activeSessions: 0,
    totalSessions: 0,
    totalTests: 0,
    verificationRate: 0,
    coreFeatureScore: 0,
    userActivityScore: 0,
    dataVolumeScore: 0,
    expertScore: 0
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchSystemMetrics();
    const interval = setInterval(fetchSystemMetrics, 60000);
    return () => clearInterval(interval);
  }, [dateFrom, dateTo]);

  const fetchSystemMetrics = async () => {
    try {
      const now = new Date();
      const rangeStart = startOfDay(dateFrom);
      const rangeEnd = endOfDay(dateTo);
      const oneHourAgo = new Date(now.getTime() - 60 * 60 * 1000);

      // Batch all queries using Promise.all to avoid request abortion
      const [
        studentsResult,
        expertsResult,
        reviewsResult,
        calibrationResult,
        constitutionalResult,
        historicalResult,
        caseResult,
        economicResult,
      ] = await Promise.all([
        supabase.from("profiles").select("id", { count: "exact", head: true }).eq("role", "student"),
        supabase.from("expert_profiles").select("id", { count: "exact", head: true }).eq("verification_status", "verified"),
        supabase.from("ai_evaluation_review_queue").select("id", { count: "exact", head: true }).in("review_status", ["pending", "assigned"]),
        supabase.from("confidence_thresholds").select("subject, calibration_quality, last_adjusted"),
        supabase.from("constitutional_facts").select("id", { count: "exact", head: true }).eq("verification_status", "verified"),
        supabase.from("historical_facts").select("id", { count: "exact", head: true }).eq("verification_status", "verified"),
        supabase.from("case_law_database").select("id", { count: "exact", head: true }).eq("verification_status", "verified"),
        supabase.from("economic_data").select("id", { count: "exact", head: true }).eq("verification_status", "verified"),
      ]);

      // Second batch for activity metrics using selected date range
      const [
        sessionsInRangeResult,
        totalSessionsResult,
        activeSessionsResult,
        testsInRangeResult,
        totalTestsResult,
        signupsInRangeResult,
      ] = await Promise.all([
        supabase.from("teaching_sessions").select("id", { count: "exact", head: true }).gte("started_at", rangeStart.toISOString()).lte("started_at", rangeEnd.toISOString()),
        supabase.from("teaching_sessions").select("id", { count: "exact", head: true }),
        supabase.from("teaching_sessions").select("id", { count: "exact", head: true }).is("completed_at", null).gte("started_at", oneHourAgo.toISOString()),
        supabase.from("mastery_test_sessions").select("id", { count: "exact", head: true }).eq("status", "completed").gte("completed_at", rangeStart.toISOString()).lte("completed_at", rangeEnd.toISOString()),
        supabase.from("mastery_test_sessions").select("id", { count: "exact", head: true }).eq("status", "completed"),
        supabase.from("profiles").select("id", { count: "exact", head: true }).gte("created_at", rangeStart.toISOString()).lte("created_at", rangeEnd.toISOString()),
      ]);

      // Count total facts (all) vs verified facts
      const [
        constitutionalAllResult,
        historicalAllResult,
        caseAllResult,
        economicAllResult,
      ] = await Promise.all([
        supabase.from("constitutional_facts").select("id", { count: "exact", head: true }),
        supabase.from("historical_facts").select("id", { count: "exact", head: true }),
        supabase.from("case_law_database").select("id", { count: "exact", head: true }),
        supabase.from("economic_data").select("id", { count: "exact", head: true }),
      ]);

      const verifiedFacts = (constitutionalResult.count || 0) + (historicalResult.count || 0) + (caseResult.count || 0) + (economicResult.count || 0);
      const totalAllFacts = (constitutionalAllResult.count || 0) + (historicalAllResult.count || 0) + (caseAllResult.count || 0) + (economicAllResult.count || 0);

      const calibrationData = calibrationResult.data;
      const validCalibrations = calibrationData?.filter(item => item.calibration_quality !== null) || [];
      const avgQuality = validCalibrations.length > 0
        ? validCalibrations.reduce((sum, item) => sum + (item.calibration_quality || 0), 0) / validCalibrations.length
        : 0;

      const lastCalib = calibrationData && calibrationData.length > 0
        ? calibrationData.reduce((latest, item) => {
            if (!latest || !item.last_adjusted) return latest;
            return new Date(item.last_adjusted) > new Date(latest) ? item.last_adjusted : latest;
          }, calibrationData[0].last_adjusted)
        : null;

      // === 6-Factor Readiness Calculation ===
      const activeExpertsCount = expertsResult.count || 0;
      const totalSessionsCount = totalSessionsResult.count || 0;
      const totalTestsCount = totalTestsResult.count || 0;
      const totalStudentsCount = studentsResult.count || 0;

      // Factor 1: Data Verification Rate (20%) - % of facts that are verified
      const verificationRate = totalAllFacts > 0 ? verifiedFacts / totalAllFacts : 0;

      // Factor 2: AI Calibration Quality (20%) - uses avgQuality directly

      // Factor 3: Core Features Active (20%) - check if key tables have data
      const featureChecks = [
        totalSessionsCount > 0,     // Tutor sessions working
        totalTestsCount > 0,        // Mastery tests working
        totalStudentsCount > 0,     // Auth & profiles working
        (calibrationData?.length || 0) > 0, // Calibration system active
        verifiedFacts > 0,          // Data pipeline working
      ];
      const coreFeatureScore = featureChecks.filter(Boolean).length / featureChecks.length;

      // Factor 4: User Activity (15%) - real platform usage
      const sessionTarget = 50;  // 50 sessions = healthy activity
      const testTarget = 20;     // 20 completed tests = healthy
      const userActivityScore = Math.min(
        ((Math.min(totalSessionsCount / sessionTarget, 1) * 0.5) +
         (Math.min(totalTestsCount / testTarget, 1) * 0.3) +
         (Math.min(totalStudentsCount / 10, 1) * 0.2)),
        1
      );

      // Factor 5: Expert Pipeline (10%) - minimum 3 experts for viable review
      const expertScore = Math.min(activeExpertsCount / 3, 1);

      // Factor 6: Data Volume (15%) - 80 facts = reasonable target
      const dataVolumeScore = Math.min(verifiedFacts / 80, 1);

      // Composite status
      const compositeScore = (
        verificationRate * 0.20 +
        avgQuality * 0.20 +
        coreFeatureScore * 0.20 +
        userActivityScore * 0.15 +
        expertScore * 0.10 +
        dataVolumeScore * 0.15
      );

      let status: "healthy" | "warning" | "critical" = "healthy";
      if (compositeScore < 0.3) {
        status = "critical";
      } else if (compositeScore < 0.7) {
        status = "warning";
      }

      setMetrics({
        totalStudents: totalStudentsCount,
        activeExperts: activeExpertsCount,
        pendingReviews: reviewsResult.count || 0,
        calibratedSubjects: calibrationData?.length || 0,
        verifiedFacts,
        totalFacts: totalAllFacts,
        avgCalibrationQuality: avgQuality,
        lastCalibration: lastCalib,
        systemStatus: status,
        sessionsInRange: sessionsInRangeResult.count || 0,
        testsInRange: testsInRangeResult.count || 0,
        signupsInRange: signupsInRangeResult.count || 0,
        activeSessions: activeSessionsResult.count || 0,
        totalSessions: totalSessionsCount,
        totalTests: totalTestsCount,
        verificationRate,
        coreFeatureScore,
        userActivityScore,
        dataVolumeScore,
        expertScore
      });
    } catch (error) {
      console.error("Error fetching system metrics:", error);
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "healthy": return "text-green-600 bg-green-100";
      case "warning": return "text-yellow-600 bg-yellow-100";
      case "critical": return "text-red-600 bg-red-100";
      default: return "text-gray-600 bg-gray-100";
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "healthy": return <CheckCircle2 className="h-5 w-5" />;
      case "warning": return <AlertCircle className="h-5 w-5" />;
      case "critical": return <AlertCircle className="h-5 w-5" />;
      default: return <Activity className="h-5 w-5" />;
    }
  };

  const productionReadiness = Math.round(
    (metrics.verificationRate * 0.20 +
     metrics.avgCalibrationQuality * 0.20 +
     metrics.coreFeatureScore * 0.20 +
     metrics.userActivityScore * 0.15 +
     metrics.expertScore * 0.10 +
     metrics.dataVolumeScore * 0.15) * 100
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold">System Health Dashboard</h2>
          <p className="text-muted-foreground">Platform-wide monitoring & production readiness</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={fetchSystemMetrics} disabled={loading}>
            <RefreshCw className={`h-4 w-4 mr-2 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </Button>
          <Badge className={getStatusColor(metrics.systemStatus)} variant="outline">
            {getStatusIcon(metrics.systemStatus)}
            <span className="ml-2">{metrics.systemStatus.toUpperCase()}</span>
          </Badge>
        </div>
      </div>

      {metrics.systemStatus === "critical" && (
        <Alert variant="destructive" className="relative z-10">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <AlertDescription className="ml-2">
            <strong>Critical Issues Detected:</strong> Platform not ready for production.
            <span className="block mt-1 text-sm">
              {metrics.verifiedFacts < 50 && "• Need more verified data. "}
              {metrics.activeExperts < 3 && "• Need more verified experts. "}
              {metrics.avgCalibrationQuality < 0.7 && "• Calibration quality too low."}
            </span>
          </AlertDescription>
        </Alert>
      )}

      {/* Date Range Selector + Activity */}
      <DateRangeFilter
        dateFrom={dateFrom}
        dateTo={dateTo}
        onDateFromChange={setDateFrom}
        onDateToChange={setDateTo}
      />

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="border-l-4 border-l-primary">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Sessions</CardTitle>
            <BookOpen className="h-4 w-4 text-primary" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{metrics.sessionsInRange}</div>
            <p className="text-xs text-muted-foreground">
              {metrics.totalSessions} total
            </p>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-green-500">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active Now</CardTitle>
            <Zap className="h-4 w-4 text-green-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{metrics.activeSessions}</div>
            <p className="text-xs text-muted-foreground">Active learning sessions</p>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-orange-500">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Tests Completed</CardTitle>
            <Target className="h-4 w-4 text-orange-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{metrics.testsInRange}</div>
            <p className="text-xs text-muted-foreground">
              {metrics.totalTests} total
            </p>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-purple-500">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">New Signups</CardTitle>
            <Users className="h-4 w-4 text-purple-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{metrics.signupsInRange}</div>
            <p className="text-xs text-muted-foreground">In selected range</p>
          </CardContent>
        </Card>
      </div>



      {/* Production Readiness */}
      <Card>
        <CardHeader>
          <CardTitle>Production Readiness</CardTitle>
          <CardDescription>Overall platform readiness score</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-2xl font-bold">{productionReadiness}%</span>
              <Badge variant={productionReadiness >= 80 ? "default" : "secondary"}>
                {productionReadiness >= 80 ? "Ready for Beta" : "Not Ready"}
              </Badge>
            </div>
            <Progress value={productionReadiness} className="h-3" />
            <p className="text-sm text-muted-foreground">
              Target: 80% for beta launch, 95% for full production
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Key Metrics Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Students</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{metrics.totalStudents}</div>
            <p className="text-xs text-muted-foreground">Active user accounts</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Verified Experts</CardTitle>
            <Brain className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{metrics.activeExperts}</div>
            <p className="text-xs text-muted-foreground">
              Target: 3+ for review coverage
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Pending Reviews</CardTitle>
            <Activity className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{metrics.pendingReviews}</div>
            <p className="text-xs text-muted-foreground">Awaiting expert review</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Verified Facts</CardTitle>
            <Database className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{metrics.verifiedFacts}</div>
            <p className="text-xs text-muted-foreground">
              {metrics.totalFacts} total facts in DB
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Calibration Status */}
      <Tabs defaultValue="overview" className="space-y-4">
        <TabsList className="w-auto">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="blockers">Blockers</TabsTrigger>
          <TabsTrigger value="timeline">Timeline</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">AI Calibration Status</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">Calibrated Subjects</span>
                  <span className="font-bold">{metrics.calibratedSubjects}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">Avg. Quality Score</span>
                  <span className="font-bold">{(metrics.avgCalibrationQuality * 100).toFixed(1)}%</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">Last Calibration</span>
                  <span className="font-mono text-xs">
                    {metrics.lastCalibration 
                      ? new Date(metrics.lastCalibration).toLocaleDateString()
                      : "Never"}
                  </span>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-base">Automation Status</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-green-600" />
                  <span className="text-sm">Auto-assign reviews (hourly)</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-green-600" />
                  <span className="text-sm">AI calibration (every 6 hrs)</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-green-600" />
                  <span className="text-sm">Sliding calibration (daily)</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-green-600" />
                  <span className="text-sm">Threshold adjustment (daily)</span>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="blockers" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Readiness Factors (6-Factor Score)</CardTitle>
              <CardDescription>Each factor contributes to the overall production readiness score</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-3">
                {[
                  {
                    label: "Data Verification Rate",
                    weight: "20%",
                    value: metrics.verificationRate,
                    detail: `${metrics.verifiedFacts}/${metrics.totalFacts} facts verified`,
                    color: metrics.verificationRate >= 0.9 ? "text-green-600" : metrics.verificationRate >= 0.5 ? "text-yellow-600" : "text-red-600"
                  },
                  {
                    label: "AI Calibration Quality",
                    weight: "20%",
                    value: metrics.avgCalibrationQuality,
                    detail: `${(metrics.avgCalibrationQuality * 100).toFixed(1)}% avg quality`,
                    color: metrics.avgCalibrationQuality >= 0.85 ? "text-green-600" : metrics.avgCalibrationQuality >= 0.7 ? "text-yellow-600" : "text-red-600"
                  },
                  {
                    label: "Core Features Active",
                    weight: "20%",
                    value: metrics.coreFeatureScore,
                    detail: `${Math.round(metrics.coreFeatureScore * 5)}/5 features operational`,
                    color: metrics.coreFeatureScore >= 0.8 ? "text-green-600" : metrics.coreFeatureScore >= 0.5 ? "text-yellow-600" : "text-red-600"
                  },
                  {
                    label: "User Activity",
                    weight: "15%",
                    value: metrics.userActivityScore,
                    detail: `${metrics.totalSessions} sessions, ${metrics.totalTests} tests, ${metrics.totalStudents} students`,
                    color: metrics.userActivityScore >= 0.8 ? "text-green-600" : metrics.userActivityScore >= 0.5 ? "text-yellow-600" : "text-red-600"
                  },
                  {
                    label: "Expert Pipeline",
                    weight: "10%",
                    value: metrics.expertScore,
                    detail: `${metrics.activeExperts}/3 minimum experts`,
                    color: metrics.expertScore >= 1 ? "text-green-600" : metrics.expertScore > 0 ? "text-yellow-600" : "text-red-600"
                  },
                  {
                    label: "Data Volume",
                    weight: "15%",
                    value: metrics.dataVolumeScore,
                    detail: `${metrics.verifiedFacts}/80 target facts`,
                    color: metrics.dataVolumeScore >= 0.8 ? "text-green-600" : metrics.dataVolumeScore >= 0.5 ? "text-yellow-600" : "text-red-600"
                  },
                ].map((factor) => (
                  <div key={factor.label} className="flex items-start gap-3 p-3 border rounded-lg">
                    {factor.value >= 0.8 ? (
                      <CheckCircle2 className={`h-5 w-5 mt-0.5 ${factor.color}`} />
                    ) : (
                      <AlertCircle className={`h-5 w-5 mt-0.5 ${factor.color}`} />
                    )}
                    <div className="flex-1">
                      <div className="flex items-center justify-between">
                        <p className="font-semibold">{factor.label}</p>
                        <Badge variant="outline" className="text-xs">{factor.weight}</Badge>
                      </div>
                      <p className="text-sm text-muted-foreground">{factor.detail}</p>
                      <div className="flex items-center gap-2 mt-2">
                        <Progress value={factor.value * 100} className="h-2 flex-1" />
                        <span className="text-xs font-mono w-10 text-right">{Math.round(factor.value * 100)}%</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="timeline" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Launch Timeline</CardTitle>
              <CardDescription>Estimated time to production readiness</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-6">
                <div className="flex items-start gap-4">
                  <div className={`rounded-full p-2 ${metrics.verifiedFacts >= 250 ? "bg-green-100" : "bg-gray-100"}`}>
                    <Clock className="h-5 w-5" />
                  </div>
                  <div className="flex-1">
                    <p className="font-semibold">Week 1-2: Data Seeding Sprint</p>
                    <p className="text-sm text-muted-foreground">Seed 50% of verified data (250+ facts)</p>
                  </div>
                </div>

                <div className="flex items-start gap-4">
                  <div className={`rounded-full p-2 ${metrics.activeExperts >= 5 ? "bg-green-100" : "bg-gray-100"}`}>
                    <Clock className="h-5 w-5" />
                  </div>
                  <div className="flex-1">
                    <p className="font-semibold">Week 3: Expert Onboarding</p>
                    <p className="text-sm text-muted-foreground">Recruit & verify 5+ experts</p>
                  </div>
                </div>

                <div className="flex items-start gap-4">
                  <div className="rounded-full p-2 bg-gray-100">
                    <Clock className="h-5 w-5" />
                  </div>
                  <div className="flex-1">
                    <p className="font-semibold">Week 4: Beta Testing</p>
                    <p className="text-sm text-muted-foreground">10-20 real users, accuracy validation</p>
                  </div>
                </div>

                <div className="flex items-start gap-4">
                  <div className="rounded-full p-2 bg-gray-100">
                    <TrendingUp className="h-5 w-5" />
                  </div>
                  <div className="flex-1">
                    <p className="font-semibold">Week 5: Production Launch</p>
                    <p className="text-sm text-muted-foreground">Full launch with 95%+ accuracy</p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

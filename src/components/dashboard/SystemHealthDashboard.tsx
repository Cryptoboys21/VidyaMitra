import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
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
  Zap,
  CalendarIcon
} from "lucide-react";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";
import { format, startOfDay, endOfDay } from "date-fns";

interface SystemMetrics {
  totalStudents: number;
  activeExperts: number;
  pendingReviews: number;
  calibratedSubjects: number;
  verifiedFacts: number;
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
    avgCalibrationQuality: 0,
    lastCalibration: null,
    systemStatus: "warning",
    sessionsInRange: 0,
    testsInRange: 0,
    signupsInRange: 0,
    activeSessions: 0,
    totalSessions: 0,
    totalTests: 0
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

      const totalFacts = (constitutionalResult.count || 0) + (historicalResult.count || 0) + (caseResult.count || 0) + (economicResult.count || 0);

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

      let status: "healthy" | "warning" | "critical" = "healthy";
      if (totalFacts === 0 && avgQuality === 0) {
        status = "critical";
      } else if (totalFacts < 50 || avgQuality < 0.7) {
        status = "warning";
      }

      setMetrics({
        totalStudents: studentsResult.count || 0,
        activeExperts: expertsResult.count || 0,
        pendingReviews: reviewsResult.count || 0,
        calibratedSubjects: calibrationData?.length || 0,
        verifiedFacts: totalFacts,
        avgCalibrationQuality: avgQuality,
        lastCalibration: lastCalib,
        systemStatus: status,
        sessionsInRange: sessionsInRangeResult.count || 0,
        testsInRange: testsInRangeResult.count || 0,
        signupsInRange: signupsInRangeResult.count || 0,
        activeSessions: activeSessionsResult.count || 0,
        totalSessions: totalSessionsResult.count || 0,
        totalTests: totalTestsResult.count || 0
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
    ((metrics.verifiedFacts / 500) * 0.4 + 
     (metrics.activeExperts / 10) * 0.2 + 
     (metrics.avgCalibrationQuality) * 0.4) * 100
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
      <div className="flex flex-wrap items-center gap-2 mb-2">
        <span className="text-sm font-medium text-muted-foreground">Activity from</span>
        <Popover>
          <PopoverTrigger asChild>
            <Button variant="outline" size="sm" className={cn("w-[140px] justify-start text-left font-normal", !dateFrom && "text-muted-foreground")}>
              <CalendarIcon className="mr-2 h-4 w-4" />
              {format(dateFrom, "MMM d, yyyy")}
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-auto p-0" align="start">
            <Calendar
              mode="single"
              selected={dateFrom}
              onSelect={(d) => d && setDateFrom(startOfDay(d))}
              initialFocus
              className={cn("p-3 pointer-events-auto")}
            />
          </PopoverContent>
        </Popover>
        <span className="text-sm font-medium text-muted-foreground">to</span>
        <Popover>
          <PopoverTrigger asChild>
            <Button variant="outline" size="sm" className={cn("w-[140px] justify-start text-left font-normal", !dateTo && "text-muted-foreground")}>
              <CalendarIcon className="mr-2 h-4 w-4" />
              {format(dateTo, "MMM d, yyyy")}
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-auto p-0" align="start">
            <Calendar
              mode="single"
              selected={dateTo}
              onSelect={(d) => d && setDateTo(endOfDay(d))}
              initialFocus
              className={cn("p-3 pointer-events-auto")}
            />
          </PopoverContent>
        </Popover>
        <Button variant="ghost" size="sm" onClick={() => { setDateFrom(startOfDay(new Date())); setDateTo(endOfDay(new Date())); }}>
          Today
        </Button>
        <Button variant="ghost" size="sm" onClick={() => { const d = new Date(); setDateFrom(startOfDay(new Date(d.getTime() - 7 * 86400000))); setDateTo(endOfDay(d)); }}>
          Last 7 days
        </Button>
        <Button variant="ghost" size="sm" onClick={() => { const d = new Date(); setDateFrom(startOfDay(new Date(d.getTime() - 30 * 86400000))); setDateTo(endOfDay(d)); }}>
          Last 30 days
        </Button>
      </div>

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
              Target: 10-15 experts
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
              Target: 500+ facts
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
              <CardTitle>Production Blockers</CardTitle>
              <CardDescription>Critical issues preventing launch</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-3">
                <div className="flex items-start gap-3 p-3 border rounded-lg">
                  <AlertCircle className={`h-5 w-5 mt-0.5 ${metrics.verifiedFacts < 500 ? "text-red-600" : "text-green-600"}`} />
                  <div className="flex-1">
                    <p className="font-semibold">Verified Data Seeding</p>
                    <p className="text-sm text-muted-foreground">
                      {metrics.verifiedFacts} / 500 verified facts ({((metrics.verifiedFacts / 500) * 100).toFixed(0)}%)
                    </p>
                    <Progress value={(metrics.verifiedFacts / 500) * 100} className="mt-2 h-2" />
                  </div>
                </div>

                <div className="flex items-start gap-3 p-3 border rounded-lg">
                  <AlertCircle className={`h-5 w-5 mt-0.5 ${metrics.activeExperts < 10 ? "text-red-600" : "text-green-600"}`} />
                  <div className="flex-1">
                    <p className="font-semibold">Expert Recruitment</p>
                    <p className="text-sm text-muted-foreground">
                      {metrics.activeExperts} / 10 verified experts ({((metrics.activeExperts / 10) * 100).toFixed(0)}%)
                    </p>
                    <Progress value={(metrics.activeExperts / 10) * 100} className="mt-2 h-2" />
                  </div>
                </div>

                <div className="flex items-start gap-3 p-3 border rounded-lg">
                  <AlertCircle className={`h-5 w-5 mt-0.5 ${metrics.avgCalibrationQuality < 0.85 ? "text-yellow-600" : "text-green-600"}`} />
                  <div className="flex-1">
                    <p className="font-semibold">AI Calibration Quality</p>
                    <p className="text-sm text-muted-foreground">
                      {(metrics.avgCalibrationQuality * 100).toFixed(1)}% / 85% target
                    </p>
                    <Progress value={metrics.avgCalibrationQuality * 100} className="mt-2 h-2" />
                  </div>
                </div>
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

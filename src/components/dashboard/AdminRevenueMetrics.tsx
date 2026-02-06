import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { DateRangeFilter } from "./DateRangeFilter";
import { 
  IndianRupee, 
  Users, 
  TrendingUp, 
  CreditCard,
  RefreshCw,
  Crown,
  Star,
  Zap
} from "lucide-react";
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";
import { PieChart, Pie, Cell, ResponsiveContainer, BarChart, Bar, XAxis, YAxis } from "recharts";
import { startOfDay, endOfDay, subDays } from "date-fns";

interface RevenueMetrics {
  totalRevenue: number;
  monthlyRevenue: number;
  totalSubscriptions: number;
  activeSubscriptions: number;
  subscriptionsByPlan: Record<string, number>;
  totalQuestionsUsed: number;
  totalQuestionsLimit: number;
  recentPayments: Array<{
    id: string;
    amount: number;
    status: string;
    created_at: string;
  }>;
}

const PLAN_COLORS: Record<string, string> = {
  free: "#94a3b8",
  trial: "#60a5fa",
  basic: "#34d399",
  premium: "#a78bfa",
  unlimited: "#f472b6"
};

export const AdminRevenueMetrics = () => {
  const [dateFrom, setDateFrom] = useState<Date>(startOfDay(new Date(new Date().getFullYear(), new Date().getMonth(), 1)));
  const [dateTo, setDateTo] = useState<Date>(endOfDay(new Date()));
  const [metrics, setMetrics] = useState<RevenueMetrics>({
    totalRevenue: 0,
    monthlyRevenue: 0,
    totalSubscriptions: 0,
    activeSubscriptions: 0,
    subscriptionsByPlan: {},
    totalQuestionsUsed: 0,
    totalQuestionsLimit: 0,
    recentPayments: []
  });
  const [loading, setLoading] = useState(true);

  const fetchRevenueMetrics = async () => {
    setLoading(true);
    try {

      // Fetch all payments
      const { data: payments } = await supabase
        .from("payments")
        .select("id, amount, status, created_at")
        .eq("status", "completed")
        .order("created_at", { ascending: false });

      // Fetch subscriptions
      const { data: subscriptions } = await supabase
        .from("subscriptions")
        .select("id, plan_type, status, questions_used, questions_limit");

      // Calculate metrics
      const totalRevenue = payments?.reduce((sum, p) => sum + (p.amount || 0), 0) || 0;
      const rangePayments = payments?.filter(p => {
        const d = new Date(p.created_at);
        return d >= dateFrom && d <= dateTo;
      }) || [];
      const monthlyRevenue = rangePayments.reduce((sum, p) => sum + (p.amount || 0), 0);

      const activeSubscriptions = subscriptions?.filter(s => s.status === "active") || [];
      const planCounts: Record<string, number> = {};
      let totalQuestionsUsed = 0;
      let totalQuestionsLimit = 0;

      subscriptions?.forEach(sub => {
        const plan = sub.plan_type || "free";
        planCounts[plan] = (planCounts[plan] || 0) + 1;
        totalQuestionsUsed += sub.questions_used || 0;
        totalQuestionsLimit += sub.questions_limit || 0;
      });

      setMetrics({
        totalRevenue,
        monthlyRevenue,
        totalSubscriptions: subscriptions?.length || 0,
        activeSubscriptions: activeSubscriptions.length,
        subscriptionsByPlan: planCounts,
        totalQuestionsUsed,
        totalQuestionsLimit,
        recentPayments: (payments || []).slice(0, 5)
      });
    } catch (error) {
      console.error("Error fetching revenue metrics:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRevenueMetrics();
    const interval = setInterval(fetchRevenueMetrics, 60000);
    return () => clearInterval(interval);
  }, [dateFrom, dateTo]);

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0
    }).format(amount);
  };

  const pieData = Object.entries(metrics.subscriptionsByPlan).map(([plan, count]) => ({
    name: plan.charAt(0).toUpperCase() + plan.slice(1),
    value: count,
    fill: PLAN_COLORS[plan] || "#6b7280"
  }));

  const getPlanIcon = (plan: string) => {
    switch (plan.toLowerCase()) {
      case "premium": return <Crown className="h-4 w-4" />;
      case "unlimited": return <Star className="h-4 w-4" />;
      case "basic": return <Zap className="h-4 w-4" />;
      default: return <Users className="h-4 w-4" />;
    }
  };

  const quotaUsagePercent = metrics.totalQuestionsLimit > 0 
    ? (metrics.totalQuestionsUsed / metrics.totalQuestionsLimit) * 100 
    : 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold">Revenue & Subscriptions</h2>
            <p className="text-muted-foreground">Financial metrics and subscription analytics</p>
          </div>
          <Button variant="outline" size="sm" onClick={fetchRevenueMetrics} disabled={loading}>
            <RefreshCw className={`h-4 w-4 mr-2 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </Button>
        </div>
        <DateRangeFilter
          dateFrom={dateFrom}
          dateTo={dateTo}
          onDateFromChange={setDateFrom}
          onDateToChange={setDateTo}
        />
      </div>

      {/* Key Revenue Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Revenue</CardTitle>
            <IndianRupee className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatCurrency(metrics.totalRevenue)}</div>
            <p className="text-xs text-muted-foreground">All time earnings</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">This Month</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatCurrency(metrics.monthlyRevenue)}</div>
            <p className="text-xs text-muted-foreground">Revenue in selected range</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active Subscriptions</CardTitle>
            <CreditCard className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{metrics.activeSubscriptions}</div>
            <p className="text-xs text-muted-foreground">
              of {metrics.totalSubscriptions} total
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Questions Used</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {metrics.totalQuestionsUsed.toLocaleString()}
            </div>
            <p className="text-xs text-muted-foreground">
              of {metrics.totalQuestionsLimit.toLocaleString()} quota
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Subscription Distribution & Usage */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Subscription Distribution</CardTitle>
            <CardDescription>Active plans breakdown</CardDescription>
          </CardHeader>
          <CardContent>
            {pieData.length > 0 ? (
              <div className="flex items-center gap-6">
                <div className="w-[200px] h-[200px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={pieData}
                        cx="50%"
                        cy="50%"
                        innerRadius={50}
                        outerRadius={80}
                        paddingAngle={2}
                        dataKey="value"
                      >
                        {pieData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.fill} />
                        ))}
                      </Pie>
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="flex-1 space-y-3">
                  {pieData.map((entry) => (
                    <div key={entry.name} className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div 
                          className="w-3 h-3 rounded-full" 
                          style={{ backgroundColor: entry.fill }}
                        />
                        <span className="text-sm font-medium">{entry.name}</span>
                      </div>
                      <Badge variant="secondary">{entry.value}</Badge>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="text-center text-muted-foreground py-8">
                <CreditCard className="h-8 w-8 mx-auto mb-2 opacity-50" />
                <p>No subscription data available</p>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Platform Quota Usage</CardTitle>
            <CardDescription>Overall question usage across all users</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span>Questions Used</span>
                <span className="font-mono">
                  {metrics.totalQuestionsUsed.toLocaleString()} / {metrics.totalQuestionsLimit.toLocaleString()}
                </span>
              </div>
              <Progress value={quotaUsagePercent} className="h-3" />
              <p className="text-xs text-muted-foreground">
                {quotaUsagePercent.toFixed(1)}% of total quota used
              </p>
            </div>

            <div className="space-y-3">
              <h4 className="text-sm font-semibold">Plan Breakdown</h4>
              {Object.entries(metrics.subscriptionsByPlan).map(([plan, count]) => (
                <div key={plan} className="flex items-center justify-between p-2 border rounded-lg">
                  <div className="flex items-center gap-2">
                    {getPlanIcon(plan)}
                    <span className="text-sm capitalize">{plan}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant="outline">{count} users</Badge>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Recent Payments */}
      <Card>
        <CardHeader>
          <CardTitle>Recent Payments</CardTitle>
          <CardDescription>Latest completed transactions</CardDescription>
        </CardHeader>
        <CardContent>
          {metrics.recentPayments.length > 0 ? (
            <div className="space-y-3">
              {metrics.recentPayments.map((payment) => (
                <div 
                  key={payment.id} 
                  className="flex items-center justify-between p-3 border rounded-lg"
                >
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-green-100 rounded-full">
                      <IndianRupee className="h-4 w-4 text-green-600" />
                    </div>
                    <div>
                      <p className="font-medium">{formatCurrency(payment.amount)}</p>
                      <p className="text-xs text-muted-foreground">
                        {new Date(payment.created_at).toLocaleDateString("en-IN", {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                          hour: "2-digit",
                          minute: "2-digit"
                        })}
                      </p>
                    </div>
                  </div>
                  <Badge variant="default" className="bg-green-600">
                    {payment.status}
                  </Badge>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center text-muted-foreground py-8">
              <IndianRupee className="h-8 w-8 mx-auto mb-2 opacity-50" />
              <p>No payments recorded yet</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

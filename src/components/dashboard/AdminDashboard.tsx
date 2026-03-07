import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { SystemHealthDashboard } from "./SystemHealthDashboard";
import { CalibrationMonitoringDashboard } from "./CalibrationMonitoringDashboard";
import { ThresholdManagementDashboard } from "./ThresholdManagementDashboard";
import { AIPromptOptimizationDashboard } from "./AIPromptOptimizationDashboard";
import { ValidationMetricsDashboard } from "./ValidationMetricsDashboard";
import { VerifiedDataSeedingDashboard } from "./VerifiedDataSeedingDashboard";
import { BulkDataImporter } from "./BulkDataImporter";
import { DataExtractionTool } from "./DataExtractionTool";
import { DataQualityDashboard } from "./DataQualityDashboard";
import { FeedbackDashboard } from "./FeedbackDashboard";
import { AdminReferenceWorkflow } from "./AdminReferenceWorkflow";
import { DNAAnalyticsDashboard } from "./DNAAnalyticsDashboard";
import { AdminLiveActivityFeed } from "./AdminLiveActivityFeed";
import { AdminRevenueMetrics } from "./AdminRevenueMetrics";
import { TutorAnalyticsDashboard } from "./TutorAnalyticsDashboard";
import { AdminEngagementMetrics } from "./AdminEngagementMetrics";
import { DrishtiMetricsDashboard } from "./DrishtiMetricsDashboard";
import { 
  LayoutDashboard, 
  Activity, 
  BarChart3, 
  Database,
  Upload,
  Sparkles,
  CheckCircle2,
  MessageSquare,
  Brain,
  BookOpen,
  Dna,
  Zap,
  Users,
  IndianRupee,
  GraduationCap,
  Eye
} from "lucide-react";

export const AdminDashboard = () => {
  return (
    <div className="container mx-auto py-6">
      <div className="mb-6">
        <h1 className="text-4xl font-bold mb-2">Admin Control Panel</h1>
        <p className="text-muted-foreground">
          Comprehensive platform management, monitoring, and configuration
        </p>
      </div>

      <Tabs defaultValue="health" className="space-y-6">
        <TabsList className="flex flex-wrap h-auto gap-1 p-2 bg-muted/50 rounded-lg">
          <TabsTrigger value="health" className="flex items-center gap-2 px-3 py-2">
            <LayoutDashboard className="h-4 w-4" />
            <span className="hidden sm:inline">Health</span>
          </TabsTrigger>
          <TabsTrigger value="activity" className="flex items-center gap-2 px-3 py-2">
            <Zap className="h-4 w-4" />
            <span className="hidden sm:inline">Live Activity</span>
          </TabsTrigger>
          <TabsTrigger value="engagement" className="flex items-center gap-2 px-3 py-2">
            <Users className="h-4 w-4" />
            <span className="hidden sm:inline">Engagement</span>
          </TabsTrigger>
          <TabsTrigger value="tutors" className="flex items-center gap-2 px-3 py-2">
            <GraduationCap className="h-4 w-4" />
            <span className="hidden sm:inline">Tutors</span>
          </TabsTrigger>
          <TabsTrigger value="revenue" className="flex items-center gap-2 px-3 py-2">
            <IndianRupee className="h-4 w-4" />
            <span className="hidden sm:inline">Revenue</span>
          </TabsTrigger>
          <TabsTrigger value="references" className="flex items-center gap-2 px-3 py-2">
            <BookOpen className="h-4 w-4" />
            <span className="hidden sm:inline">References</span>
          </TabsTrigger>
          <TabsTrigger value="ai-learning" className="flex items-center gap-2 px-3 py-2">
            <Activity className="h-4 w-4" />
            <span className="hidden sm:inline">AI Learning</span>
          </TabsTrigger>
          <TabsTrigger value="prompts" className="flex items-center gap-2 px-3 py-2">
            <Brain className="h-4 w-4" />
            <span className="hidden sm:inline">Prompts</span>
          </TabsTrigger>
          <TabsTrigger value="metrics" className="flex items-center gap-2 px-3 py-2">
            <BarChart3 className="h-4 w-4" />
            <span className="hidden sm:inline">Metrics</span>
          </TabsTrigger>
          <TabsTrigger value="data" className="flex items-center gap-2 px-3 py-2">
            <Database className="h-4 w-4" />
            <span className="hidden sm:inline">Manual Data</span>
          </TabsTrigger>
          <TabsTrigger value="bulk-import" className="flex items-center gap-2 px-3 py-2">
            <Upload className="h-4 w-4" />
            <span className="hidden sm:inline">Bulk Import</span>
          </TabsTrigger>
          <TabsTrigger value="extraction" className="flex items-center gap-2 px-3 py-2">
            <Sparkles className="h-4 w-4" />
            <span className="hidden sm:inline">AI Extract</span>
          </TabsTrigger>
          <TabsTrigger value="quality" className="flex items-center gap-2 px-3 py-2">
            <CheckCircle2 className="h-4 w-4" />
            <span className="hidden sm:inline">Quality</span>
          </TabsTrigger>
          <TabsTrigger value="feedback" className="flex items-center gap-2 px-3 py-2">
            <MessageSquare className="h-4 w-4" />
            <span className="hidden sm:inline">Feedback</span>
          </TabsTrigger>
          <TabsTrigger value="dna-analytics" className="flex items-center gap-2 px-3 py-2">
            <Dna className="h-4 w-4" />
            <span className="hidden sm:inline">DNA Analytics</span>
          </TabsTrigger>
          <TabsTrigger value="drishti-metrics" className="flex items-center gap-2 px-3 py-2">
            <Eye className="h-4 w-4" />
            <span className="hidden sm:inline">Drishti</span>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="health" className="space-y-4">
          <SystemHealthDashboard />
        </TabsContent>

        <TabsContent value="activity" className="space-y-4">
          <AdminLiveActivityFeed />
        </TabsContent>

        <TabsContent value="engagement" className="space-y-4">
          <AdminEngagementMetrics />
        </TabsContent>

        <TabsContent value="tutors" className="space-y-4">
          <TutorAnalyticsDashboard />
        </TabsContent>

        <TabsContent value="revenue" className="space-y-4">
          <AdminRevenueMetrics />
        </TabsContent>

        <TabsContent value="references" className="space-y-6">
          <AdminReferenceWorkflow />
        </TabsContent>

        <TabsContent value="ai-learning" className="space-y-6">
          <div className="space-y-4">
            <div className="bg-primary/10 border border-primary/20 rounded-lg p-4">
              <h3 className="font-semibold text-lg mb-2">Pure AI Self-Improvement System</h3>
              <p className="text-sm text-muted-foreground">
                Our platform uses advanced machine learning to continuously improve without human intervention. 
                The AI learns from student outcomes, adjusts its confidence thresholds, and optimizes teaching strategies automatically.
              </p>
            </div>
            <CalibrationMonitoringDashboard />
            <ThresholdManagementDashboard />
          </div>
        </TabsContent>

        <TabsContent value="prompts" className="space-y-6">
          <AIPromptOptimizationDashboard />
        </TabsContent>

        <TabsContent value="metrics" className="space-y-4">
          <ValidationMetricsDashboard />
        </TabsContent>

        <TabsContent value="data" className="space-y-4">
          <VerifiedDataSeedingDashboard />
        </TabsContent>

        <TabsContent value="bulk-import" className="space-y-4">
          <BulkDataImporter />
        </TabsContent>

        <TabsContent value="extraction" className="space-y-4">
          <DataExtractionTool />
        </TabsContent>

        <TabsContent value="quality" className="space-y-4">
          <DataQualityDashboard />
        </TabsContent>

        <TabsContent value="feedback" className="space-y-4">
          <FeedbackDashboard />
        </TabsContent>

        <TabsContent value="dna-analytics" className="space-y-4">
          <DNAAnalyticsDashboard />
        </TabsContent>

        <TabsContent value="drishti-metrics" className="space-y-4">
          <DrishtiMetricsDashboard />
        </TabsContent>
      </Tabs>
    </div>
  );
};

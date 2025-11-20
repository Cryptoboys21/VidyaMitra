import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { SystemHealthDashboard } from "./SystemHealthDashboard";
import { ExpertManagementDashboard } from "./ExpertManagementDashboard";
import { CalibrationMonitoringDashboard } from "./CalibrationMonitoringDashboard";
import { ThresholdManagementDashboard } from "./ThresholdManagementDashboard";
import { ValidationMetricsDashboard } from "./ValidationMetricsDashboard";
import { VerifiedDataSeedingDashboard } from "./VerifiedDataSeedingDashboard";
import { ExpertReviewDashboard } from "./ExpertReviewDashboard";
import { BulkDataImporter } from "./BulkDataImporter";
import { DataExtractionTool } from "./DataExtractionTool";
import { DataQualityDashboard } from "./DataQualityDashboard";
import { FeedbackDashboard } from "./FeedbackDashboard";
import { ExpertRecruitmentProgress } from "./ExpertRecruitmentProgress";
import { 
  LayoutDashboard, 
  Users, 
  Activity, 
  Settings, 
  BarChart3, 
  Database,
  FileCheck,
  Upload,
  Sparkles,
  CheckCircle2,
  MessageSquare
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
        <TabsList className="grid grid-cols-3 lg:grid-cols-11 gap-2">
          <TabsTrigger value="health" className="flex items-center gap-2">
            <LayoutDashboard className="h-4 w-4" />
            <span className="hidden sm:inline">Health</span>
          </TabsTrigger>
          <TabsTrigger value="recruitment" className="flex items-center gap-2">
            <Users className="h-4 w-4" />
            <span className="hidden sm:inline">Recruitment</span>
          </TabsTrigger>
          <TabsTrigger value="experts" className="flex items-center gap-2">
            <Users className="h-4 w-4" />
            <span className="hidden sm:inline">Experts</span>
          </TabsTrigger>
          <TabsTrigger value="reviews" className="flex items-center gap-2">
            <FileCheck className="h-4 w-4" />
            <span className="hidden sm:inline">Reviews</span>
          </TabsTrigger>
          <TabsTrigger value="calibration" className="flex items-center gap-2">
            <Activity className="h-4 w-4" />
            <span className="hidden sm:inline">Calibration</span>
          </TabsTrigger>
          <TabsTrigger value="thresholds" className="flex items-center gap-2">
            <Settings className="h-4 w-4" />
            <span className="hidden sm:inline">Thresholds</span>
          </TabsTrigger>
          <TabsTrigger value="metrics" className="flex items-center gap-2">
            <BarChart3 className="h-4 w-4" />
            <span className="hidden sm:inline">Metrics</span>
          </TabsTrigger>
          <TabsTrigger value="data" className="flex items-center gap-2">
            <Database className="h-4 w-4" />
            <span className="hidden sm:inline">Manual Data</span>
          </TabsTrigger>
          <TabsTrigger value="bulk-import" className="flex items-center gap-2">
            <Upload className="h-4 w-4" />
            <span className="hidden sm:inline">Bulk Import</span>
          </TabsTrigger>
          <TabsTrigger value="extraction" className="flex items-center gap-2">
            <Sparkles className="h-4 w-4" />
            <span className="hidden sm:inline">AI Extract</span>
          </TabsTrigger>
          <TabsTrigger value="quality" className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4" />
            <span className="hidden sm:inline">Quality</span>
          </TabsTrigger>
          <TabsTrigger value="feedback" className="flex items-center gap-2">
            <MessageSquare className="h-4 w-4" />
            <span className="hidden sm:inline">Feedback</span>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="health" className="space-y-4">
          <SystemHealthDashboard />
        </TabsContent>

        <TabsContent value="recruitment" className="space-y-4">
          <ExpertRecruitmentProgress />
        </TabsContent>

        <TabsContent value="experts" className="space-y-4">
          <ExpertManagementDashboard />
        </TabsContent>

        <TabsContent value="reviews" className="space-y-4">
          <ExpertReviewDashboard />
        </TabsContent>

        <TabsContent value="calibration" className="space-y-4">
          <CalibrationMonitoringDashboard />
        </TabsContent>

        <TabsContent value="thresholds" className="space-y-4">
          <ThresholdManagementDashboard />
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
      </Tabs>
    </div>
  );
};

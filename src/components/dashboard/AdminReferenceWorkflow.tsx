import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Progress } from "@/components/ui/progress";
import { toast } from "sonner";
import { 
  BookOpen, 
  FileText, 
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  BarChart3,
  Users
} from "lucide-react";
import ReferenceTextbookManager from "./ReferenceTextbookManager";
import { ReferenceTopicManager } from "./ReferenceTopicManager";
import { ReferenceTopicUploader } from "./ReferenceTopicUploader";

interface ReferenceStats {
  total: number;
  withIndex: number;
  withTopics: number;
  published: number;
}

interface RecentReference {
  id: string;
  book_title: string;
  subject: string;
  grade_level: string;
  status: string;
  topics_complete: boolean;
  total_chapters: number;
  topics_count: number;
}

export const AdminReferenceWorkflow = () => {
  const [stats, setStats] = useState<ReferenceStats>({ total: 0, withIndex: 0, withTopics: 0, published: 0 });
  const [recentReferences, setRecentReferences] = useState<RecentReference[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("overview");

  const loadStats = useCallback(async () => {
    try {
      // Get all references
      const { data: references, error } = await supabase
        .from('curriculum_textbook_references')
        .select('id, book_title, subject, grade_level, status, topics_complete, total_chapters, chapters')
        .order('created_at', { ascending: false })
        .limit(10);

      if (error) throw error;

      // Get topic counts per reference
      const { data: topicCounts, error: topicError } = await supabase
        .from('reference_chapter_topics')
        .select('reference_textbook_id');

      if (topicError) throw topicError;

      // Count topics per reference
      const topicCountMap = new Map<string, number>();
      (topicCounts || []).forEach((t: any) => {
        const count = topicCountMap.get(t.reference_textbook_id) || 0;
        topicCountMap.set(t.reference_textbook_id, count + 1);
      });

      // Calculate stats
      const total = references?.length || 0;
      const withIndex = references?.filter(r => r.total_chapters > 0).length || 0;
      const withTopics = references?.filter(r => topicCountMap.get(r.id) || 0 > 0).length || 0;
      const published = references?.filter(r => r.status === 'published').length || 0;

      setStats({ total, withIndex, withTopics, published });

      // Set recent references with topic counts
      const recentWithCounts = (references || []).map(r => ({
        ...r,
        topics_count: topicCountMap.get(r.id) || 0
      }));
      setRecentReferences(recentWithCounts);

    } catch (e: any) {
      console.error('Failed to load stats:', e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadStats();
  }, [loadStats]);

  const getStatusBadge = (ref: RecentReference) => {
    if (ref.status === 'published') {
      return <Badge className="bg-green-500">Published</Badge>;
    }
    if (ref.topics_count > 0 && ref.topics_complete) {
      return <Badge className="bg-blue-500">Topics Complete</Badge>;
    }
    if (ref.topics_count > 0) {
      return <Badge variant="secondary">Has Topics</Badge>;
    }
    if (ref.total_chapters > 0) {
      return <Badge variant="outline">Index Only</Badge>;
    }
    return <Badge variant="destructive">Draft</Badge>;
  };

  const getNextAction = (ref: RecentReference) => {
    if (ref.total_chapters === 0) {
      return { label: "Upload Index", tab: "index" };
    }
    if (ref.topics_count === 0) {
      return { label: "Add Topics", tab: "topics" };
    }
    if (!ref.topics_complete) {
      return { label: "Complete Topics", tab: "manage-topics" };
    }
    if (ref.status !== 'published') {
      return { label: "Publish", tab: "manage-topics" };
    }
    return null;
  };

  return (
    <div className="space-y-6">
      {/* Status Overview */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <BarChart3 className="h-5 w-5" />
            Reference Content Status
          </CardTitle>
          <CardDescription>
            Sequential workflow: Upload Index → Add Topics → Map to Students
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
            <div className="text-center p-4 bg-muted/50 rounded-lg">
              <div className="text-3xl font-bold">{stats.total}</div>
              <div className="text-sm text-muted-foreground">Total References</div>
            </div>
            <div className="text-center p-4 bg-blue-500/10 rounded-lg">
              <div className="text-3xl font-bold text-blue-600">{stats.withIndex}</div>
              <div className="text-sm text-muted-foreground">With Index</div>
            </div>
            <div className="text-center p-4 bg-amber-500/10 rounded-lg">
              <div className="text-3xl font-bold text-amber-600">{stats.withTopics}</div>
              <div className="text-sm text-muted-foreground">With Topics</div>
            </div>
            <div className="text-center p-4 bg-green-500/10 rounded-lg">
              <div className="text-3xl font-bold text-green-600">{stats.published}</div>
              <div className="text-sm text-muted-foreground">Published</div>
            </div>
          </div>

          {/* Workflow Steps */}
          <div className="flex items-center justify-between bg-muted/30 p-4 rounded-lg">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-sm font-bold">1</div>
              <span className="font-medium">Upload Index</span>
            </div>
            <ArrowRight className="h-4 w-4 text-muted-foreground" />
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-sm font-bold">2</div>
              <span className="font-medium">Add Topics</span>
            </div>
            <ArrowRight className="h-4 w-4 text-muted-foreground" />
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-sm font-bold">3</div>
              <span className="font-medium">Configure AI Tutor</span>
            </div>
            <ArrowRight className="h-4 w-4 text-muted-foreground" />
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-sm font-bold">4</div>
              <span className="font-medium">Publish</span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Main Workflow Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="overview" className="flex items-center gap-2">
            <BarChart3 className="h-4 w-4" />
            <span className="hidden sm:inline">Overview</span>
          </TabsTrigger>
          <TabsTrigger value="index" className="flex items-center gap-2">
            <BookOpen className="h-4 w-4" />
            <span className="hidden sm:inline">1. Upload Index</span>
          </TabsTrigger>
          <TabsTrigger value="topics" className="flex items-center gap-2">
            <FileText className="h-4 w-4" />
            <span className="hidden sm:inline">2. Upload Topics</span>
          </TabsTrigger>
          <TabsTrigger value="manage-topics" className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4" />
            <span className="hidden sm:inline">3. Manage & Publish</span>
          </TabsTrigger>
        </TabsList>

        {/* Overview Tab */}
        <TabsContent value="overview" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Recent References - Next Actions</CardTitle>
              <CardDescription>
                References that need attention
              </CardDescription>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="text-center py-8 text-muted-foreground">Loading...</div>
              ) : recentReferences.length === 0 ? (
                <div className="text-center py-8">
                  <BookOpen className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                  <p className="text-muted-foreground mb-4">No reference textbooks yet</p>
                  <Button onClick={() => setActiveTab("index")}>
                    Upload First Reference
                  </Button>
                </div>
              ) : (
                <div className="space-y-3">
                  {recentReferences.map((ref) => {
                    const nextAction = getNextAction(ref);
                    return (
                      <div 
                        key={ref.id} 
                        className="flex items-center justify-between p-4 border rounded-lg hover:bg-muted/50 transition-colors"
                      >
                        <div className="flex-1">
                          <div className="font-medium">{ref.book_title}</div>
                          <div className="text-sm text-muted-foreground">
                            {ref.subject} • Grade {ref.grade_level} • {ref.total_chapters} chapters • {ref.topics_count} topics
                          </div>
                        </div>
                        <div className="flex items-center gap-3">
                          {getStatusBadge(ref)}
                          {nextAction && (
                            <Button 
                              size="sm" 
                              variant="outline"
                              onClick={() => setActiveTab(nextAction.tab)}
                            >
                              {nextAction.label}
                              <ArrowRight className="h-3 w-3 ml-1" />
                            </Button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Step 1: Upload Index */}
        <TabsContent value="index" className="space-y-4">
          <Card className="border-primary/20 bg-primary/5">
            <CardContent className="pt-6">
              <div className="flex items-start gap-4">
                <div className="w-10 h-10 rounded-full bg-primary text-primary-foreground flex items-center justify-center font-bold">1</div>
                <div>
                  <h3 className="font-semibold text-lg">Step 1: Upload Index</h3>
                  <p className="text-muted-foreground">
                    Upload images of the textbook's table of contents. AI will extract chapters automatically.
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
          <ReferenceTextbookManager />
        </TabsContent>

        {/* Step 2: Upload Topics */}
        <TabsContent value="topics" className="space-y-4">
          <Card className="border-primary/20 bg-primary/5">
            <CardContent className="pt-6">
              <div className="flex items-start gap-4">
                <div className="w-10 h-10 rounded-full bg-primary text-primary-foreground flex items-center justify-center font-bold">2</div>
                <div>
                  <h3 className="font-semibold text-lg">Step 2: Upload Topics</h3>
                  <p className="text-muted-foreground">
                    After uploading the index, add detailed topics for each chapter. You can upload topic images, enter manually, or use AI to generate topics.
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
          <ReferenceTopicUploader onComplete={() => {
            loadStats();
            setActiveTab("manage-topics");
          }} />
        </TabsContent>

        {/* Step 3: Manage & Publish */}
        <TabsContent value="manage-topics" className="space-y-4">
          <Card className="border-primary/20 bg-primary/5">
            <CardContent className="pt-6">
              <div className="flex items-start gap-4">
                <div className="w-10 h-10 rounded-full bg-primary text-primary-foreground flex items-center justify-center font-bold">3</div>
                <div>
                  <h3 className="font-semibold text-lg">Step 3: Manage Topics & Publish</h3>
                  <p className="text-muted-foreground">
                    Review and edit topics, configure AI tutor settings, and publish the reference for student use.
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
          <ReferenceTopicManager />
        </TabsContent>
      </Tabs>
    </div>
  );
};

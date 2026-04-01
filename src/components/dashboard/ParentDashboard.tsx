import { useEffect, useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Bell, BookOpen, Brain, BarChart3, Target, Settings, LayoutDashboard, Eye } from "lucide-react";
import DailyReportSettings from "./DailyReportSettings";
import EmailPreferences from "./EmailPreferences";
import { BaselineGradeDisplay } from "./BaselineGradeDisplay";
import { LearningVelocityReport } from "./LearningVelocityReport";
import { GradeTrendChart } from "./GradeTrendChart";
import { ParentLearningInsights } from "./ParentLearningInsights";
import { ParentStudyAnalytics } from "./ParentStudyAnalytics";
import { ParentMasteryAnalytics } from "./ParentMasteryAnalytics";
import { ParentDNAInsights } from "./ParentDNAInsights";
import { ParentGradePredictions } from "./ParentGradePredictions";
import { useTranslation } from "@/hooks/useTranslation";
import { ParentNotebookAnalysis } from "./ParentNotebookAnalysis";

interface ParentDashboardProps {
  profile: any;
}

export default function ParentDashboard({ profile }: ParentDashboardProps) {
  const { t } = useTranslation();
  const [students, setStudents] = useState<any[]>([]);
  const [selectedStudent, setSelectedStudent] = useState<any>(null);
  const [studentEmail, setStudentEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [realtimeNotifications, setRealtimeNotifications] = useState<any[]>([]);
  const [showLinkForm, setShowLinkForm] = useState(false);

  useEffect(() => {
    loadStudents();
  }, []);

  useEffect(() => {
    if (selectedStudent) {
      const cleanup = setupRealtimeSubscription(selectedStudent.id);
      return cleanup;
    }
  }, [selectedStudent]);

  const setupRealtimeSubscription = (studentId: string) => {
    const questionsChannel = supabase
      .channel(`questions-${studentId}`)
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "questions", filter: `student_id=eq.${studentId}` },
        (payload) => {
          const newQuestion = payload.new as any;
          setRealtimeNotifications((prev) => [
            {
              type: "question",
              message: `${selectedStudent?.full_name} asked a question in ${newQuestion.subject}`,
              timestamp: new Date(),
            },
            ...prev.slice(0, 4),
          ]);
          toast.info(`${selectedStudent?.full_name} asked a new question!`);
        }
      )
      .subscribe();

    const gradesChannel = supabase
      .channel(`grades-${studentId}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "student_grades", filter: `student_id=eq.${studentId}` },
        (payload) => {
          const grade = payload.new as any;
          if (payload.eventType === "INSERT") {
            setRealtimeNotifications((prev) => [
              {
                type: "grade",
                message: `${selectedStudent?.full_name} received a new grade in ${grade.subject}: ${grade.percentage}%`,
                timestamp: new Date(),
              },
              ...prev.slice(0, 4),
            ]);
          }
        }
      )
      .subscribe();

    const masteryChannel = supabase
      .channel(`mastery-${studentId}`)
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "mastery_test_sessions", filter: `student_id=eq.${studentId}` },
        (payload) => {
          const test = payload.new as any;
          if (test.status === "completed") {
            const passed = (test.score || 0) >= 70;
            setRealtimeNotifications((prev) => [
              {
                type: "mastery",
                message: `${selectedStudent?.full_name} ${passed ? "passed" : "attempted"} mastery test: ${test.topic} (${test.score}%)`,
                timestamp: new Date(),
              },
              ...prev.slice(0, 4),
            ]);
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(questionsChannel);
      supabase.removeChannel(gradesChannel);
      supabase.removeChannel(masteryChannel);
    };
  };

  const loadStudents = async () => {
    try {
      const { data: relationships, error } = await supabase
        .from("parent_students")
        .select("student:profiles!parent_students_student_id_fkey(*)")
        .eq("parent_id", profile.id);

      if (error) throw error;
      const studentsList = relationships?.map((r) => r.student) || [];
      setStudents(studentsList);
      if (studentsList.length > 0 && !selectedStudent) {
        setSelectedStudent(studentsList[0]);
      }
    } catch (error: any) {
      console.error("Error loading students:", error);
      toast.error(t("parentDashboard.failedLoadStudents"));
    }
  };

  const linkStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const trimmedEmail = studentEmail.trim().toLowerCase();
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(trimmedEmail)) throw new Error("Please enter a valid email address.");

      const { data: response, error: findError } = await supabase.functions.invoke("find-student-by-email", {
        body: { email: trimmedEmail },
      });

      if (findError) throw new Error("Failed to search for student account.");
      if (!response?.student) throw new Error(response?.error || `No student account found for ${trimmedEmail}`);

      const studentProfile = response.student;
      if (studentProfile.id === profile.id) throw new Error("You cannot link your own account as a student.");
      if (studentProfile.role !== "student") throw new Error("This account is not a student account.");

      // Check if already linked
      const { data: existingLink } = await supabase
        .from("parent_students")
        .select("id")
        .eq("parent_id", profile.id)
        .eq("student_id", studentProfile.id)
        .maybeSingle();
      if (existingLink) throw new Error("This student is already linked to your account.");

      // Check if request already pending
      const { data: existingRequest } = await supabase
        .from("parent_link_requests")
        .select("id, status")
        .eq("parent_id", profile.id)
        .eq("student_id", studentProfile.id)
        .maybeSingle();
      if (existingRequest?.status === "pending") throw new Error("A link request is already pending for this student.");

      // Create a link REQUEST (not a direct link) — student must approve
      const { error: requestError } = await supabase.from("parent_link_requests").upsert({
        parent_id: profile.id,
        student_id: studentProfile.id,
        status: "pending",
      }, { onConflict: "parent_id,student_id" });
      if (requestError) throw new Error("Failed to send link request.");

      toast.success("Link request sent! The student must approve it from their dashboard.");
      setStudentEmail("");
      setShowLinkForm(false);
    } catch (error: any) {
      toast.error(error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-3xl font-bold mb-2">
          {t("parentDashboard.welcome").replace("{name}", profile.full_name)}
        </h2>
        <p className="text-muted-foreground">{t("parentDashboard.monitorDesc")}</p>
      </div>

      {/* Link Child Form */}
      {students.length === 0 || showLinkForm ? (
        <Card>
          <CardHeader>
            <CardTitle>{t("parentDashboard.linkChildAccount")}</CardTitle>
            <CardDescription>{t("parentDashboard.linkChildDesc")}</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={linkStudent} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="student-email">{t("parentDashboard.studentEmail")}</Label>
                <Input
                  id="student-email"
                  type="email"
                  value={studentEmail}
                  onChange={(e) => setStudentEmail(e.target.value)}
                  placeholder={t("parentDashboard.emailPlaceholder")}
                  required
                />
              </div>
              <div className="flex gap-2">
                <Button type="submit" disabled={loading}>
                  {loading ? t("parentDashboard.linking") : t("parentDashboard.linkStudent")}
                </Button>
                {students.length > 0 && (
                  <Button type="button" variant="outline" onClick={() => setShowLinkForm(false)}>
                    Cancel
                  </Button>
                )}
              </div>
            </form>
          </CardContent>
        </Card>
      ) : null}

      {/* Student Selector */}
      {students.length > 0 && (
        <>
          <Card>
            <CardHeader>
              <CardTitle className="flex justify-between items-center">
                <span>{t("parentDashboard.yourChildren")}</span>
                {!showLinkForm && (
                  <Button variant="outline" size="sm" onClick={() => setShowLinkForm(true)}>
                    + Add Another Child
                  </Button>
                )}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-2">
                {students.map((student) => (
                  <Button
                    key={student.id}
                    variant={selectedStudent?.id === student.id ? "default" : "outline"}
                    onClick={() => setSelectedStudent(student)}
                  >
                    {student.full_name} (Grade {student.grade})
                  </Button>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Main Tabbed Dashboard */}
          {selectedStudent && (
            <Tabs defaultValue="overview" className="w-full">
              <TabsList className="w-full flex flex-wrap justify-start gap-1">
                <TabsTrigger value="overview" className="flex items-center gap-1.5">
                  <LayoutDashboard className="h-4 w-4" />
                  Overview
                </TabsTrigger>
                <TabsTrigger value="study" className="flex items-center gap-1.5">
                  <BookOpen className="h-4 w-4" />
                  Study Activity
                </TabsTrigger>
                <TabsTrigger value="mastery" className="flex items-center gap-1.5">
                  <Target className="h-4 w-4" />
                  Mastery Tests
                </TabsTrigger>
                <TabsTrigger value="dna" className="flex items-center gap-1.5">
                  <Brain className="h-4 w-4" />
                  Learning DNA
                </TabsTrigger>
                <TabsTrigger value="grades" className="flex items-center gap-1.5">
                  <BarChart3 className="h-4 w-4" />
                  Grades
                </TabsTrigger>
                <TabsTrigger value="notebook" className="flex items-center gap-1.5">
                  <Eye className="h-4 w-4" />
                  Notebook
                </TabsTrigger>
                <TabsTrigger value="settings" className="flex items-center gap-1.5">
                  <Settings className="h-4 w-4" />
                  Settings
                </TabsTrigger>
              </TabsList>

              {/* Overview Tab */}
              <TabsContent value="overview" className="space-y-6 mt-4">
                {realtimeNotifications.length > 0 && (
                  <Card className="bg-primary/5 border-primary/20">
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2 text-lg">
                        <Bell className="w-5 h-5" />
                        Recent Activity
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-2">
                        {realtimeNotifications.map((notif, idx) => (
                          <div key={idx} className="text-sm flex justify-between items-center">
                            <span>{notif.message}</span>
                            <span className="text-muted-foreground text-xs">
                              {notif.timestamp.toLocaleTimeString()}
                            </span>
                          </div>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                )}

                <ParentLearningInsights
                  studentId={selectedStudent.id}
                  studentName={selectedStudent.full_name}
                />

                <LearningVelocityReport studentId={selectedStudent.id} />
              </TabsContent>

              {/* Study Activity Tab */}
              <TabsContent value="study" className="mt-4">
                <ParentStudyAnalytics
                  studentId={selectedStudent.id}
                  studentName={selectedStudent.full_name}
                />
              </TabsContent>

              {/* Mastery Tests Tab */}
              <TabsContent value="mastery" className="mt-4">
                <ParentMasteryAnalytics
                  studentId={selectedStudent.id}
                  studentName={selectedStudent.full_name}
                />
              </TabsContent>

              {/* Learning DNA Tab */}
              <TabsContent value="dna" className="mt-4">
                <ParentDNAInsights
                  studentId={selectedStudent.id}
                  studentName={selectedStudent.full_name}
                />
              </TabsContent>

              {/* Grades & Predictions Tab */}
              <TabsContent value="grades" className="space-y-6 mt-4">
                <BaselineGradeDisplay
                  studentId={selectedStudent.id}
                  onUpdateClick={() => toast.info(t("parentDashboard.askChildUpload"))}
                />
                <GradeTrendChart studentId={selectedStudent.id} showControls={true} />
                <ParentGradePredictions
                  studentId={selectedStudent.id}
                  studentName={selectedStudent.full_name}
                />
              </TabsContent>

              {/* Notebook Analysis Tab */}
              <TabsContent value="notebook" className="space-y-6 mt-4">
                <ParentNotebookAnalysis
                  studentId={selectedStudent.id}
                  studentName={selectedStudent.full_name}
                />
              </TabsContent>

              {/* Settings Tab */}
              <TabsContent value="settings" className="space-y-6 mt-4">
                <DailyReportSettings
                  parentId={profile.id}
                  studentId={selectedStudent.id}
                  studentName={selectedStudent.full_name}
                />
                <EmailPreferences userId={profile.id} />
              </TabsContent>
            </Tabs>
          )}
        </>
      )}
    </div>
  );
}

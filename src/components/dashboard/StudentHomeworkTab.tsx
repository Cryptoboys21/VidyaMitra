import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { toast } from "sonner";
import { FileText, Send, CheckCircle, Clock, Eye, RefreshCw, Upload, Laptop, XCircle } from "lucide-react";
import HomeworkSolvingWorkspace from "./HomeworkSolvingWorkspace";
import PaperHomeworkUpload from "./PaperHomeworkUpload";

interface StudentHomeworkTabProps {
  studentId: string;
}

interface HomeworkWithSubmission {
  id: string;
  classroom_id: string;
  subject: string;
  title: string;
  description: string;
  instructions: string | null;
  due_date: string;
  max_marks: number;
  created_at: string;
  topic: string | null;
  submission_mode?: string;
  allow_ai_tutor?: boolean;
  questions?: any;
  submission?: {
    id: string;
    answer_text: string | null;
    submitted_at: string;
    ai_grade: number | null;
    ai_feedback: string | null;
    teacher_override_grade: number | null;
    teacher_remarks: string | null;
    status: string;
    submission_type: string;
    paper_image_urls: string[];
  };
}

interface StructuredFeedback {
  question_grades: {
    question_id: string;
    score: number;
    max_marks: number;
    feedback: string;
    is_correct: boolean;
  }[];
  total_grade: number;
  overall_feedback: string;
}

function getDeadlineText(dueDate: string): { text: string; urgent: boolean; pastDue: boolean } {
  const now = new Date();
  const due = new Date(dueDate);
  const diffMs = due.getTime() - now.getTime();

  if (diffMs < 0) return { text: "Past due", urgent: false, pastDue: true };
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
  const diffDays = Math.floor(diffHours / 24);
  const remainingHours = diffHours % 24;

  if (diffDays > 1) return { text: `${diffDays}d ${remainingHours}h left`, urgent: false, pastDue: false };
  if (diffDays === 1) return { text: `1d ${remainingHours}h left`, urgent: true, pastDue: false };
  return { text: `${diffHours}h left`, urgent: true, pastDue: false };
}

function parseStructuredFeedback(aiFeedback: string | null): StructuredFeedback | null {
  if (!aiFeedback) return null;
  try {
    const parsed = JSON.parse(aiFeedback);
    if (parsed.question_grades && Array.isArray(parsed.question_grades)) {
      return parsed as StructuredFeedback;
    }
  } catch {}
  return null;
}

export function StudentHomeworkTab({ studentId }: StudentHomeworkTabProps) {
  const [homeworks, setHomeworks] = useState<HomeworkWithSubmission[]>([]);
  const [loading, setLoading] = useState(true);
  const [showFeedback, setShowFeedback] = useState<HomeworkWithSubmission | null>(null);
  const [workspaceHomework, setWorkspaceHomework] = useState<HomeworkWithSubmission | null>(null);
  const [paperUploadHomework, setPaperUploadHomework] = useState<HomeworkWithSubmission | null>(null);

  useEffect(() => { loadHomework(); }, [studentId]);

  const loadHomework = async () => {
    try {
      setLoading(true);
      const { data: enrollments } = await supabase
        .from("classroom_students")
        .select("classroom_id")
        .eq("student_id", studentId)
        .eq("is_active", true);

      if (!enrollments || enrollments.length === 0) { setLoading(false); return; }

      const classroomIds = enrollments.map(e => e.classroom_id);
      const { data: hwData, error } = await supabase
        .from("homework_assignments")
        .select("*")
        .in("classroom_id", classroomIds)
        .eq("is_active", true)
        .order("due_date", { ascending: false });

      if (error) throw error;

      const hwIds = (hwData || []).map(h => h.id);
      let submissionsMap: Record<string, any> = {};

      if (hwIds.length > 0) {
        const { data: subData } = await supabase
          .from("homework_submissions")
          .select("*")
          .eq("student_id", studentId)
          .in("homework_id", hwIds);
        (subData || []).forEach(s => { submissionsMap[s.homework_id] = s; });
      }

      const merged: HomeworkWithSubmission[] = (hwData || []).map(hw => ({
        ...hw,
        submission: submissionsMap[hw.id] || undefined,
      }));

      setHomeworks(merged);
    } catch (error: any) {
      toast.error("Failed to load homework");
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (d: string) =>
    new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });

  if (loading) {
    return <div className="flex items-center justify-center py-12"><RefreshCw className="h-6 w-6 animate-spin text-muted-foreground" /></div>;
  }

  if (homeworks.length === 0) {
    return (
      <Card className="p-8 text-center">
        <FileText className="h-12 w-12 mx-auto text-muted-foreground mb-3" />
        <h3 className="font-semibold mb-1">No homework assigned</h3>
        <p className="text-sm text-muted-foreground">When your teacher creates homework, it will appear here.</p>
      </Card>
    );
  }

  const pending = homeworks.filter(hw => !hw.submission);
  const submitted = homeworks.filter(hw => hw.submission && hw.submission.status === "submitted");
  const graded = homeworks.filter(hw => hw.submission && (hw.submission.status === "ai_graded" || hw.submission.status === "teacher_reviewed"));

  const handleStartHomework = (hw: HomeworkWithSubmission) => {
    const mode = hw.submission_mode || "online";
    if (mode === "paper") {
      setPaperUploadHomework(hw);
    } else {
      setWorkspaceHomework(hw);
    }
  };

  const renderHomeworkCard = (hw: HomeworkWithSubmission) => {
    const isPastDue = new Date(hw.due_date) < new Date();
    const hasSubmission = !!hw.submission;
    const finalGrade = hw.submission?.teacher_override_grade ?? hw.submission?.ai_grade;
    const deadline = getDeadlineText(hw.due_date);
    const mode = hw.submission_mode || "online";
    const qCount = Array.isArray(hw.questions) ? hw.questions.length : 0;

    return (
      <Card key={hw.id}>
        <CardHeader className="pb-3">
          <div className="flex items-start justify-between">
            <div>
              <CardTitle className="text-base">{hw.title}</CardTitle>
              <CardDescription>
                {hw.subject}{hw.topic && ` • ${hw.topic}`}{" • Due: "}{formatDate(hw.due_date)}
                {qCount > 0 && ` • ${qCount} questions`}
              </CardDescription>
            </div>
            <div className="flex items-center gap-2">
              <Badge variant="outline" className="text-xs">
                {mode === "paper" ? <><Upload className="h-3 w-3 mr-1" />Paper</> : <><Laptop className="h-3 w-3 mr-1" />Online</>}
              </Badge>
              {hasSubmission ? (
                <Badge variant={hw.submission!.status === "teacher_reviewed" ? "default" : hw.submission!.status === "ai_graded" ? "secondary" : "outline"}>
                  {hw.submission!.status === "teacher_reviewed" ? "Reviewed" : hw.submission!.status === "ai_graded" ? "Graded" : "Submitted"}
                </Badge>
              ) : (
                <Badge variant={isPastDue ? "destructive" : deadline.urgent ? "secondary" : "outline"}>
                  {deadline.text}
                </Badge>
              )}
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground mb-3">{hw.description}</p>
          <div className="flex items-center justify-between">
            <span className="text-xs text-muted-foreground">Max marks: {hw.max_marks}</span>
            <div className="flex gap-2 items-center">
              {hasSubmission && finalGrade !== null && (
                <span className="text-sm font-semibold">Score: {finalGrade}/{hw.max_marks}</span>
              )}
              {hasSubmission ? (
                <Button variant="outline" size="sm" onClick={() => setShowFeedback(hw)}>
                  <Eye className="h-4 w-4 mr-1" /> View Feedback
                </Button>
              ) : (
                <Button size="sm" onClick={() => handleStartHomework(hw)} disabled={isPastDue}>
                  {mode === "paper" ? <><Upload className="h-4 w-4 mr-1" /> Upload</> : <><Send className="h-4 w-4 mr-1" /> Start Homework</>}
                </Button>
              )}
            </div>
          </div>
        </CardContent>
      </Card>
    );
  };

  // Parse feedback for the dialog
  const feedbackHw = showFeedback;
  const structuredFb = feedbackHw?.submission ? parseStructuredFeedback(feedbackHw.submission.ai_feedback) : null;

  return (
    <div className="space-y-6">
      {pending.length > 0 && (
        <div>
          <h3 className="text-sm font-semibold mb-3 flex items-center gap-2">
            <Clock className="h-4 w-4 text-muted-foreground" /> Pending ({pending.length})
          </h3>
          <div className="space-y-3">{pending.map(renderHomeworkCard)}</div>
        </div>
      )}

      {submitted.length > 0 && (
        <div>
          <h3 className="text-sm font-semibold mb-3 flex items-center gap-2">
            <Send className="h-4 w-4 text-muted-foreground" /> Submitted ({submitted.length})
          </h3>
          <div className="space-y-3">{submitted.map(renderHomeworkCard)}</div>
        </div>
      )}

      {graded.length > 0 && (
        <div>
          <h3 className="text-sm font-semibold mb-3 flex items-center gap-2">
            <CheckCircle className="h-4 w-4 text-muted-foreground" /> Graded ({graded.length})
          </h3>
          <div className="space-y-3">{graded.map(renderHomeworkCard)}</div>
        </div>
      )}

      {workspaceHomework && (
        <HomeworkSolvingWorkspace
          homework={workspaceHomework}
          studentId={studentId}
          onClose={() => setWorkspaceHomework(null)}
          onSubmitted={() => { setWorkspaceHomework(null); loadHomework(); }}
        />
      )}

      {paperUploadHomework && (
        <PaperHomeworkUpload
          homework={paperUploadHomework}
          studentId={studentId}
          open={!!paperUploadHomework}
          onClose={() => setPaperUploadHomework(null)}
          onSubmitted={() => { setPaperUploadHomework(null); loadHomework(); }}
        />
      )}

      {/* Feedback Dialog - with per-question support */}
      <Dialog open={!!showFeedback} onOpenChange={() => setShowFeedback(null)}>
        <DialogContent className="max-w-lg max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{showFeedback?.title} - Feedback</DialogTitle>
          </DialogHeader>
          {showFeedback?.submission && (
            <div className="space-y-4">
              {/* Structured per-question feedback */}
              {structuredFb ? (
                <>
                  <div className="text-sm font-medium">
                    Overall Score: {showFeedback.submission.ai_grade}/{showFeedback.max_marks}
                  </div>
                  <p className="text-sm text-muted-foreground">{structuredFb.overall_feedback}</p>
                  <div className="space-y-3">
                    {structuredFb.question_grades.map((qg, idx) => (
                      <div key={qg.question_id} className={`p-3 rounded-lg border ${qg.is_correct ? "border-primary/30 bg-primary/5" : "border-destructive/30 bg-destructive/5"}`}>
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-xs font-medium">Question {idx + 1}</span>
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-semibold">{qg.score}/{qg.max_marks}</span>
                            {qg.is_correct ? (
                              <CheckCircle className="h-4 w-4 text-primary" />
                            ) : (
                              <XCircle className="h-4 w-4 text-destructive" />
                            )}
                          </div>
                        </div>
                        <p className="text-xs text-muted-foreground">{qg.feedback}</p>
                      </div>
                    ))}
                  </div>
                </>
              ) : (
                <>
                  {showFeedback.submission.answer_text && (
                    <div>
                      <p className="text-xs text-muted-foreground mb-1">Your Answer</p>
                      <div className="p-3 rounded-md bg-muted text-sm whitespace-pre-wrap max-h-32 overflow-y-auto">
                        {showFeedback.submission.answer_text}
                      </div>
                    </div>
                  )}
                  {showFeedback.submission.submission_type === "paper_upload" && (
                    <div>
                      <p className="text-xs text-muted-foreground mb-1">Uploaded Pages</p>
                      <p className="text-sm">{(showFeedback.submission.paper_image_urls || []).length} page(s)</p>
                    </div>
                  )}
                  {showFeedback.submission.ai_feedback && (
                    <div>
                      <p className="text-xs text-muted-foreground mb-1">AI Feedback (Grade: {showFeedback.submission.ai_grade}/{showFeedback.max_marks})</p>
                      <div className="p-3 rounded-md bg-accent/10 text-sm">{showFeedback.submission.ai_feedback}</div>
                    </div>
                  )}
                </>
              )}

              {showFeedback.submission.teacher_remarks && (
                <div>
                  <p className="text-xs text-muted-foreground mb-1">
                    Teacher Feedback
                    {showFeedback.submission.teacher_override_grade !== null && ` (Grade: ${showFeedback.submission.teacher_override_grade}/${showFeedback.max_marks})`}
                  </p>
                  <div className="p-3 rounded-md bg-primary/10 text-sm">{showFeedback.submission.teacher_remarks}</div>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

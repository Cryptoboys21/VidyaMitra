import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { toast } from "sonner";
import { FileText, Send, CheckCircle, Clock, Eye, RefreshCw } from "lucide-react";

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
  // Submission data (if exists)
  submission?: {
    id: string;
    answer_text: string;
    submitted_at: string;
    ai_grade: number | null;
    ai_feedback: string | null;
    teacher_override_grade: number | null;
    teacher_remarks: string | null;
    status: string;
  };
}

export function StudentHomeworkTab({ studentId }: StudentHomeworkTabProps) {
  const [homeworks, setHomeworks] = useState<HomeworkWithSubmission[]>([]);
  const [loading, setLoading] = useState(true);
  const [showSubmit, setShowSubmit] = useState<HomeworkWithSubmission | null>(null);
  const [showFeedback, setShowFeedback] = useState<HomeworkWithSubmission | null>(null);
  const [answerText, setAnswerText] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    loadHomework();
  }, [studentId]);

  const loadHomework = async () => {
    try {
      setLoading(true);

      // Get classrooms the student belongs to
      const { data: enrollments } = await supabase
        .from("classroom_students")
        .select("classroom_id")
        .eq("student_id", studentId)
        .eq("is_active", true);

      if (!enrollments || enrollments.length === 0) {
        setLoading(false);
        return;
      }

      const classroomIds = enrollments.map(e => e.classroom_id);

      // Get active homework for these classrooms
      const { data: hwData, error } = await supabase
        .from("homework_assignments")
        .select("*")
        .in("classroom_id", classroomIds)
        .eq("is_active", true)
        .order("due_date", { ascending: false });

      if (error) throw error;

      // Get student's submissions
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

      // Merge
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

  const handleSubmit = async () => {
    if (!showSubmit || !answerText.trim()) {
      toast.error("Please write your answer");
      return;
    }

    setSubmitting(true);
    try {
      // Insert submission
      const { data: subData, error: subErr } = await supabase
        .from("homework_submissions")
        .insert({
          homework_id: showSubmit.id,
          student_id: studentId,
          answer_text: answerText.trim(),
          submitted_at: new Date().toISOString(),
        })
        .select()
        .single();

      if (subErr) {
        if (subErr.code === "23505") {
          toast.error("You've already submitted this homework");
        } else {
          throw subErr;
        }
        return;
      }

      toast.success("Homework submitted! AI grading will happen shortly.");

      // Trigger AI grading in background
      supabase.functions.invoke("grade-homework", {
        body: { submission_id: subData.id },
      }).then(({ data, error }) => {
        if (data?.grade !== undefined) {
          toast.success(`AI graded your homework: ${data.grade}/${data.max_marks}`);
          loadHomework();
        }
      }).catch(() => {});

      setShowSubmit(null);
      setAnswerText("");
      loadHomework();
    } catch (error: any) {
      toast.error(error.message || "Failed to submit");
    } finally {
      setSubmitting(false);
    }
  };

  const formatDate = (d: string) =>
    new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <RefreshCw className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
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

  return (
    <div className="space-y-4">
      {homeworks.map(hw => {
        const isPastDue = new Date(hw.due_date) < new Date();
        const hasSubmission = !!hw.submission;
        const finalGrade = hw.submission?.teacher_override_grade ?? hw.submission?.ai_grade;

        return (
          <Card key={hw.id}>
            <CardHeader className="pb-3">
              <div className="flex items-start justify-between">
                <div>
                  <CardTitle className="text-base">{hw.title}</CardTitle>
                  <CardDescription>{hw.subject} • Due: {formatDate(hw.due_date)}</CardDescription>
                </div>
                <div className="flex items-center gap-2">
                  {hasSubmission ? (
                    <Badge variant={hw.submission!.status === "teacher_reviewed" ? "default" : hw.submission!.status === "ai_graded" ? "secondary" : "outline"}>
                      {hw.submission!.status === "teacher_reviewed" ? "Reviewed" : hw.submission!.status === "ai_graded" ? "Graded" : "Submitted"}
                    </Badge>
                  ) : (
                    <Badge variant={isPastDue ? "destructive" : "outline"}>
                      {isPastDue ? "Past Due" : "Pending"}
                    </Badge>
                  )}
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground mb-3">{hw.description}</p>
              <div className="flex items-center justify-between">
                <span className="text-xs text-muted-foreground">Max marks: {hw.max_marks}</span>
                <div className="flex gap-2">
                  {hasSubmission && finalGrade !== null && (
                    <span className="text-sm font-semibold">
                      Score: {finalGrade}/{hw.max_marks}
                    </span>
                  )}
                  {hasSubmission ? (
                    <Button variant="outline" size="sm" onClick={() => setShowFeedback(hw)}>
                      <Eye className="h-4 w-4 mr-1" /> View Feedback
                    </Button>
                  ) : (
                    <Button size="sm" onClick={() => { setShowSubmit(hw); setAnswerText(""); }} disabled={isPastDue}>
                      <Send className="h-4 w-4 mr-1" /> Submit
                    </Button>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        );
      })}

      {/* Submit Dialog */}
      <Dialog open={!!showSubmit} onOpenChange={() => setShowSubmit(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{showSubmit?.title}</DialogTitle>
            <DialogDescription>{showSubmit?.description}</DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            {showSubmit?.instructions && (
              <div className="p-3 rounded-md bg-muted text-sm">
                <strong>Instructions:</strong> {showSubmit.instructions}
              </div>
            )}
            <Textarea
              placeholder="Write your answer here..."
              className="min-h-[200px]"
              value={answerText}
              onChange={e => setAnswerText(e.target.value)}
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowSubmit(null)}>Cancel</Button>
            <Button onClick={handleSubmit} disabled={submitting}>
              {submitting ? <RefreshCw className="h-4 w-4 animate-spin mr-2" /> : <Send className="h-4 w-4 mr-2" />}
              Submit
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Feedback Dialog */}
      <Dialog open={!!showFeedback} onOpenChange={() => setShowFeedback(null)}>
        <DialogContent className="max-w-lg max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{showFeedback?.title} - Feedback</DialogTitle>
          </DialogHeader>
          {showFeedback?.submission && (
            <div className="space-y-4">
              <div>
                <p className="text-xs text-muted-foreground mb-1">Your Answer</p>
                <div className="p-3 rounded-md bg-muted text-sm whitespace-pre-wrap max-h-32 overflow-y-auto">
                  {showFeedback.submission.answer_text}
                </div>
              </div>
              {showFeedback.submission.ai_feedback && (
                <div>
                  <p className="text-xs text-muted-foreground mb-1">AI Feedback (Grade: {showFeedback.submission.ai_grade}/{showFeedback.max_marks})</p>
                  <div className="p-3 rounded-md bg-accent/10 text-sm">{showFeedback.submission.ai_feedback}</div>
                </div>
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

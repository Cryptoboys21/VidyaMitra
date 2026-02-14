import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { Plus, Eye, CheckCircle, Clock, FileText, RefreshCw } from "lucide-react";

interface TeacherHomeworkTabProps {
  classrooms: { id: string; name: string; grade: number }[];
  studentProfiles: Record<string, any>;
}

interface Homework {
  id: string;
  classroom_id: string;
  teacher_id: string;
  subject: string;
  title: string;
  description: string;
  instructions: string | null;
  due_date: string;
  max_marks: number;
  is_active: boolean;
  created_at: string;
}

interface Submission {
  id: string;
  homework_id: string;
  student_id: string;
  answer_text: string;
  submitted_at: string;
  ai_grade: number | null;
  ai_feedback: string | null;
  ai_graded_at: string | null;
  teacher_override_grade: number | null;
  teacher_remarks: string | null;
  status: string;
}

export function TeacherHomeworkTab({ classrooms, studentProfiles }: TeacherHomeworkTabProps) {
  const [homeworks, setHomeworks] = useState<Homework[]>([]);
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [showSubmissions, setShowSubmissions] = useState<string | null>(null);
  const [showReview, setShowReview] = useState<Submission | null>(null);
  const [grading, setGrading] = useState(false);
  const [overrideGrade, setOverrideGrade] = useState("");
  const [teacherRemarks, setTeacherRemarks] = useState("");

  const [newHomework, setNewHomework] = useState({
    classroom_id: "",
    subject: "",
    title: "",
    description: "",
    instructions: "",
    due_date: "",
    max_marks: "100",
  });

  useEffect(() => {
    loadHomeworks();
  }, []);

  const loadHomeworks = async () => {
    try {
      setLoading(true);
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const classroomIds = classrooms.map(c => c.id);

      const { data: hwData, error } = await supabase
        .from("homework_assignments")
        .select("*")
        .eq("teacher_id", user.id)
        .in("classroom_id", classroomIds)
        .order("created_at", { ascending: false });

      if (error) throw error;
      setHomeworks(hwData || []);

      // Load all submissions for these homeworks
      if (hwData && hwData.length > 0) {
        const hwIds = hwData.map(h => h.id);
        const { data: subData } = await supabase
          .from("homework_submissions")
          .select("*")
          .in("homework_id", hwIds)
          .order("submitted_at", { ascending: false });

        setSubmissions(subData || []);
      }
    } catch (error: any) {
      toast.error("Failed to load homework data");
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = async () => {
    if (!newHomework.classroom_id || !newHomework.subject || !newHomework.title || !newHomework.description || !newHomework.due_date) {
      toast.error("Please fill all required fields");
      return;
    }

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { error } = await supabase.from("homework_assignments").insert({
        classroom_id: newHomework.classroom_id,
        teacher_id: user.id,
        subject: newHomework.subject,
        title: newHomework.title,
        description: newHomework.description,
        instructions: newHomework.instructions || null,
        due_date: new Date(newHomework.due_date).toISOString(),
        max_marks: parseInt(newHomework.max_marks) || 100,
      });

      if (error) throw error;
      toast.success("Homework created!");
      setShowCreate(false);
      setNewHomework({ classroom_id: "", subject: "", title: "", description: "", instructions: "", due_date: "", max_marks: "100" });
      loadHomeworks();
    } catch (error: any) {
      toast.error(error.message || "Failed to create homework");
    }
  };

  const handleAIGrade = async (submissionId: string) => {
    setGrading(true);
    try {
      const { data, error } = await supabase.functions.invoke("grade-homework", {
        body: { submission_id: submissionId },
      });

      if (error) throw error;
      if (data?.error) {
        toast.error(data.error);
        return;
      }

      toast.success(`AI graded: ${data.grade}/${data.max_marks}`);
      loadHomeworks();
    } catch (error: any) {
      toast.error(error.message || "AI grading failed");
    } finally {
      setGrading(false);
    }
  };

  const handleTeacherOverride = async () => {
    if (!showReview) return;

    try {
      const { error } = await supabase
        .from("homework_submissions")
        .update({
          teacher_override_grade: overrideGrade ? parseFloat(overrideGrade) : null,
          teacher_remarks: teacherRemarks || null,
          status: "teacher_reviewed",
        })
        .eq("id", showReview.id);

      if (error) throw error;
      toast.success("Review saved!");
      setShowReview(null);
      setOverrideGrade("");
      setTeacherRemarks("");
      loadHomeworks();
    } catch (error: any) {
      toast.error(error.message || "Failed to save review");
    }
  };

  const getSubmissionsForHomework = (hwId: string) =>
    submissions.filter(s => s.homework_id === hwId);

  const formatDate = (d: string) =>
    new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });

  const getClassroomName = (id: string) =>
    classrooms.find(c => c.id === id)?.name || "Unknown";

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <RefreshCw className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold">Homework Assignments</h2>
          <p className="text-sm text-muted-foreground">Create homework and review AI-graded submissions</p>
        </div>
        <Button onClick={() => setShowCreate(true)}>
          <Plus className="h-4 w-4 mr-2" /> Create Homework
        </Button>
      </div>

      {/* Homework List */}
      {homeworks.length === 0 ? (
        <Card className="p-8 text-center">
          <FileText className="h-12 w-12 mx-auto text-muted-foreground mb-3" />
          <h3 className="font-semibold mb-1">No homework yet</h3>
          <p className="text-sm text-muted-foreground">Create your first homework assignment to get started.</p>
        </Card>
      ) : (
        <div className="space-y-4">
          {homeworks.map(hw => {
            const subs = getSubmissionsForHomework(hw.id);
            const graded = subs.filter(s => s.status !== "submitted").length;
            const isPastDue = new Date(hw.due_date) < new Date();

            return (
              <Card key={hw.id}>
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between">
                    <div>
                      <CardTitle className="text-base">{hw.title}</CardTitle>
                      <CardDescription>
                        {getClassroomName(hw.classroom_id)} • {hw.subject} • Due: {formatDate(hw.due_date)}
                      </CardDescription>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant={isPastDue ? "destructive" : "secondary"}>
                        {isPastDue ? "Past Due" : "Active"}
                      </Badge>
                      <Badge variant="outline">{subs.length} submission{subs.length !== 1 ? "s" : ""}</Badge>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-muted-foreground mb-3">{hw.description}</p>
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-muted-foreground">
                      Max marks: {hw.max_marks} • Graded: {graded}/{subs.length}
                    </span>
                    <Button variant="outline" size="sm" onClick={() => setShowSubmissions(hw.id)}>
                      <Eye className="h-4 w-4 mr-1" /> View Submissions
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Create Homework Dialog */}
      <Dialog open={showCreate} onOpenChange={setShowCreate}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Create Homework</DialogTitle>
            <DialogDescription>Assign homework to a classroom. AI will grade submissions automatically.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Classroom *</Label>
              <Select value={newHomework.classroom_id} onValueChange={v => setNewHomework({ ...newHomework, classroom_id: v })}>
                <SelectTrigger><SelectValue placeholder="Select classroom" /></SelectTrigger>
                <SelectContent>
                  {classrooms.map(c => (
                    <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Subject *</Label>
              <Input placeholder="e.g., Mathematics" value={newHomework.subject} onChange={e => setNewHomework({ ...newHomework, subject: e.target.value })} />
            </div>
            <div className="space-y-2">
              <Label>Title *</Label>
              <Input placeholder="e.g., Chapter 5 Practice" value={newHomework.title} onChange={e => setNewHomework({ ...newHomework, title: e.target.value })} />
            </div>
            <div className="space-y-2">
              <Label>Description *</Label>
              <Textarea placeholder="What students need to do..." value={newHomework.description} onChange={e => setNewHomework({ ...newHomework, description: e.target.value })} />
            </div>
            <div className="space-y-2">
              <Label>Grading Instructions (for AI)</Label>
              <Textarea placeholder="Optional: specific criteria for grading..." value={newHomework.instructions} onChange={e => setNewHomework({ ...newHomework, instructions: e.target.value })} />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Due Date *</Label>
                <Input type="date" value={newHomework.due_date} onChange={e => setNewHomework({ ...newHomework, due_date: e.target.value })} />
              </div>
              <div className="space-y-2">
                <Label>Max Marks</Label>
                <Input type="number" value={newHomework.max_marks} onChange={e => setNewHomework({ ...newHomework, max_marks: e.target.value })} />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowCreate(false)}>Cancel</Button>
            <Button onClick={handleCreate}>Create</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Submissions Dialog */}
      <Dialog open={!!showSubmissions} onOpenChange={() => setShowSubmissions(null)}>
        <DialogContent className="max-w-3xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Submissions</DialogTitle>
            <DialogDescription>
              {showSubmissions && `${getSubmissionsForHomework(showSubmissions).length} submissions received`}
            </DialogDescription>
          </DialogHeader>
          {showSubmissions && (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Student</TableHead>
                  <TableHead>Submitted</TableHead>
                  <TableHead>AI Grade</TableHead>
                  <TableHead>Final Grade</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {getSubmissionsForHomework(showSubmissions).map(sub => {
                  const hw = homeworks.find(h => h.id === sub.homework_id);
                  return (
                    <TableRow key={sub.id}>
                      <TableCell className="font-medium">
                        {studentProfiles[sub.student_id]?.full_name || "Unknown"}
                      </TableCell>
                      <TableCell>{formatDate(sub.submitted_at)}</TableCell>
                      <TableCell>
                        {sub.ai_grade !== null ? `${sub.ai_grade}/${hw?.max_marks || 100}` : "—"}
                      </TableCell>
                      <TableCell>
                        {sub.teacher_override_grade !== null
                          ? <span className="font-semibold text-primary">{sub.teacher_override_grade}/{hw?.max_marks || 100}</span>
                          : sub.ai_grade !== null ? `${sub.ai_grade}/${hw?.max_marks || 100}` : "—"}
                      </TableCell>
                      <TableCell>
                        <Badge variant={
                          sub.status === "teacher_reviewed" ? "default"
                            : sub.status === "ai_graded" ? "secondary"
                              : "outline"
                        }>
                          {sub.status === "teacher_reviewed" ? "Reviewed" : sub.status === "ai_graded" ? "AI Graded" : "Pending"}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex gap-1">
                          {sub.status === "submitted" && (
                            <Button size="sm" variant="outline" onClick={() => handleAIGrade(sub.id)} disabled={grading}>
                              {grading ? <RefreshCw className="h-3 w-3 animate-spin" /> : <CheckCircle className="h-3 w-3" />}
                              <span className="ml-1 text-xs">Grade</span>
                            </Button>
                          )}
                          <Button size="sm" variant="ghost" onClick={() => {
                            setShowReview(sub);
                            setOverrideGrade(sub.teacher_override_grade?.toString() || "");
                            setTeacherRemarks(sub.teacher_remarks || "");
                          }}>
                            <Eye className="h-3 w-3" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
                {getSubmissionsForHomework(showSubmissions).length === 0 && (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center text-muted-foreground py-6">No submissions yet</TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          )}
        </DialogContent>
      </Dialog>

      {/* Review / Override Dialog */}
      <Dialog open={!!showReview} onOpenChange={() => setShowReview(null)}>
        <DialogContent className="max-w-lg max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Review Submission</DialogTitle>
            <DialogDescription>
              {showReview && `By: ${studentProfiles[showReview.student_id]?.full_name || "Unknown"}`}
            </DialogDescription>
          </DialogHeader>
          {showReview && (
            <div className="space-y-4">
              <div>
                <Label className="text-xs text-muted-foreground">Student Answer</Label>
                <div className="mt-1 p-3 rounded-md bg-muted text-sm whitespace-pre-wrap max-h-40 overflow-y-auto">
                  {showReview.answer_text}
                </div>
              </div>
              {showReview.ai_feedback && (
                <div>
                  <Label className="text-xs text-muted-foreground">AI Feedback (Grade: {showReview.ai_grade})</Label>
                  <div className="mt-1 p-3 rounded-md bg-muted/50 text-sm">{showReview.ai_feedback}</div>
                </div>
              )}
              <div className="space-y-2">
                <Label>Override Grade (optional)</Label>
                <Input type="number" placeholder="Leave blank to keep AI grade" value={overrideGrade} onChange={e => setOverrideGrade(e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label>Teacher Remarks</Label>
                <Textarea placeholder="Additional feedback..." value={teacherRemarks} onChange={e => setTeacherRemarks(e.target.value)} />
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowReview(null)}>Cancel</Button>
            <Button onClick={handleTeacherOverride}>Save Review</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

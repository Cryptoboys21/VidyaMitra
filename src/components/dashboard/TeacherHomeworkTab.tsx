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
import { Progress } from "@/components/ui/progress";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { toast } from "sonner";
import { Plus, Eye, CheckCircle, Clock, FileText, RefreshCw, AlertTriangle, ClipboardCheck, Sparkles, Trash2, PenLine, MessageCircle, ChevronRight, ChevronLeft } from "lucide-react";
import { DISPLAY_SUBJECTS } from "@/lib/subjectNameMapping";
import TutorChat from "./TutorChat";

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
  topic: string | null;
  questions?: any;
  chapter_name?: string;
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
  started_at: string | null;
  time_spent_seconds: number | null;
  ai_help_count: number | null;
  word_count: number | null;
  paste_count: number | null;
  focus_loss_count: number | null;
}

interface HomeworkQuestion {
  id: string;
  question_text: string;
  marks: number;
  type: "short_answer" | "long_answer" | "mcq" | "true_false" | "fill_in_blank";
  options?: string[];
  correct_answer?: string;
}

interface ReferenceBook {
  id: string;
  book_title: string;
  chapters: any;
  ai_tutor_function: string | null;
  grade_level: string;
}

export function TeacherHomeworkTab({ classrooms, studentProfiles }: TeacherHomeworkTabProps) {
  const [homeworks, setHomeworks] = useState<Homework[]>([]);
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [classroomStudentCounts, setClassroomStudentCounts] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [showSubmissions, setShowSubmissions] = useState<string | null>(null);
  const [showReview, setShowReview] = useState<Submission | null>(null);
  const [grading, setGrading] = useState(false);
  const [overrideGrade, setOverrideGrade] = useState("");
  const [teacherRemarks, setTeacherRemarks] = useState("");

  // Create flow state
  const [createStep, setCreateStep] = useState(1);
  const [references, setReferences] = useState<ReferenceBook[]>([]);
  const [selectedReference, setSelectedReference] = useState<ReferenceBook | null>(null);
  const [selectedChapter, setSelectedChapter] = useState("");
  const [selectedTopic, setSelectedTopic] = useState("");
  const [chapters, setChapters] = useState<{ title: string; topics?: string[] }[]>([]);
  const [topics, setTopics] = useState<string[]>([]);
  const [questions, setQuestions] = useState<HomeworkQuestion[]>([]);
  const [generatingQuestions, setGeneratingQuestions] = useState(false);
  const [showTutorChat, setShowTutorChat] = useState(false);
  const [questionMode, setQuestionMode] = useState<"ai" | "manual">("ai");
  const [difficulty, setDifficulty] = useState("medium");
  const [numQuestions, setNumQuestions] = useState("5");

  // Manual question form
  const [manualQuestion, setManualQuestion] = useState({ text: "", marks: "5", type: "short_answer" as string });

  const [newHomework, setNewHomework] = useState({
    classroom_id: "",
    subject: "",
    title: "",
    description: "",
    instructions: "",
    due_date: "",
    max_marks: "100",
    topic: "",
    submission_mode: "online",
    allow_ai_tutor: true,
  });

  useEffect(() => { loadHomeworks(); }, []);

  // Load references when subject changes
  useEffect(() => {
    if (newHomework.subject && newHomework.classroom_id) {
      loadReferences();
    } else {
      setReferences([]);
      setSelectedReference(null);
      setChapters([]);
      setTopics([]);
    }
  }, [newHomework.subject, newHomework.classroom_id]);

  const loadReferences = async () => {
    try {
      const classroom = classrooms.find(c => c.id === newHomework.classroom_id);
      if (!classroom) return;

      const { data, error } = await supabase
        .from("curriculum_textbook_references")
        .select("id, book_title, chapters, ai_tutor_function, grade_level")
        .eq("subject", newHomework.subject)
        .eq("status", "published")
        .order("popularity_score", { ascending: false })
        .limit(10);

      if (error) throw error;
      setReferences(data || []);
    } catch (err) {
      console.error("Failed to load references:", err);
    }
  };

  const handleSelectReference = (ref: ReferenceBook) => {
    setSelectedReference(ref);
    // Parse chapters from the reference
    try {
      const chaps = Array.isArray(ref.chapters) ? ref.chapters : [];
      const parsed = chaps.map((c: any) => ({
        title: typeof c === "string" ? c : c.title || c.chapter_title || c.name || `Chapter ${chaps.indexOf(c) + 1}`,
        topics: c.topics || c.subtopics || [],
      }));
      setChapters(parsed);
    } catch {
      setChapters([]);
    }
    setSelectedChapter("");
    setSelectedTopic("");
    setTopics([]);
  };

  const handleSelectChapter = (chapterTitle: string) => {
    setSelectedChapter(chapterTitle);
    const chapter = chapters.find(c => c.title === chapterTitle);
    if (chapter?.topics && chapter.topics.length > 0) {
      const topicList = chapter.topics.map((t: any) => typeof t === "string" ? t : t.name || t.topic || "");
      setTopics(topicList.filter(Boolean));
    } else {
      setTopics([]);
    }
    setSelectedTopic("");
    // Auto-fill title
    if (!newHomework.title) {
      setNewHomework(prev => ({ ...prev, title: `${chapterTitle} - Practice`, topic: chapterTitle }));
    }
  };

  const loadHomeworks = async () => {
    try {
      setLoading(true);
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const classroomIds = classrooms.map(c => c.id);

      const [hwRes, studentCountsRes] = await Promise.all([
        supabase
          .from("homework_assignments")
          .select("*")
          .eq("teacher_id", user.id)
          .in("classroom_id", classroomIds)
          .order("created_at", { ascending: false }),
        supabase
          .from("classroom_students")
          .select("classroom_id")
          .in("classroom_id", classroomIds)
          .eq("is_active", true),
      ]);

      if (hwRes.error) throw hwRes.error;
      setHomeworks(hwRes.data || []);

      const counts: Record<string, number> = {};
      (studentCountsRes.data || []).forEach(s => {
        counts[s.classroom_id] = (counts[s.classroom_id] || 0) + 1;
      });
      setClassroomStudentCounts(counts);

      if (hwRes.data && hwRes.data.length > 0) {
        const hwIds = hwRes.data.map(h => h.id);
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

  const handleGenerateQuestions = async () => {
    setGeneratingQuestions(true);
    try {
      const { data, error } = await supabase.functions.invoke("generate-homework", {
        body: {
          subject: newHomework.subject,
          chapter: selectedChapter || undefined,
          topic: selectedTopic || newHomework.topic || undefined,
          grade_level: classrooms.find(c => c.id === newHomework.classroom_id)?.grade?.toString(),
          num_questions: parseInt(numQuestions) || 5,
          difficulty,
        },
      });

      if (error) throw error;
      if (data?.error) {
        toast.error(data.error);
        return;
      }

      if (data?.questions && data.questions.length > 0) {
        setQuestions(data.questions);
        // Calculate total marks
        const total = data.questions.reduce((s: number, q: any) => s + (q.marks || 5), 0);
        setNewHomework(prev => ({ ...prev, max_marks: total.toString() }));
        toast.success(`Generated ${data.questions.length} questions!`);
      } else {
        toast.error("AI returned no questions. Try again.");
      }
    } catch (err: any) {
      toast.error(err.message || "Failed to generate questions");
    } finally {
      setGeneratingQuestions(false);
    }
  };

  const handleAddManualQuestion = () => {
    if (!manualQuestion.text.trim()) {
      toast.error("Question text is required");
      return;
    }
    const newQ: HomeworkQuestion = {
      id: `q${questions.length + 1}`,
      question_text: manualQuestion.text.trim(),
      marks: parseInt(manualQuestion.marks) || 5,
      type: manualQuestion.type as any,
    };
    setQuestions([...questions, newQ]);
    setManualQuestion({ text: "", marks: "5", type: "short_answer" });
    // Recalculate total
    const total = [...questions, newQ].reduce((s, q) => s + q.marks, 0);
    setNewHomework(prev => ({ ...prev, max_marks: total.toString() }));
  };

  const handleRemoveQuestion = (id: string) => {
    const updated = questions.filter(q => q.id !== id);
    setQuestions(updated);
    const total = updated.reduce((s, q) => s + q.marks, 0);
    setNewHomework(prev => ({ ...prev, max_marks: total.toString() || "100" }));
  };

  const handleCreate = async () => {
    if (!newHomework.classroom_id || !newHomework.subject || !newHomework.title || !newHomework.due_date) {
      toast.error("Please fill all required fields");
      return;
    }

    if (questions.length === 0 && !newHomework.description.trim()) {
      toast.error("Please add questions or a description");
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
        description: newHomework.description || `Homework: ${newHomework.title}`,
        instructions: newHomework.instructions || null,
        due_date: new Date(newHomework.due_date).toISOString(),
        max_marks: parseInt(newHomework.max_marks) || 100,
        topic: selectedTopic || selectedChapter || newHomework.topic || null,
        submission_mode: newHomework.submission_mode,
        allow_ai_tutor: newHomework.allow_ai_tutor,
        questions: questions.length > 0 ? questions : [],
        chapter_name: selectedChapter || null,
        reference_id: selectedReference?.id || null,
      } as any);

      if (error) throw error;
      toast.success("Homework created and assigned!");
      resetCreateFlow();
      loadHomeworks();
    } catch (error: any) {
      toast.error(error.message || "Failed to create homework");
    }
  };

  const resetCreateFlow = () => {
    setShowCreate(false);
    setCreateStep(1);
    setQuestions([]);
    setSelectedReference(null);
    setSelectedChapter("");
    setSelectedTopic("");
    setChapters([]);
    setTopics([]);
    setShowTutorChat(false);
    setNewHomework({ classroom_id: "", subject: "", title: "", description: "", instructions: "", due_date: "", max_marks: "100", topic: "", submission_mode: "online", allow_ai_tutor: true });
  };

  const handleAIGrade = async (submissionId: string) => {
    setGrading(true);
    try {
      const { data, error } = await supabase.functions.invoke("grade-homework", {
        body: { submission_id: submissionId },
      });
      if (error) throw error;
      if (data?.error) { toast.error(data.error); return; }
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

  const getSubmissionsForHomework = (hwId: string) => submissions.filter(s => s.homework_id === hwId);
  const formatDate = (d: string) => new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
  const getClassroomName = (id: string) => classrooms.find(c => c.id === id)?.name || "Unknown";
  const formatTimeSpent = (seconds: number | null) => {
    if (!seconds) return "—";
    if (seconds < 60) return `${seconds}s`;
    if (seconds < 3600) return `${Math.floor(seconds / 60)}m ${seconds % 60}s`;
    return `${Math.floor(seconds / 3600)}h ${Math.floor((seconds % 3600) / 60)}m`;
  };
  const getIntegrityLevel = (sub: Submission): "green" | "yellow" | "red" => {
    const paste = sub.paste_count || 0;
    const focus = sub.focus_loss_count || 0;
    const time = sub.time_spent_seconds || 0;
    const words = sub.word_count || 0;
    if (paste > 5 && time < words * 2) return "red";
    if (paste > 3 || focus > 5) return "yellow";
    return "green";
  };
  const getIntegrityBadge = (level: "green" | "yellow" | "red") => {
    switch (level) {
      case "red": return <Badge variant="destructive" className="text-xs"><AlertTriangle className="h-3 w-3 mr-1" />Suspicious</Badge>;
      case "yellow": return <Badge variant="secondary" className="text-xs">Caution</Badge>;
      default: return <Badge variant="outline" className="text-xs">Normal</Badge>;
    }
  };

  if (loading) {
    return <div className="flex items-center justify-center py-12"><RefreshCw className="h-6 w-6 animate-spin text-muted-foreground" /></div>;
  }

  const currentHw = showSubmissions ? homeworks.find(h => h.id === showSubmissions) : null;
  const currentSubs = showSubmissions ? getSubmissionsForHomework(showSubmissions) : [];
  const currentClassroomStudentCount = currentHw ? (classroomStudentCounts[currentHw.classroom_id] || 0) : 0;
  const avgTime = currentSubs.length > 0 ? Math.round(currentSubs.reduce((s, sub) => s + (sub.time_spent_seconds || 0), 0) / currentSubs.length) : 0;
  const avgGrade = currentSubs.filter(s => s.ai_grade !== null).length > 0 ? Math.round(currentSubs.filter(s => s.ai_grade !== null).reduce((s, sub) => s + (sub.ai_grade || 0), 0) / currentSubs.filter(s => s.ai_grade !== null).length) : 0;
  const submissionRate = currentClassroomStudentCount > 0 ? Math.round((currentSubs.length / currentClassroomStudentCount) * 100) : 0;

  const tutorType = selectedReference?.ai_tutor_function || `tutor-${newHomework.subject.toLowerCase().replace(/\s+/g, "-")}`;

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
            const totalStudents = classroomStudentCounts[hw.classroom_id] || 0;
            const submissionPct = totalStudents > 0 ? Math.round((subs.length / totalStudents) * 100) : 0;
            const qCount = (hw.questions as any[])?.length || 0;

            return (
              <Card key={hw.id}>
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between">
                    <div>
                      <CardTitle className="text-base">{hw.title}</CardTitle>
                      <CardDescription>
                        {getClassroomName(hw.classroom_id)} • {hw.subject}
                        {hw.chapter_name && ` • ${hw.chapter_name}`}
                        {hw.topic && !hw.chapter_name && ` • ${hw.topic}`}
                        {" • Due: "}{formatDate(hw.due_date)}
                      </CardDescription>
                    </div>
                    <div className="flex items-center gap-2">
                      {qCount > 0 && <Badge variant="outline" className="text-xs">{qCount} questions</Badge>}
                      <Badge variant={isPastDue ? "destructive" : "secondary"}>
                        {isPastDue ? "Past Due" : "Active"}
                      </Badge>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-muted-foreground mb-3">{hw.description}</p>
                  <div className="mb-3">
                    <div className="flex items-center justify-between text-xs text-muted-foreground mb-1">
                      <span>Submissions: {subs.length}/{totalStudents} students</span>
                      <span>{submissionPct}%</span>
                    </div>
                    <Progress value={submissionPct} className="h-2" />
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-muted-foreground">Max marks: {hw.max_marks} • Graded: {graded}/{subs.length}</span>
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

      {/* ===== CREATE HOMEWORK DIALOG - 3 STEP FLOW ===== */}
      <Dialog open={showCreate} onOpenChange={(open) => { if (!open) resetCreateFlow(); }}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {createStep === 1 && "Step 1: Select Subject & Chapter"}
              {createStep === 2 && "Step 2: Create Questions"}
              {createStep === 3 && "Step 3: Review & Assign"}
            </DialogTitle>
            <DialogDescription>
              Step {createStep} of 3
            </DialogDescription>
          </DialogHeader>

          {/* Step indicator */}
          <div className="flex items-center gap-2 mb-4">
            {[1, 2, 3].map(s => (
              <div key={s} className={`h-2 flex-1 rounded-full ${s <= createStep ? "bg-primary" : "bg-muted"}`} />
            ))}
          </div>

          {/* STEP 1: Subject & Chapter Selection */}
          {createStep === 1 && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Classroom *</Label>
                  <Select value={newHomework.classroom_id} onValueChange={v => setNewHomework({ ...newHomework, classroom_id: v })}>
                    <SelectTrigger><SelectValue placeholder="Select classroom" /></SelectTrigger>
                    <SelectContent>
                      {classrooms.map(c => <SelectItem key={c.id} value={c.id}>{c.name} (Grade {c.grade})</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Subject *</Label>
                  <Select value={newHomework.subject} onValueChange={v => setNewHomework({ ...newHomework, subject: v })}>
                    <SelectTrigger><SelectValue placeholder="Select subject" /></SelectTrigger>
                    <SelectContent>
                      {DISPLAY_SUBJECTS.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {/* Reference textbooks */}
              {references.length > 0 && (
                <div className="space-y-2">
                  <Label>Reference Textbook (optional)</Label>
                  <div className="grid grid-cols-1 gap-2 max-h-40 overflow-y-auto">
                    {references.map(ref => (
                      <button
                        key={ref.id}
                        onClick={() => handleSelectReference(ref)}
                        className={`text-left p-3 rounded-lg border transition-colors ${selectedReference?.id === ref.id ? "border-primary bg-primary/5" : "hover:bg-muted/50"}`}
                      >
                        <p className="text-sm font-medium">{ref.book_title}</p>
                        <p className="text-xs text-muted-foreground">{ref.grade_level}</p>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Chapters */}
              {chapters.length > 0 && (
                <div className="space-y-2">
                  <Label>Chapter</Label>
                  <Select value={selectedChapter} onValueChange={handleSelectChapter}>
                    <SelectTrigger><SelectValue placeholder="Select chapter" /></SelectTrigger>
                    <SelectContent>
                      {chapters.map((c, i) => <SelectItem key={i} value={c.title}>{c.title}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
              )}

              {/* Topics */}
              {topics.length > 0 && (
                <div className="space-y-2">
                  <Label>Topic</Label>
                  <Select value={selectedTopic} onValueChange={setSelectedTopic}>
                    <SelectTrigger><SelectValue placeholder="Select topic (optional)" /></SelectTrigger>
                    <SelectContent>
                      {topics.map((t, i) => <SelectItem key={i} value={t}>{t}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
              )}

              {/* Manual topic if no reference */}
              {references.length === 0 && newHomework.subject && (
                <div className="space-y-2">
                  <Label>Topic (optional)</Label>
                  <Input placeholder="e.g., Quadratic Equations" value={newHomework.topic} onChange={e => setNewHomework({ ...newHomework, topic: e.target.value })} />
                </div>
              )}

              <DialogFooter>
                <Button variant="outline" onClick={resetCreateFlow}>Cancel</Button>
                <Button
                  onClick={() => setCreateStep(2)}
                  disabled={!newHomework.classroom_id || !newHomework.subject}
                >
                  Next: Create Questions <ChevronRight className="h-4 w-4 ml-1" />
                </Button>
              </DialogFooter>
            </div>
          )}

          {/* STEP 2: Create Questions */}
          {createStep === 2 && (
            <div className="space-y-4">
              <div className="flex gap-2 mb-2">
                <Button
                  variant={questionMode === "ai" ? "default" : "outline"}
                  size="sm"
                  onClick={() => setQuestionMode("ai")}
                >
                  <Sparkles className="h-4 w-4 mr-1" /> AI Generate
                </Button>
                <Button
                  variant={questionMode === "manual" ? "default" : "outline"}
                  size="sm"
                  onClick={() => setQuestionMode("manual")}
                >
                  <PenLine className="h-4 w-4 mr-1" /> Write Manually
                </Button>
                <Button
                  variant={showTutorChat ? "secondary" : "outline"}
                  size="sm"
                  onClick={() => setShowTutorChat(!showTutorChat)}
                >
                  <MessageCircle className="h-4 w-4 mr-1" /> Ask AI Tutor
                </Button>
              </div>

              <div className="flex gap-4">
                {/* Left: Question creation */}
                <div className={`space-y-4 ${showTutorChat ? "w-1/2" : "w-full"}`}>
                  {questionMode === "ai" && (
                    <Card className="p-4">
                      <div className="grid grid-cols-3 gap-3 mb-3">
                        <div className="space-y-1">
                          <Label className="text-xs">Questions</Label>
                          <Input type="number" min="1" max="20" value={numQuestions} onChange={e => setNumQuestions(e.target.value)} />
                        </div>
                        <div className="space-y-1">
                          <Label className="text-xs">Difficulty</Label>
                          <Select value={difficulty} onValueChange={setDifficulty}>
                            <SelectTrigger><SelectValue /></SelectTrigger>
                            <SelectContent>
                              <SelectItem value="easy">Easy</SelectItem>
                              <SelectItem value="medium">Medium</SelectItem>
                              <SelectItem value="hard">Hard</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                        <div className="flex items-end">
                          <Button onClick={handleGenerateQuestions} disabled={generatingQuestions} className="w-full">
                            {generatingQuestions ? <RefreshCw className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
                            Generate
                          </Button>
                        </div>
                      </div>
                      <p className="text-xs text-muted-foreground">
                        AI will generate {numQuestions} {difficulty} questions for {newHomework.subject}
                        {selectedChapter && ` — ${selectedChapter}`}
                        {selectedTopic && ` — ${selectedTopic}`}
                      </p>
                    </Card>
                  )}

                  {questionMode === "manual" && (
                    <Card className="p-4 space-y-3">
                      <Textarea
                        placeholder="Write your question..."
                        value={manualQuestion.text}
                        onChange={e => setManualQuestion({ ...manualQuestion, text: e.target.value })}
                        className="min-h-[80px]"
                      />
                      <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-1">
                          <Label className="text-xs">Type</Label>
                          <Select value={manualQuestion.type} onValueChange={v => setManualQuestion({ ...manualQuestion, type: v })}>
                            <SelectTrigger><SelectValue /></SelectTrigger>
                            <SelectContent>
                              <SelectItem value="short_answer">Short Answer</SelectItem>
                              <SelectItem value="long_answer">Long Answer</SelectItem>
                              <SelectItem value="mcq">MCQ</SelectItem>
                              <SelectItem value="true_false">True/False</SelectItem>
                              <SelectItem value="fill_in_blank">Fill in Blank</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                        <div className="space-y-1">
                          <Label className="text-xs">Marks</Label>
                          <Input type="number" value={manualQuestion.marks} onChange={e => setManualQuestion({ ...manualQuestion, marks: e.target.value })} />
                        </div>
                      </div>
                      <Button size="sm" onClick={handleAddManualQuestion}>
                        <Plus className="h-4 w-4 mr-1" /> Add Question
                      </Button>
                    </Card>
                  )}

                  {/* Questions list */}
                  {questions.length > 0 && (
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <Label>{questions.length} Questions • Total: {questions.reduce((s, q) => s + q.marks, 0)} marks</Label>
                      </div>
                      <div className="space-y-2 max-h-60 overflow-y-auto">
                        {questions.map((q, idx) => (
                          <div key={q.id} className="flex items-start gap-2 p-3 rounded-lg border bg-muted/20">
                            <span className="text-xs font-mono text-muted-foreground mt-0.5">{idx + 1}.</span>
                            <div className="flex-1 min-w-0">
                              <p className="text-sm">{q.question_text}</p>
                              <div className="flex gap-2 mt-1">
                                <Badge variant="outline" className="text-xs">{q.type.replace(/_/g, " ")}</Badge>
                                <Badge variant="secondary" className="text-xs">{q.marks} marks</Badge>
                                {q.correct_answer && <Badge variant="outline" className="text-xs">Ans: {q.correct_answer}</Badge>}
                              </div>
                            </div>
                            <Button variant="ghost" size="sm" onClick={() => handleRemoveQuestion(q.id)}>
                              <Trash2 className="h-3.5 w-3.5 text-destructive" />
                            </Button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                {/* Right: Tutor chat */}
                {showTutorChat && (
                  <div className="w-1/2 border rounded-lg overflow-hidden h-[400px]">
                    <TutorChat
                      questionId={`homework-create-${Date.now()}`}
                      tutorType={tutorType}
                      tutorName={`${newHomework.subject} Tutor`}
                      topic={selectedTopic || selectedChapter || newHomework.subject}
                      academicLevel="school"
                      onClose={() => setShowTutorChat(false)}
                    />
                  </div>
                )}
              </div>

              <DialogFooter>
                <Button variant="outline" onClick={() => setCreateStep(1)}>
                  <ChevronLeft className="h-4 w-4 mr-1" /> Back
                </Button>
                <Button onClick={() => setCreateStep(3)}>
                  Next: Review & Assign <ChevronRight className="h-4 w-4 ml-1" />
                </Button>
              </DialogFooter>
            </div>
          )}

          {/* STEP 3: Review & Assign */}
          {createStep === 3 && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Title *</Label>
                  <Input value={newHomework.title} onChange={e => setNewHomework({ ...newHomework, title: e.target.value })} placeholder="Homework title" />
                </div>
                <div className="space-y-2">
                  <Label>Due Date *</Label>
                  <Input type="date" value={newHomework.due_date} onChange={e => setNewHomework({ ...newHomework, due_date: e.target.value })} />
                </div>
              </div>

              <div className="space-y-2">
                <Label>Description / Instructions for students</Label>
                <Textarea
                  value={newHomework.description}
                  onChange={e => setNewHomework({ ...newHomework, description: e.target.value })}
                  placeholder="Instructions for students..."
                />
              </div>

              <div className="space-y-2">
                <Label>AI Grading Instructions (optional)</Label>
                <Textarea
                  value={newHomework.instructions}
                  onChange={e => setNewHomework({ ...newHomework, instructions: e.target.value })}
                  placeholder="Specific criteria for AI grading..."
                  className="min-h-[60px]"
                />
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label>Max Marks</Label>
                  <Input type="number" value={newHomework.max_marks} onChange={e => setNewHomework({ ...newHomework, max_marks: e.target.value })} />
                </div>
                <div className="space-y-2">
                  <Label>Submission Mode</Label>
                  <Select value={newHomework.submission_mode} onValueChange={v => setNewHomework({ ...newHomework, submission_mode: v })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="online">Online</SelectItem>
                      <SelectItem value="paper">Paper Upload</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex items-end pb-1">
                  <div className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      id="allow-ai"
                      checked={newHomework.allow_ai_tutor}
                      onChange={e => setNewHomework({ ...newHomework, allow_ai_tutor: e.target.checked })}
                    />
                    <Label htmlFor="allow-ai" className="text-sm">Allow AI Tutor</Label>
                  </div>
                </div>
              </div>

              {/* Preview */}
              <Card className="p-4">
                <h4 className="font-semibold text-sm mb-2">Summary</h4>
                <div className="text-xs text-muted-foreground space-y-1">
                  <p>Classroom: <strong>{getClassroomName(newHomework.classroom_id)}</strong> ({classroomStudentCounts[newHomework.classroom_id] || 0} students)</p>
                  <p>Subject: <strong>{newHomework.subject}</strong>{selectedChapter && ` • ${selectedChapter}`}{selectedTopic && ` • ${selectedTopic}`}</p>
                  <p>Questions: <strong>{questions.length}</strong> • Total marks: <strong>{newHomework.max_marks}</strong></p>
                  <p>Mode: <strong>{newHomework.submission_mode}</strong> • AI Tutor: <strong>{newHomework.allow_ai_tutor ? "Yes" : "No"}</strong></p>
                </div>
              </Card>

              <DialogFooter>
                <Button variant="outline" onClick={() => setCreateStep(2)}>
                  <ChevronLeft className="h-4 w-4 mr-1" /> Back
                </Button>
                <Button onClick={handleCreate}>
                  <CheckCircle className="h-4 w-4 mr-1" /> Assign Homework
                </Button>
              </DialogFooter>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Submissions Dialog */}
      <Dialog open={!!showSubmissions} onOpenChange={() => setShowSubmissions(null)}>
        <DialogContent className="max-w-4xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Submissions — {currentHw?.title}</DialogTitle>
            <DialogDescription>{currentSubs.length}/{currentClassroomStudentCount} students submitted</DialogDescription>
          </DialogHeader>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
            <Card className="p-3"><p className="text-xs text-muted-foreground">Submission Rate</p><p className="text-xl font-bold">{submissionRate}%</p></Card>
            <Card className="p-3"><p className="text-xs text-muted-foreground">Avg. Time</p><p className="text-xl font-bold">{formatTimeSpent(avgTime)}</p></Card>
            <Card className="p-3"><p className="text-xs text-muted-foreground">Avg. Grade</p><p className="text-xl font-bold">{avgGrade || "—"}/{currentHw?.max_marks || 100}</p></Card>
            <Card className="p-3"><p className="text-xs text-muted-foreground">Not Submitted</p><p className="text-xl font-bold text-destructive">{currentClassroomStudentCount - currentSubs.length}</p></Card>
          </div>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Student</TableHead>
                <TableHead>Time</TableHead>
                <TableHead>Words</TableHead>
                <TableHead>AI Help</TableHead>
                <TableHead>Integrity</TableHead>
                <TableHead>Grade</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {currentSubs.map(sub => {
                const hw = homeworks.find(h => h.id === sub.homework_id);
                const integrity = getIntegrityLevel(sub);
                return (
                  <TableRow key={sub.id}>
                    <TableCell className="font-medium">{studentProfiles[sub.student_id]?.full_name || "Unknown"}</TableCell>
                    <TableCell className="text-sm">{formatTimeSpent(sub.time_spent_seconds)}</TableCell>
                    <TableCell className="text-sm">{sub.word_count || "—"}</TableCell>
                    <TableCell className="text-sm">{(sub.ai_help_count || 0) > 0 ? <span className="text-primary font-medium">{sub.ai_help_count}×</span> : "—"}</TableCell>
                    <TableCell>{getIntegrityBadge(integrity)}</TableCell>
                    <TableCell>{sub.teacher_override_grade !== null ? <span className="font-semibold text-primary">{sub.teacher_override_grade}/{hw?.max_marks || 100}</span> : sub.ai_grade !== null ? `${sub.ai_grade}/${hw?.max_marks || 100}` : "—"}</TableCell>
                    <TableCell><Badge variant={sub.status === "teacher_reviewed" ? "default" : sub.status === "ai_graded" ? "secondary" : "outline"}>{sub.status === "teacher_reviewed" ? "Reviewed" : sub.status === "ai_graded" ? "AI Graded" : "Pending"}</Badge></TableCell>
                    <TableCell>
                      <div className="flex gap-1">
                        {sub.status === "submitted" && (
                          <Button size="sm" variant="outline" onClick={() => handleAIGrade(sub.id)} disabled={grading}>
                            {grading ? <RefreshCw className="h-3 w-3 animate-spin" /> : <CheckCircle className="h-3 w-3" />}
                            <span className="ml-1 text-xs">Grade</span>
                          </Button>
                        )}
                        <Button size="sm" variant="ghost" onClick={() => { setShowReview(sub); setOverrideGrade(sub.teacher_override_grade?.toString() || ""); setTeacherRemarks(sub.teacher_remarks || ""); }}>
                          <Eye className="h-3 w-3" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
              {currentSubs.length === 0 && (
                <TableRow><TableCell colSpan={8} className="text-center text-muted-foreground py-6">No submissions yet</TableCell></TableRow>
              )}
            </TableBody>
          </Table>
        </DialogContent>
      </Dialog>

      {/* Review Dialog */}
      <Dialog open={!!showReview} onOpenChange={() => setShowReview(null)}>
        <DialogContent className="max-w-lg max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Review Submission</DialogTitle>
            <DialogDescription>{showReview && `By: ${studentProfiles[showReview.student_id]?.full_name || "Unknown"}`}</DialogDescription>
          </DialogHeader>
          {showReview && (
            <div className="space-y-4">
              <div className="grid grid-cols-3 gap-2 text-xs">
                <div className="p-2 rounded-md bg-muted"><span className="text-muted-foreground block">Time</span><span className="font-semibold">{formatTimeSpent(showReview.time_spent_seconds)}</span></div>
                <div className="p-2 rounded-md bg-muted"><span className="text-muted-foreground block">Paste</span><span className={`font-semibold ${(showReview.paste_count || 0) > 3 ? "text-destructive" : ""}`}>{showReview.paste_count || 0}</span></div>
                <div className="p-2 rounded-md bg-muted"><span className="text-muted-foreground block">Focus Lost</span><span className={`font-semibold ${(showReview.focus_loss_count || 0) > 5 ? "text-destructive" : ""}`}>{showReview.focus_loss_count || 0}</span></div>
              </div>
              <div>
                <Label className="text-xs text-muted-foreground">Student Answer ({showReview.word_count || 0} words)</Label>
                <div className="mt-1 p-3 rounded-md bg-muted text-sm whitespace-pre-wrap max-h-40 overflow-y-auto">{showReview.answer_text}</div>
              </div>
              {showReview.ai_feedback && (
                <div><Label className="text-xs text-muted-foreground">AI Feedback (Grade: {showReview.ai_grade})</Label><div className="mt-1 p-3 rounded-md bg-muted/50 text-sm">{showReview.ai_feedback}</div></div>
              )}
              <div className="space-y-2"><Label>Override Grade</Label><Input type="number" placeholder="Leave blank to keep AI grade" value={overrideGrade} onChange={e => setOverrideGrade(e.target.value)} /></div>
              <div className="space-y-2"><Label>Teacher Remarks</Label><Textarea placeholder="Additional feedback..." value={teacherRemarks} onChange={e => setTeacherRemarks(e.target.value)} /></div>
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

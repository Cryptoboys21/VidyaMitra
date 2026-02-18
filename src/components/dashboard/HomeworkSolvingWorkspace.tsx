import { useState, useRef, useEffect, useCallback } from "react";
import { createPortal } from "react-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { toast } from "sonner";
import { X, Clock, Send, RefreshCw, FileText, MessageCircle, Save, ChevronLeft, ChevronRight, CheckCircle } from "lucide-react";
import TutorChat from "./TutorChat";

interface HomeworkQuestion {
  id: string;
  question_text: string;
  marks: number;
  type: "short_answer" | "long_answer" | "mcq" | "true_false" | "fill_in_blank";
  options?: string[];
  correct_answer?: string;
}

interface HomeworkSolvingWorkspaceProps {
  homework: {
    id: string;
    subject: string;
    title: string;
    description: string;
    instructions: string | null;
    due_date: string;
    max_marks: number;
    topic: string | null;
    submission_mode?: string;
    allow_ai_tutor?: boolean;
    questions?: HomeworkQuestion[];
  };
  studentId: string;
  onClose: () => void;
  onSubmitted: () => void;
}

export default function HomeworkSolvingWorkspace({
  homework,
  studentId,
  onClose,
  onSubmitted,
}: HomeworkSolvingWorkspaceProps) {
  const questions: HomeworkQuestion[] = (homework.questions as any) || [];
  const hasQuestions = questions.length > 0;

  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [legacyAnswer, setLegacyAnswer] = useState("");
  const [currentQuestionIdx, setCurrentQuestionIdx] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [timeSpent, setTimeSpent] = useState(0);
  const [showTutor, setShowTutor] = useState(false);

  const startedAtRef = useRef(new Date().toISOString());
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const pasteCountRef = useRef(0);
  const focusLossCountRef = useRef(0);
  const aiHelpCountRef = useRef(0);
  const draftKeyRef = useRef(`hw-draft-${homework.id}-${studentId}`);

  const allowAiTutor = homework.allow_ai_tutor !== false;

  // Load draft
  useEffect(() => {
    const saved = localStorage.getItem(draftKeyRef.current);
    if (saved) {
      try {
        const draft = JSON.parse(saved);
        if (draft.answers) setAnswers(draft.answers);
        if (draft.legacyAnswer) setLegacyAnswer(draft.legacyAnswer);
        toast.info("Draft restored from last session");
      } catch {}
    }
  }, []);

  // Timer
  useEffect(() => {
    timerRef.current = setInterval(() => setTimeSpent((prev) => prev + 1), 1000);
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, []);

  // Focus loss tracking
  useEffect(() => {
    const handler = () => { if (document.hidden) focusLossCountRef.current += 1; };
    document.addEventListener("visibilitychange", handler);
    return () => document.removeEventListener("visibilitychange", handler);
  }, []);

  // Auto-save every 30s
  useEffect(() => {
    const interval = setInterval(() => {
      const hasContent = hasQuestions ? Object.values(answers).some(a => a.trim()) : legacyAnswer.trim();
      if (hasContent) {
        localStorage.setItem(draftKeyRef.current, JSON.stringify({
          answers, legacyAnswer, savedAt: new Date().toISOString(),
        }));
      }
    }, 30000);
    return () => clearInterval(interval);
  }, [answers, legacyAnswer, hasQuestions]);

  const handlePaste = useCallback(() => { pasteCountRef.current += 1; }, []);

  const handleSaveDraft = () => {
    localStorage.setItem(draftKeyRef.current, JSON.stringify({
      answers, legacyAnswer, savedAt: new Date().toISOString(),
    }));
    toast.success("Draft saved");
  };

  const formatTimer = (s: number) => {
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    const sec = s % 60;
    if (h > 0) return `${h}:${m.toString().padStart(2, "0")}:${sec.toString().padStart(2, "0")}`;
    return `${m}:${sec.toString().padStart(2, "0")}`;
  };

  const getDeadlineText = () => {
    const diff = new Date(homework.due_date).getTime() - Date.now();
    if (diff < 0) return "Past due";
    const hours = Math.floor(diff / (1000 * 60 * 60));
    const days = Math.floor(hours / 24);
    if (days > 1) return `${days}d ${hours % 24}h left`;
    if (days === 1) return `1d ${hours % 24}h left`;
    return `${hours}h left`;
  };

  const answeredCount = hasQuestions
    ? questions.filter(q => answers[q.id]?.trim()).length
    : (legacyAnswer.trim() ? 1 : 0);
  const totalQuestions = hasQuestions ? questions.length : 1;
  const totalMarks = hasQuestions ? questions.reduce((s, q) => s + q.marks, 0) : homework.max_marks;
  const wordCount = hasQuestions
    ? Object.values(answers).join(" ").trim().split(/\s+/).filter(Boolean).length
    : legacyAnswer.trim().split(/\s+/).filter(Boolean).length;

  const handleSubmit = async () => {
    if (hasQuestions) {
      const unanswered = questions.filter(q => !answers[q.id]?.trim());
      if (unanswered.length > 0) {
        const proceed = unanswered.length < questions.length;
        if (!proceed) {
          toast.error("Please answer at least one question before submitting");
          return;
        }
      }
    } else {
      if (!legacyAnswer.trim()) {
        toast.error("Please write your answer before submitting");
        return;
      }
    }

    setSubmitting(true);
    try {
      // Build answer_text
      let answerText: string;
      if (hasQuestions) {
        const structuredAnswers = questions.map(q => ({
          question_id: q.id,
          question_text: q.question_text,
          type: q.type,
          marks: q.marks,
          student_answer: answers[q.id] || "",
          ...(q.correct_answer ? { correct_answer: q.correct_answer } : {}),
        }));
        answerText = JSON.stringify(structuredAnswers);
      } else {
        answerText = legacyAnswer.trim();
      }

      const { data: subData, error } = await supabase
        .from("homework_submissions")
        .insert({
          homework_id: homework.id,
          student_id: studentId,
          answer_text: answerText,
          submission_type: "online",
          submitted_at: new Date().toISOString(),
          started_at: startedAtRef.current,
          time_spent_seconds: timeSpent,
          word_count: wordCount,
          paste_count: pasteCountRef.current,
          focus_loss_count: focusLossCountRef.current,
          ai_help_count: aiHelpCountRef.current,
        })
        .select()
        .single();

      if (error) {
        if (error.code === "23505") {
          toast.error("You've already submitted this homework");
        } else {
          throw error;
        }
        return;
      }

      localStorage.removeItem(draftKeyRef.current);
      toast.success("Homework submitted! AI grading will start shortly.");

      supabase.functions
        .invoke("grade-homework", { body: { submission_id: subData.id } })
        .then(({ data }) => {
          if (data?.grade !== undefined) {
            toast.success(`AI graded: ${data.grade}/${data.max_marks}`);
          }
        })
        .catch(() => {});

      onSubmitted();
    } catch (err: any) {
      toast.error(err.message || "Failed to submit");
    } finally {
      setSubmitting(false);
    }
  };

  const tutorQuestionId = `homework-${homework.id}-${studentId}`;
  const tutorType = `tutor-${homework.subject.toLowerCase().replace(/\s+/g, "-")}`;

  const currentQuestion = hasQuestions ? questions[currentQuestionIdx] : null;

  const renderQuestionInput = (q: HomeworkQuestion) => {
    const value = answers[q.id] || "";

    switch (q.type) {
      case "mcq":
        return (
          <RadioGroup
            value={value}
            onValueChange={(v) => setAnswers({ ...answers, [q.id]: v })}
            className="space-y-3 mt-4"
          >
            {(q.options || []).map((opt, idx) => {
              const letter = String.fromCharCode(65 + idx);
              return (
                <div key={idx} className="flex items-center space-x-3 p-3 rounded-lg border hover:bg-muted/50 transition-colors">
                  <RadioGroupItem value={letter} id={`${q.id}-${letter}`} />
                  <Label htmlFor={`${q.id}-${letter}`} className="flex-1 cursor-pointer text-sm">
                    {opt}
                  </Label>
                </div>
              );
            })}
          </RadioGroup>
        );

      case "true_false":
        return (
          <RadioGroup
            value={value}
            onValueChange={(v) => setAnswers({ ...answers, [q.id]: v })}
            className="flex gap-4 mt-4"
          >
            <div className="flex items-center space-x-2 p-3 rounded-lg border hover:bg-muted/50 flex-1 transition-colors">
              <RadioGroupItem value="True" id={`${q.id}-true`} />
              <Label htmlFor={`${q.id}-true`} className="cursor-pointer">True</Label>
            </div>
            <div className="flex items-center space-x-2 p-3 rounded-lg border hover:bg-muted/50 flex-1 transition-colors">
              <RadioGroupItem value="False" id={`${q.id}-false`} />
              <Label htmlFor={`${q.id}-false`} className="cursor-pointer">False</Label>
            </div>
          </RadioGroup>
        );

      case "fill_in_blank":
      case "short_answer":
        return (
          <Input
            className="mt-4"
            placeholder="Type your answer..."
            value={value}
            onChange={(e) => setAnswers({ ...answers, [q.id]: e.target.value })}
            onPaste={handlePaste}
          />
        );

      case "long_answer":
        return (
          <div className="mt-4">
            <Textarea
              className="min-h-[200px] resize-none text-sm"
              placeholder="Write your detailed answer here..."
              value={value}
              onChange={(e) => setAnswers({ ...answers, [q.id]: e.target.value })}
              onPaste={handlePaste}
            />
            <p className="text-xs text-muted-foreground mt-1 text-right">
              {(value || "").trim().split(/\s+/).filter(Boolean).length} words
            </p>
          </div>
        );

      default:
        return (
          <Textarea
            className="mt-4 min-h-[120px]"
            placeholder="Write your answer..."
            value={value}
            onChange={(e) => setAnswers({ ...answers, [q.id]: e.target.value })}
            onPaste={handlePaste}
          />
        );
    }
  };

  const workspace = (
    <div className="fixed inset-0 z-[90] bg-background flex flex-col">
      {/* Top Bar */}
      <div className="border-b bg-background/95 backdrop-blur px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <FileText className="h-5 w-5 text-primary" />
          <div>
            <h2 className="font-semibold text-sm">{homework.title}</h2>
            <p className="text-xs text-muted-foreground">
              {homework.subject}{homework.topic ? ` • ${homework.topic}` : ""} • Total: {totalMarks} marks
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <Badge variant="outline" className="font-mono">
            <Clock className="h-3 w-3 mr-1" />
            {formatTimer(timeSpent)}
          </Badge>
          {hasQuestions && (
            <Badge variant="secondary">
              {answeredCount}/{totalQuestions} answered
            </Badge>
          )}
          <Badge variant="secondary">{wordCount} words</Badge>
          <Badge variant={getDeadlineText().includes("Past") ? "destructive" : "outline"}>
            {getDeadlineText()}
          </Badge>
          <Button variant="ghost" size="sm" onClick={onClose}>
            <X className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex overflow-hidden">
        {/* Left Panel */}
        <div className={`flex flex-col ${showTutor ? "w-3/5" : "w-full"} border-r`}>
          {/* Instructions */}
          {homework.description && (
            <div className="p-4 border-b bg-muted/30">
              <p className="text-sm">{homework.description}</p>
              {homework.instructions && (
                <div className="mt-2 p-2 rounded bg-muted text-xs">
                  <strong>Instructions:</strong> {homework.instructions}
                </div>
              )}
            </div>
          )}

          {hasQuestions ? (
            <>
              {/* Progress bar */}
              <div className="px-4 pt-3">
                <Progress value={(answeredCount / totalQuestions) * 100} className="h-2" />
                <div className="flex justify-between mt-1">
                  <span className="text-xs text-muted-foreground">
                    Question {currentQuestionIdx + 1} of {totalQuestions}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    {answeredCount} answered
                  </span>
                </div>
              </div>

              {/* Question navigation dots */}
              <div className="px-4 py-2 flex flex-wrap gap-1">
                {questions.map((q, idx) => (
                  <button
                    key={q.id}
                    onClick={() => setCurrentQuestionIdx(idx)}
                    className={`w-8 h-8 rounded-full text-xs font-medium border transition-colors ${
                      idx === currentQuestionIdx
                        ? "bg-primary text-primary-foreground border-primary"
                        : answers[q.id]?.trim()
                          ? "bg-primary/20 border-primary/40 text-primary"
                          : "bg-muted border-border text-muted-foreground"
                    }`}
                  >
                    {idx + 1}
                  </button>
                ))}
              </div>

              {/* Current Question */}
              <div className="flex-1 p-4 overflow-y-auto">
                {currentQuestion && (
                  <div>
                    <div className="flex items-start justify-between mb-2">
                      <Badge variant="outline" className="text-xs">
                        {currentQuestion.type.replace(/_/g, " ")} • {currentQuestion.marks} marks
                      </Badge>
                      {answers[currentQuestion.id]?.trim() && (
                        <CheckCircle className="h-4 w-4 text-primary" />
                      )}
                    </div>
                    <p className="text-sm font-medium leading-relaxed">
                      Q{currentQuestionIdx + 1}. {currentQuestion.question_text}
                    </p>
                    {renderQuestionInput(currentQuestion)}
                  </div>
                )}
              </div>

              {/* Question Navigation */}
              <div className="p-3 border-t flex items-center justify-between bg-background">
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={currentQuestionIdx === 0}
                    onClick={() => setCurrentQuestionIdx(currentQuestionIdx - 1)}
                  >
                    <ChevronLeft className="h-4 w-4 mr-1" /> Previous
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={currentQuestionIdx === questions.length - 1}
                    onClick={() => setCurrentQuestionIdx(currentQuestionIdx + 1)}
                  >
                    Next <ChevronRight className="h-4 w-4 ml-1" />
                  </Button>
                </div>
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" onClick={handleSaveDraft}>
                    <Save className="h-3.5 w-3.5 mr-1" /> Save Draft
                  </Button>
                  {allowAiTutor && (
                    <Button
                      variant={showTutor ? "secondary" : "outline"}
                      size="sm"
                      onClick={() => setShowTutor(!showTutor)}
                    >
                      <MessageCircle className="h-3.5 w-3.5 mr-1" />
                      {showTutor ? "Hide Tutor" : "Ask AI Tutor"}
                    </Button>
                  )}
                  <Button onClick={handleSubmit} disabled={submitting || answeredCount === 0}>
                    {submitting ? (
                      <RefreshCw className="h-4 w-4 animate-spin mr-2" />
                    ) : (
                      <Send className="h-4 w-4 mr-2" />
                    )}
                    Submit ({answeredCount}/{totalQuestions})
                  </Button>
                </div>
              </div>
            </>
          ) : (
            <>
              {/* Legacy textarea mode */}
              <div className="flex-1 p-4 flex flex-col">
                <Textarea
                  className="flex-1 resize-none text-sm min-h-0"
                  placeholder="Write your answer here..."
                  value={legacyAnswer}
                  onChange={(e) => setLegacyAnswer(e.target.value)}
                  onPaste={handlePaste}
                />
              </div>
              <div className="p-3 border-t flex items-center justify-between bg-background">
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" onClick={handleSaveDraft}>
                    <Save className="h-3.5 w-3.5 mr-1" /> Save Draft
                  </Button>
                  {allowAiTutor && (
                    <Button
                      variant={showTutor ? "secondary" : "outline"}
                      size="sm"
                      onClick={() => setShowTutor(!showTutor)}
                    >
                      <MessageCircle className="h-3.5 w-3.5 mr-1" />
                      {showTutor ? "Hide Tutor" : "Ask AI Tutor"}
                    </Button>
                  )}
                </div>
                <Button onClick={handleSubmit} disabled={submitting || !legacyAnswer.trim()}>
                  {submitting ? (
                    <RefreshCw className="h-4 w-4 animate-spin mr-2" />
                  ) : (
                    <Send className="h-4 w-4 mr-2" />
                  )}
                  Submit Homework
                </Button>
              </div>
            </>
          )}
        </div>

        {/* Right Panel - AI Tutor */}
        {showTutor && allowAiTutor && (
          <div className="w-2/5 flex flex-col">
            <TutorChat
              questionId={tutorQuestionId}
              tutorType={tutorType}
              tutorName={`${homework.subject} Tutor`}
              topic={homework.topic || homework.subject}
              academicLevel="school"
              onClose={() => setShowTutor(false)}
              onMessageSent={() => { aiHelpCountRef.current += 1; }}
            />
          </div>
        )}
      </div>
    </div>
  );

  return createPortal(workspace, document.body);
}

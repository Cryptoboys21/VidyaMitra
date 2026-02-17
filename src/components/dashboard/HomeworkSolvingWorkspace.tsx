import { useState, useRef, useEffect, useCallback } from "react";
import { createPortal } from "react-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { X, Clock, Send, RefreshCw, FileText, MessageCircle, Save } from "lucide-react";
import TutorChat from "./TutorChat";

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
  const [answerText, setAnswerText] = useState("");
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

  // Load draft from localStorage
  useEffect(() => {
    const saved = localStorage.getItem(draftKeyRef.current);
    if (saved) {
      try {
        const draft = JSON.parse(saved);
        setAnswerText(draft.text || "");
        toast.info("Draft restored from last session");
      } catch {}
    }
  }, []);

  // Timer
  useEffect(() => {
    timerRef.current = setInterval(() => {
      setTimeSpent((prev) => prev + 1);
    }, 1000);
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  // Focus loss tracking
  useEffect(() => {
    const handler = () => {
      if (document.hidden) focusLossCountRef.current += 1;
    };
    document.addEventListener("visibilitychange", handler);
    return () => document.removeEventListener("visibilitychange", handler);
  }, []);

  // Auto-save draft every 30s
  useEffect(() => {
    const interval = setInterval(() => {
      if (answerText.trim()) {
        localStorage.setItem(
          draftKeyRef.current,
          JSON.stringify({ text: answerText, savedAt: new Date().toISOString() })
        );
      }
    }, 30000);
    return () => clearInterval(interval);
  }, [answerText]);

  const handlePaste = useCallback(() => {
    pasteCountRef.current += 1;
  }, []);

  const handleSaveDraft = () => {
    localStorage.setItem(
      draftKeyRef.current,
      JSON.stringify({ text: answerText, savedAt: new Date().toISOString() })
    );
    toast.success("Draft saved");
  };

  const wordCount = answerText.trim().split(/\s+/).filter(Boolean).length;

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

  const handleSubmit = async () => {
    if (!answerText.trim()) {
      toast.error("Please write your answer before submitting");
      return;
    }
    setSubmitting(true);
    try {
      const { data: subData, error } = await supabase
        .from("homework_submissions")
        .insert({
          homework_id: homework.id,
          student_id: studentId,
          answer_text: answerText.trim(),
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

      // Clear draft
      localStorage.removeItem(draftKeyRef.current);
      toast.success("Homework submitted! AI grading will start shortly.");

      // Trigger AI grading in background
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

  // Generate a stable question ID for TutorChat
  const tutorQuestionId = `homework-${homework.id}-${studentId}`;
  const tutorType = `tutor-${homework.subject.toLowerCase().replace(/\s+/g, "-")}`;

  const workspace = (
    <div className="fixed inset-0 z-[90] bg-background flex flex-col">
      {/* Top Bar */}
      <div className="border-b bg-background/95 backdrop-blur px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <FileText className="h-5 w-5 text-primary" />
          <div>
            <h2 className="font-semibold text-sm">{homework.title}</h2>
            <p className="text-xs text-muted-foreground">
              {homework.subject}{homework.topic ? ` • ${homework.topic}` : ""} • Max: {homework.max_marks} marks
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <Badge variant="outline" className="font-mono">
            <Clock className="h-3 w-3 mr-1" />
            {formatTimer(timeSpent)}
          </Badge>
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
        {/* Left Panel - Answer Writing */}
        <div className={`flex flex-col ${showTutor ? "w-3/5" : "w-full"} border-r`}>
          {/* Homework Details */}
          <div className="p-4 border-b bg-muted/30">
            <p className="text-sm">{homework.description}</p>
            {homework.instructions && (
              <div className="mt-2 p-2 rounded bg-muted text-xs">
                <strong>Instructions:</strong> {homework.instructions}
              </div>
            )}
          </div>

          {/* Answer Area */}
          <div className="flex-1 p-4 flex flex-col">
            <Textarea
              className="flex-1 resize-none text-sm min-h-0"
              placeholder="Write your answer here..."
              value={answerText}
              onChange={(e) => setAnswerText(e.target.value)}
              onPaste={handlePaste}
            />
          </div>

          {/* Bottom Actions */}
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
                  {showTutor ? "Hide AI Tutor" : "Ask AI Tutor"}
                </Button>
              )}
            </div>
            <Button onClick={handleSubmit} disabled={submitting || !answerText.trim()}>
              {submitting ? (
                <RefreshCw className="h-4 w-4 animate-spin mr-2" />
              ) : (
                <Send className="h-4 w-4 mr-2" />
              )}
              Submit Homework
            </Button>
          </div>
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
              onClose={() => {
                setShowTutor(false);
              }}
              onMessageSent={() => {
                aiHelpCountRef.current += 1;
              }}
            />
          </div>
        )}
      </div>
    </div>
  );

  return createPortal(workspace, document.body);
}

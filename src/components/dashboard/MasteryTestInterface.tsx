import { useState, useEffect, useRef, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { CheckCircle2, XCircle, Loader2, Trophy, RefreshCw, AlertCircle, Coins, SkipForward, Timer, Shield, AlertTriangle } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import MathKeyboard from "./MathKeyboard";
import { requiresMathKeyboard } from "@/lib/mathSubjects";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
// Note: Dialog imports removed - using inline Card for start screen to prevent blank screen issues

interface Question {
  id: string;
  question_text: string;
  difficulty: string;
  key_concepts?: string[];
  expected_answer_keywords?: string[];
  time_limit_seconds?: number;
  question_type?: 'theory' | 'numerical';
  expected_numerical_answer?: string;
  requires_steps?: boolean;
}

interface AdaptiveInfo {
  difficultyLevel: number;
  difficultyLabel: string;
  learningPace: string;
  difficultyDistribution: {
    easy: number;
    medium: number;
    hard: number;
  };
}

interface IntegrityData {
  tabSwitchCount: number;
  copyAttempts: number;
  pasteAttempts: number;
  focusLostTimeMs: number;
}

interface MasteryTestInterfaceProps {
  testSessionId: string;
  questions: Question[];
  subject: string;
  topic: string;
  onComplete: (score: number, passed: boolean) => void;
  onClose: () => void;
  adaptiveInfo?: AdaptiveInfo;
  // PHASE 10: Textbook context for server-side chapter_topic_progress sync
  studentTextbookId?: string;
  chapterIndex?: number;
  topicIndex?: number;
}

export default function MasteryTestInterface({
  testSessionId,
  questions,
  subject,
  topic,
  onComplete,
  onClose,
  adaptiveInfo,
  // PHASE 10: Textbook context
  studentTextbookId,
  chapterIndex,
  topicIndex,
}: MasteryTestInterfaceProps) {
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [answer, setAnswer] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [results, setResults] = useState<Array<{
    question: string;
    answer: string;
    isCorrect: boolean;
    feedback: string;
  }>>([]);
  const [showFeedback, setShowFeedback] = useState(false);
  const [currentFeedback, setCurrentFeedback] = useState<{
    isCorrect: boolean;
    feedback: string;
  } | null>(null);
  const [testCompleted, setTestCompleted] = useState(false);
  const [finalScore, setFinalScore] = useState(0);
  const [passed, setPassed] = useState(false);
  const [showReportDialog, setShowReportDialog] = useState(false);
  const [reportReason, setReportReason] = useState("");
  const [isReporting, setIsReporting] = useState(false);
  const [eduCoinsAwarded, setEduCoinsAwarded] = useState<number | null>(null);
  // Removed: skippedQuestions state was unused and caused confusion
  const [retryCount, setRetryCount] = useState<Record<string, number>>({});

  // ============= PHASE 1: EXAM-WIDE 60-MINUTE TIMER =============
  const [timeRemaining, setTimeRemaining] = useState<number>(3600); // 60 minutes = 3600 seconds
  const [showStartDialog, setShowStartDialog] = useState(true);
  const [testStarted, setTestStarted] = useState(false);
  
  // ============= EXAM-STYLE STATE: Free navigation, per-question answers =============
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [submittedQuestions, setSubmittedQuestions] = useState<Set<string>>(new Set());
  const [questionResults, setQuestionResults] = useState<Record<string, { isCorrect: boolean; feedback: string }>>({});
  
  // ============= DUPLICATE SUBMISSION PREVENTION =============
  const [pendingSubmitQuestionId, setPendingSubmitQuestionId] = useState<string | null>(null);

  // ============= PHASE 3: INTEGRITY TRACKING STATE =============
  const [integrityData, setIntegrityData] = useState<IntegrityData>({
    tabSwitchCount: 0,
    copyAttempts: 0,
    pasteAttempts: 0,
    focusLostTimeMs: 0,
  });
  const [integrityWarnings, setIntegrityWarnings] = useState(0);
  const focusLostTimeStartRef = useRef<number | null>(null);

  // Phase 2: Response time tracking
  const questionStartTimeRef = useRef<number>(Date.now());
  const [responseTimesMs, setResponseTimesMs] = useState<number[]>([]);
  const sessionStartTimeRef = useRef<number>(Date.now());

  // Textarea ref for math keyboard cursor positioning
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  
  // Check if this subject needs math keyboard
  const showMathKeyboard = requiresMathKeyboard(subject);

  const currentQuestion = questions[currentQuestionIndex];
  const progress = ((currentQuestionIndex + 1) / questions.length) * 100;
  const correctAnswers = results.filter(r => r.isCorrect).length;

  // Get current answer for the active question
  const currentAnswer = answers[currentQuestion?.id] || "";
  
  // Check if current question is already submitted
  const isCurrentQuestionSubmitted = submittedQuestions.has(currentQuestion?.id);
  
  // Count answered and submitted questions
  const submittedCount = submittedQuestions.size;
  const allQuestionsSubmitted = submittedCount === questions.length;
  
  // Track question start time when navigating
  useEffect(() => {
    if (testStarted && currentQuestion) {
      questionStartTimeRef.current = Date.now();
    }
  }, [currentQuestionIndex, testStarted, currentQuestion]);

  // ============= PHASE 1: EXAM-WIDE COUNTDOWN TIMER (60 MINUTES) =============
  useEffect(() => {
    if (!testStarted || testCompleted) return;

    const timer = setInterval(() => {
      setTimeRemaining((prev) => {
        if (prev <= 1) {
          // Auto-submit ALL unanswered questions when exam time expires
          clearInterval(timer);
          handleExamTimeExpired();
          return 0;
        }
        // Show warnings at 5 minutes and 1 minute remaining
        if (prev === 300) {
          toast.warning("⏰ 5 minutes remaining! Finish up your answers.", { duration: 5000 });
        } else if (prev === 60) {
          toast.warning("⏰ 1 minute left! Submit your exam now!", { duration: 5000 });
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [testStarted, testCompleted]);

  // ============= PHASE 3: FOCUS/TAB TRACKING =============
  useEffect(() => {
    if (!testStarted || testCompleted) return;

    // Tab visibility changes
    const handleVisibilityChange = () => {
      if (document.hidden) {
        focusLostTimeStartRef.current = Date.now();
        setIntegrityData(prev => ({
          ...prev,
          tabSwitchCount: prev.tabSwitchCount + 1
        }));
        setIntegrityWarnings(prev => prev + 1);
        toast.warning("⚠️ Tab switch detected and logged!", { duration: 3000 });
      } else if (focusLostTimeStartRef.current) {
        const lostTime = Date.now() - focusLostTimeStartRef.current;
        setIntegrityData(prev => ({
          ...prev,
          focusLostTimeMs: prev.focusLostTimeMs + lostTime
        }));
        focusLostTimeStartRef.current = null;
        if (lostTime > 5000) {
          toast.warning(`⚠️ You were away for ${Math.round(lostTime / 1000)} seconds. This has been logged.`, { duration: 4000 });
        }
      }
    };

    // Copy prevention
    const handleCopy = (e: ClipboardEvent) => {
      e.preventDefault();
      setIntegrityData(prev => ({
        ...prev,
        copyAttempts: prev.copyAttempts + 1
      }));
      setIntegrityWarnings(prev => prev + 1);
      toast.error("❌ Copying is disabled during the test", { duration: 3000 });
    };

    // Paste BLOCKED (not just tracked)
    const handlePaste = (e: ClipboardEvent) => {
      e.preventDefault(); // Block the paste action
      setIntegrityData(prev => ({
        ...prev,
        pasteAttempts: prev.pasteAttempts + 1
      }));
      setIntegrityWarnings(prev => prev + 1);
      toast.error("❌ Pasting is disabled during the test", { duration: 3000 });
    };

    // Window blur (switching apps)
    const handleBlur = () => {
      focusLostTimeStartRef.current = Date.now();
    };

    const handleFocus = () => {
      if (focusLostTimeStartRef.current) {
        const lostTime = Date.now() - focusLostTimeStartRef.current;
        setIntegrityData(prev => ({
          ...prev,
          focusLostTimeMs: prev.focusLostTimeMs + lostTime
        }));
        focusLostTimeStartRef.current = null;
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    document.addEventListener('copy', handleCopy);
    document.addEventListener('paste', handlePaste);
    window.addEventListener('blur', handleBlur);
    window.addEventListener('focus', handleFocus);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      document.removeEventListener('copy', handleCopy);
      document.removeEventListener('paste', handlePaste);
      window.removeEventListener('blur', handleBlur);
      window.removeEventListener('focus', handleFocus);
    };
  }, [testStarted, testCompleted]);

  // Track session start on mount
  useEffect(() => {
    sessionStartTimeRef.current = Date.now();
    
    // Cleanup: track session end on unmount
    return () => {
      const durationMinutes = Math.round((Date.now() - sessionStartTimeRef.current) / 60000);
      trackDNAEvent('session_end', {
        session_id: testSessionId,
        duration_minutes: durationMinutes,
        ended_at: new Date().toISOString()
      });
    };
  }, []);

  const trackDNAEvent = async (eventType: string, eventData: Record<string, unknown>) => {
    try {
      await supabase.functions.invoke('learning-dna-engine', {
        body: {
          action: 'update',
          event: {
            event_type: eventType,
            event_source: 'mastery_test',
            subject,
            topic,
            event_data: eventData
          }
        }
      });
      console.log(`[MasteryTest] DNA ${eventType} tracked`);
    } catch (err) {
      console.error(`[MasteryTest] DNA tracking failed (non-critical):`, err);
    }
  };

  // Handle answer change for current question
  const handleAnswerChange = (value: string) => {
    setAnswers(prev => ({
      ...prev,
      [currentQuestion.id]: value
    }));
  };

  // Handle math keyboard symbol insertion at cursor position
  const handleMathSymbolInsert = useCallback((symbol: string) => {
    const textarea = textareaRef.current;
    if (!textarea) {
      // Fallback: append to end
      handleAnswerChange(currentAnswer + symbol);
      return;
    }

    const start = textarea.selectionStart || 0;
    const end = textarea.selectionEnd || 0;
    const newValue = currentAnswer.substring(0, start) + symbol + currentAnswer.substring(end);
    
    handleAnswerChange(newValue);

    // Restore focus and move cursor after the inserted symbol
    requestAnimationFrame(() => {
      textarea.focus();
      const newCursorPos = start + symbol.length;
      textarea.setSelectionRange(newCursorPos, newCursorPos);
    });
  }, [currentAnswer]);

  // Navigate to a specific question (exam-style free navigation)
  const handleSelectQuestion = (index: number) => {
    if (index >= 0 && index < questions.length) {
      setCurrentQuestionIndex(index);
      setShowFeedback(false);
      setCurrentFeedback(null);
    }
  };

  // Submit ALL remaining unanswered questions when exam time expires
  const handleExamTimeExpired = async () => {
    if (isSubmitting) return;
    
    toast.error("⏰ Exam time expired! Submitting all answers...", { duration: 5000 });
    setIsSubmitting(true);

    try {
      // Get all unsubmitted questions
      const unsubmittedQuestions = questions.filter(q => !submittedQuestions.has(q.id));
      
      for (const question of unsubmittedQuestions) {
        const studentAnswer = answers[question.id] || '';
        
        const { data, error } = await supabase.functions.invoke('submit-mastery-answer', {
          body: {
            testSessionId,
            questionId: question.id,
            questionText: question.question_text,
            studentAnswer: studentAnswer,
            expectedKeywords: question.expected_answer_keywords,
            difficulty: question.difficulty,
            questionType: question.question_type || 'theory',
            expectedNumericalAnswer: question.expected_numerical_answer,
            responseTimeSeconds: 3600, // Full exam time
            expectedTimeSeconds: 3600,
            integrityData,
            autoSubmitted: true,
            // PHASE 10: Pass textbook context for server-side sync
            studentTextbookId,
            chapterIndex,
            topicIndex,
          }
        });

        if (!error && data) {
          setSubmittedQuestions(prev => new Set(prev).add(question.id));
          setQuestionResults(prev => ({
            ...prev,
            [question.id]: { isCorrect: data.is_correct, feedback: data.feedback }
          }));
          
          setResults(prev => [...prev, {
            question: question.question_text,
            answer: studentAnswer || '(Time expired)',
            isCorrect: data.is_correct,
            feedback: data.feedback,
          }]);

          if (data.completed) {
            setTestCompleted(true);
            setFinalScore(data.finalScore);
            setPassed(data.passed);
            
            if (data.passed) {
              try {
                const { data: coinData, error: coinError } = await supabase.functions.invoke('award-educoins', {
                  body: {
                    earnType: 'mastery_test',
                    sourceId: testSessionId,
                    metadata: { subject, topic, score: data.finalScore, totalQuestions: questions.length }
                  }
                });
                
                if (!coinError && coinData?.success) {
                  setEduCoinsAwarded(coinData.coinsAwarded);
                  toast.success(`🎉 You earned ${coinData.coinsAwarded} EduCoins!`, { duration: 5000 });
                }
              } catch (e) {
                console.error('Failed to award EduCoins:', e);
              }
            }
            
            // CRITICAL FIX: Call onComplete immediately without setTimeout to prevent stale closure issues
            console.log(`[MasteryTestInterface] Calling onComplete immediately: score=${data.finalScore}, passed=${data.passed}`);
            onComplete(data.finalScore, data.passed);
            return; // Skip the timeout below
            // setTimeout(() => {
            //   onComplete(data.finalScore, data.passed);
            // }, 3000); // REMOVED: setTimeout was causing stale closure issues
          }
        }
      }
    } catch (error: unknown) {
      console.error('Error auto-submitting answers:', error);
      toast.error('Failed to submit some answers. Please contact support.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Submit a single question answer
  const handleSubmitAnswer = async () => {
    // Prevent double submission during in-flight request
    if (pendingSubmitQuestionId === currentQuestion.id) {
      return;
    }
    
    const answerText = currentAnswer.trim();
    if (!answerText) {
      toast.error("Please provide an answer");
      return;
    }

    if (isCurrentQuestionSubmitted) {
      toast.info("This question has already been submitted");
      return;
    }

    // PHASE 4: Check integrity before submission - warn if too low
    if (integrityWarnings >= 5) {
      toast.warning("⚠️ Your test has too many integrity violations. Your answer will be submitted but flagged for review.");
    }

    const responseTimeMs = Date.now() - questionStartTimeRef.current;
    const responseTimeSeconds = Math.round(responseTimeMs / 1000);

    // Mark as pending IMMEDIATELY to prevent double-clicks
    setPendingSubmitQuestionId(currentQuestion.id);
    setIsSubmitting(true);

    try {
      console.log('[MasteryTestInterface] Submitting answer with textbook context:', {
        studentTextbookId, chapterIndex, topicIndex, questionId: currentQuestion.id
      });

      const { data, error } = await supabase.functions.invoke('submit-mastery-answer', {
        body: {
          testSessionId,
          questionId: currentQuestion.id,
          questionText: currentQuestion.question_text,
          studentAnswer: answerText,
          expectedKeywords: currentQuestion.expected_answer_keywords,
          difficulty: currentQuestion.difficulty,
          questionType: currentQuestion.question_type || 'theory',
          expectedNumericalAnswer: currentQuestion.expected_numerical_answer,
          responseTimeSeconds,
          expectedTimeSeconds: 3600, // Exam-wide time
          integrityData,
          autoSubmitted: false,
          // PHASE 10: Pass textbook context for server-side sync
          studentTextbookId,
          chapterIndex,
          topicIndex,
        }
      });

      setResponseTimesMs(prev => [...prev, responseTimeMs]);

      if (error) throw error;

      // Handle duplicate submission gracefully
      if (data.alreadySubmitted) {
        toast.info("This question was already submitted");
      } else {
        toast.success(data.is_correct ? "✓ Correct answer!" : "Answer submitted", { duration: 2000 });
      }

      // Mark question as submitted
      setSubmittedQuestions(prev => new Set(prev).add(currentQuestion.id));
      setQuestionResults(prev => ({
        ...prev,
        [currentQuestion.id]: { isCorrect: data.is_correct, feedback: data.feedback }
      }));

      // Only add to results if not already there (avoid duplicates in results array)
      if (!data.alreadySubmitted) {
        const newResult = {
          question: currentQuestion.question_text,
          answer: answerText,
          isCorrect: data.is_correct,
          feedback: data.feedback,
        };
        setResults(prev => [...prev, newResult]);
      }
      
      setCurrentFeedback({
        isCorrect: data.is_correct,
        feedback: data.feedback,
      });
      setShowFeedback(true);

      if (data.completed) {
        setTestCompleted(true);
        setFinalScore(data.finalScore);
        setPassed(data.passed);
        
        if (data.passed) {
          try {
            const { data: coinData, error: coinError } = await supabase.functions.invoke('award-educoins', {
              body: {
                earnType: 'mastery_test',
                sourceId: testSessionId,
                metadata: { subject, topic, score: data.finalScore, totalQuestions: questions.length }
              }
            });
            
            if (!coinError && coinData?.success) {
              setEduCoinsAwarded(coinData.coinsAwarded);
              toast.success(`🎉 You earned ${coinData.coinsAwarded} EduCoins!`, { duration: 5000 });
            }
              } catch (e) {
                console.error('Failed to award EduCoins:', e);
              }
            }
            
            // CRITICAL FIX: Call onComplete immediately without setTimeout
            console.log(`[MasteryTestInterface] Calling onComplete immediately: score=${data.finalScore}, passed=${data.passed}`);
            onComplete(data.finalScore, data.passed);
            return;
            // setTimeout(() => {
            //   onComplete(data.finalScore, data.passed);
            // }, 3000); // REMOVED: setTimeout was causing stale closure issues
          }

    } catch (error: unknown) {
      console.error('Error submitting answer:', error);
      const errorMessage = error instanceof Error ? error.message : 'Failed to submit answer';
      
      if (errorMessage?.includes('429')) {
        toast.error("Too many requests. Please wait a moment before submitting.");
      } else if (errorMessage?.includes('402')) {
        toast.error("AI service quota exceeded. Please contact support.");
      } else if (errorMessage?.includes('network') || errorMessage?.includes('fetch')) {
        toast.error("Network error. Your answer was not saved. Please try again.");
      } else if (errorMessage?.includes('concurrent')) {
        toast.error("Another submission is in progress. Please wait.");
      } else {
        toast.error(errorMessage || "Failed to submit answer. Please try again or contact support.");
      }
    } finally {
      setPendingSubmitQuestionId(null);
      setIsSubmitting(false);
    }
  };
  
  // Submit entire exam (all remaining questions)
  const handleSubmitExam = async () => {
    // FIX: If all questions already submitted, show results directly (View Results button)
    if (allQuestionsSubmitted) {
      // Calculate final score from submitted results
      const correctCount = Object.values(questionResults).filter(r => r.isCorrect).length;
      const calculatedScore = Math.round((correctCount / questions.length) * 100);
      const didPass = calculatedScore >= 70;
      
      setFinalScore(calculatedScore);
      setPassed(didPass);
      setTestCompleted(true);
      
      // Award EduCoins if passed (if not already awarded)
      if (didPass && !eduCoinsAwarded) {
        try {
          const { data: coinData, error: coinError } = await supabase.functions.invoke('award-educoins', {
            body: {
              earnType: 'mastery_test',
              sourceId: testSessionId,
              metadata: { subject, topic, score: calculatedScore, totalQuestions: questions.length }
            }
          });
          
          if (!coinError && coinData?.success) {
            setEduCoinsAwarded(coinData.coinsAwarded);
            toast.success(`🎉 You earned ${coinData.coinsAwarded} EduCoins!`, { duration: 5000 });
          }
        } catch (e) {
          console.error('Failed to award EduCoins:', e);
        }
      }
      
      // CRITICAL FIX: Call onComplete immediately without setTimeout
      console.log(`[MasteryTestInterface] View Results - calling onComplete immediately: score=${calculatedScore}, passed=${didPass}`);
      onComplete(calculatedScore, didPass);
      return;
      // setTimeout(() => {
      //   onComplete(calculatedScore, didPass);
      // }, 3000); // REMOVED: setTimeout was causing stale closure issues
      
      return; // Don't call handleExamTimeExpired
    }
    
    // Original logic for submitting unanswered questions
    const unansweredCount = questions.filter(q => !submittedQuestions.has(q.id) && !answers[q.id]?.trim()).length;
    
    if (unansweredCount > 0) {
      toast.warning(`You have ${unansweredCount} unanswered question(s). They will be marked as empty.`, { duration: 4000 });
    }
    
    await handleExamTimeExpired();
  };

  // Navigate to next question
  const handleNextQuestion = () => {
    if (currentQuestionIndex < questions.length - 1) {
      setCurrentQuestionIndex(currentQuestionIndex + 1);
      setShowFeedback(false);
      setCurrentFeedback(null);
    }
  };

  // Navigate to previous question
  const handlePrevQuestion = () => {
    if (currentQuestionIndex > 0) {
      setCurrentQuestionIndex(currentQuestionIndex - 1);
      setShowFeedback(false);
      setCurrentFeedback(null);
    }
  };

  const handleReportIssue = async () => {
    if (!reportReason.trim()) {
      toast.error("Please provide a reason for reporting");
      return;
    }

    setIsReporting(true);

    try {
      const { error } = await supabase.functions.invoke('flag-mastery-test', {
        body: {
          testSessionId,
          reason: `Question ${currentQuestionIndex + 1}: ${reportReason}`
        }
      });

      if (error) throw error;

      toast.success("Test flagged successfully. You can regenerate it now.");
      setShowReportDialog(false);
      
      setTimeout(() => {
        onClose();
      }, 1500);

    } catch (error: unknown) {
      console.error('Error reporting issue:', error);
      const errorMessage = error instanceof Error ? error.message : 'Failed to report issue';
      toast.error(errorMessage);
    } finally {
      setIsReporting(false);
    }
  };

  const handleStartTest = () => {
    setShowStartDialog(false);
    setTestStarted(true);
    trackDNAEvent('session_start', {
      session_id: testSessionId,
      total_questions: questions.length,
      started_at: new Date().toISOString()
    });
  };

  // Format time display (HH:MM:SS for exam-wide timer)
  const formatTime = (seconds: number): string => {
    const hours = Math.floor(seconds / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    if (hours > 0) {
      return `${hours}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    }
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  // Get timer color based on remaining time (exam-wide thresholds)
  const getTimerColor = (): string => {
    if (timeRemaining <= 60) return 'text-red-600 animate-pulse'; // Last minute
    if (timeRemaining <= 300) return 'text-orange-500'; // Last 5 minutes
    return 'text-green-600';
  };
  
  // Get question status for navigation
  const getQuestionStatus = (index: number): 'current' | 'submitted-correct' | 'submitted-incorrect' | 'answered' | 'unanswered' => {
    if (index === currentQuestionIndex) return 'current';
    const questionId = questions[index].id;
    if (submittedQuestions.has(questionId)) {
      return questionResults[questionId]?.isCorrect ? 'submitted-correct' : 'submitted-incorrect';
    }
    if (answers[questionId]?.trim()) return 'answered';
    return 'unanswered';
  };
  
  const getQuestionButtonStyle = (status: string): string => {
    switch (status) {
      case 'current': return 'ring-2 ring-primary bg-primary text-primary-foreground';
      case 'submitted-correct': return 'bg-green-500 text-white hover:bg-green-600';
      case 'submitted-incorrect': return 'bg-orange-500 text-white hover:bg-orange-600';
      case 'answered': return 'bg-blue-500 text-white hover:bg-blue-600';
      default: return 'bg-muted hover:bg-muted/80';
    }
  };

  // Get integrity status badge
  const getIntegrityBadge = () => {
    if (integrityWarnings === 0) {
      return <Badge variant="outline" className="bg-green-500/10 text-green-600 border-green-500/30"><Shield className="w-3 h-3 mr-1" />Good Standing</Badge>;
    } else if (integrityWarnings <= 2) {
      return <Badge variant="outline" className="bg-yellow-500/10 text-yellow-600 border-yellow-500/30"><AlertTriangle className="w-3 h-3 mr-1" />{integrityWarnings} Warning{integrityWarnings > 1 ? 's' : ''}</Badge>;
    } else {
      return <Badge variant="outline" className="bg-red-500/10 text-red-600 border-red-500/30"><AlertTriangle className="w-3 h-3 mr-1" />Review Required</Badge>;
    }
  };

  // ============= INLINE START SCREEN (NOT A MODAL) =============
  // This renders INLINE to prevent blank screen issues with modal portals
  if (showStartDialog) {
    return (
      <Card className="w-full max-w-3xl mx-auto my-4">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Shield className="w-5 h-5 text-primary" />
            Test Integrity Rules
          </CardTitle>
          <CardDescription>
            Please read these rules carefully before starting your test.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="bg-amber-50 dark:bg-amber-950/30 border border-amber-500/30 rounded-lg p-4">
            <h4 className="font-semibold text-amber-700 dark:text-amber-400 mb-2">⚠️ Important Rules:</h4>
            <ul className="text-sm space-y-2 text-amber-800 dark:text-amber-300">
            <li className="flex items-start gap-2">
              <Timer className="w-4 h-4 mt-0.5 flex-shrink-0" />
              <span>You have <strong>60 minutes</strong> to complete the entire exam. Solve questions in any order you like.</span>
            </li>
              <li className="flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 mt-0.5 flex-shrink-0" />
                <span><strong>Switching tabs</strong> will be recorded and flagged.</span>
              </li>
              <li className="flex items-start gap-2">
                <XCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
                <span><strong>Copying</strong> is disabled during the test.</span>
              </li>
            <li className="flex items-start gap-2">
              <XCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
              <span><strong>Pasting</strong> is disabled during the test.</span>
            </li>
              <li className="flex items-start gap-2">
                <Shield className="w-4 h-4 mt-0.5 flex-shrink-0" />
                <span>Your <strong>focus time</strong> and activity are monitored.</span>
              </li>
            </ul>
          </div>

          <div className="bg-muted/50 rounded-lg p-4">
            <p className="text-sm text-muted-foreground">
              Suspicious activity may result in your test being flagged for review. 
              Answer honestly and to the best of your ability!
            </p>
          </div>

          <div className="flex gap-3 pt-2">
            <Button variant="outline" onClick={onClose} className="flex-1">
              Back to Chat
            </Button>
            <Button onClick={handleStartTest} className="flex-1 gap-2 bg-green-600 hover:bg-green-700">
              <CheckCircle2 className="w-4 h-4" />
              Start Mastery Test
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (testCompleted) {
    return (
      <Card className="w-full max-w-3xl mx-auto">
        <CardHeader className="text-center">
          <div className="flex justify-center mb-4">
            {passed ? (
              <Trophy className="w-16 h-16 text-yellow-500" />
            ) : (
              <RefreshCw className="w-16 h-16 text-orange-500" />
            )}
          </div>
          <CardTitle className="text-3xl">
            {passed ? "🎉 Congratulations!" : "Keep Learning!"}
          </CardTitle>
          <CardDescription className="text-lg mt-2">
            You scored <span className="font-bold text-2xl">{finalScore.toFixed(0)}%</span>
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="bg-muted/30 p-4 rounded-lg">
            <div className="flex justify-between items-center mb-2">
              <span className="font-semibold">Correct Answers:</span>
              <Badge variant={passed ? "default" : "secondary"}>
                {correctAnswers + 1}/{questions.length}
              </Badge>
            </div>
            <Progress value={finalScore} className="h-3" />
          </div>

          {passed ? (
            <div className="text-center space-y-4">
              <p className="text-lg">
                You've mastered <span className="font-bold">{topic}</span>! 🎓
              </p>
              <p className="text-muted-foreground">
                Great job! You're ready to move on to more advanced topics.
              </p>
              
              {eduCoinsAwarded && (
                <div className="mt-4 p-4 bg-amber-50 dark:bg-amber-950/30 border border-amber-500/30 rounded-xl">
                  <div className="flex items-center justify-center gap-2">
                    <Coins className="w-6 h-6 text-amber-500" />
                    <span className="text-xl font-bold text-amber-600 dark:text-amber-400">
                      +{eduCoinsAwarded} EduCoins Earned!
                    </span>
                  </div>
                  <p className="text-sm text-muted-foreground mt-1">
                    {finalScore >= 90 ? 'Bonus for excellent performance!' : 'Keep earning coins by mastering more topics!'}
                  </p>
                </div>
              )}
            </div>
          ) : (
            <div className="text-center space-y-4">
              <p className="text-lg">
                You need 70% to pass. Don't worry - review the feedback and try again!
              </p>
              <p className="text-muted-foreground">
                Take some time to review the concepts and retry when you're ready.
              </p>
            </div>
          )}

          <div className="flex gap-3 justify-center">
            {!passed && (
              <Button onClick={onClose} variant="outline">
                Review Feedback
              </Button>
            )}
            <Button onClick={onClose}>
              {passed ? "Continue Learning" : "Close"}
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  const getDifficultyLabelColor = (label: string) => {
    switch (label) {
      case 'beginner': return 'bg-green-500/10 text-green-600 border-green-500/30';
      case 'developing': return 'bg-blue-500/10 text-blue-600 border-blue-500/30';
      case 'intermediate': return 'bg-yellow-500/10 text-yellow-600 border-yellow-500/30';
      case 'advanced': return 'bg-orange-500/10 text-orange-600 border-orange-500/30';
      case 'expert': return 'bg-red-500/10 text-red-600 border-red-500/30';
      default: return 'bg-secondary text-secondary-foreground';
    }
  };

  return (
    <Card className="w-full max-w-3xl mx-auto">
      <CardHeader>
        <div className="flex justify-between items-start mb-2">
          <div>
            <CardTitle>Mastery Test: {topic}</CardTitle>
            <CardDescription>{subject}</CardDescription>
          </div>
          <div className="flex flex-col items-end gap-2">
            {/* Timer Display */}
            <div className={`flex items-center gap-2 text-2xl font-bold ${getTimerColor()}`}>
              <Timer className="w-6 h-6" />
              {formatTime(timeRemaining)}
            </div>
            <div className="flex items-center gap-2">
              {getIntegrityBadge()}
              <Badge variant="secondary">
                {currentQuestionIndex + 1} / {questions.length}
              </Badge>
            </div>
          </div>
        </div>
        
        <div className="flex items-center gap-2 justify-between">
          <div className="flex items-center gap-2 flex-wrap">
            {adaptiveInfo && (
              <Badge variant="outline" className={getDifficultyLabelColor(adaptiveInfo.difficultyLabel)}>
                {adaptiveInfo.difficultyLabel.charAt(0).toUpperCase() + adaptiveInfo.difficultyLabel.slice(1)} Level
              </Badge>
            )}
            <Badge variant={currentQuestion.difficulty === 'hard' ? 'destructive' : currentQuestion.difficulty === 'medium' ? 'default' : 'secondary'}>
              {currentQuestion.difficulty}
            </Badge>
            {currentQuestion.question_type === 'numerical' && (
              <Badge variant="outline" className="bg-purple-500/10 text-purple-600 border-purple-500/30">
                📊 Numerical
              </Badge>
            )}
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setShowReportDialog(true)}
            className="text-muted-foreground hover:text-destructive"
          >
            <AlertCircle className="w-4 h-4 mr-1" />
            Report
          </Button>
        </div>
        
        <Progress value={(submittedCount / questions.length) * 100} className="h-2 mt-2" />
        <div className="flex justify-between items-center mt-2 text-sm">
          <span className="text-muted-foreground">
            Submitted: {submittedCount}/{questions.length} questions
          </span>
          <span className="text-muted-foreground">
            Correct: {correctAnswers}
          </span>
        </div>
        
        {/* EXAM-STYLE QUESTION NAVIGATION */}
        <div className="flex flex-wrap gap-2 mt-4 p-3 bg-muted/30 rounded-lg">
          <span className="text-sm font-medium mr-2 self-center">📋 Jump to question:</span>
          {questions.map((q, index) => {
            const status = getQuestionStatus(index);
            return (
              <Button
                key={q.id}
                variant="outline"
                size="sm"
                onClick={() => handleSelectQuestion(index)}
                className={`w-10 h-10 p-0 ${getQuestionButtonStyle(status)}`}
              >
                {index + 1}
              </Button>
            );
          })}
        </div>
        <p className="text-xs text-muted-foreground mt-1">
          💡 Tip: Click any number above to jump between questions. Submit answers in any order.
        </p>
        <div className="flex gap-4 text-xs text-muted-foreground mt-2">
          <span className="flex items-center gap-1"><span className="w-3 h-3 rounded bg-muted"></span> Not answered</span>
          <span className="flex items-center gap-1"><span className="w-3 h-3 rounded bg-blue-500"></span> Answered (draft)</span>
          <span className="flex items-center gap-1"><span className="w-3 h-3 rounded bg-green-500"></span> Correct</span>
          <span className="flex items-center gap-1"><span className="w-3 h-3 rounded bg-orange-500"></span> Incorrect</span>
        </div>
      </CardHeader>

      <CardContent className="space-y-6">
        {/* PHASE 4: Integrity Warning Banner - Show when issues detected */}
        {integrityWarnings > 2 && (
          <div className="bg-amber-500/10 border border-amber-500/30 rounded-lg px-4 py-3 flex items-center gap-3 animate-in fade-in-50">
            <AlertTriangle className="w-5 h-5 text-amber-500 flex-shrink-0" />
            <div className="flex-1">
              <span className="text-sm font-medium text-amber-700 dark:text-amber-400">
                {integrityWarnings} integrity warnings detected
              </span>
              <p className="text-xs text-amber-600 dark:text-amber-300 mt-0.5">
                Your test may be flagged for review. Please focus on answering honestly.
              </p>
            </div>
          </div>
        )}

        {/* Severe integrity violation warning */}
        {integrityWarnings >= 5 && (
          <div className="bg-red-500/10 border border-red-500/30 rounded-lg px-4 py-3 flex items-center gap-3">
            <XCircle className="w-5 h-5 text-red-500 flex-shrink-0" />
            <div className="flex-1">
              <span className="text-sm font-medium text-red-700 dark:text-red-400">
                Too many integrity violations
              </span>
              <p className="text-xs text-red-600 dark:text-red-300 mt-0.5">
                Your test will be flagged for manual review. Answers may receive reduced credit.
              </p>
            </div>
          </div>
        )}

        <div>
          <h3 className="font-semibold text-lg mb-3">
            Question {currentQuestionIndex + 1}:
          </h3>
          <p className="text-base leading-relaxed">
            {currentQuestion.question_text}
          </p>
          {currentQuestion.requires_steps && (
            <p className="text-sm text-amber-600 dark:text-amber-400 mt-2">
              📝 <strong>Show your working:</strong> This question requires step-by-step solution.
            </p>
          )}
        </div>

        {!showFeedback && !isCurrentQuestionSubmitted ? (
          <>
            <div className="space-y-3">
              <label className="text-sm font-medium mb-2 block">
                Your Answer:
              </label>
              
              {/* Math Keyboard - Only shown for math-related subjects */}
              {showMathKeyboard && (
                <MathKeyboard 
                  onInsert={handleMathSymbolInsert}
                  compact={true}
                />
              )}
              
              <Textarea
                ref={textareaRef}
                value={currentAnswer}
                onChange={(e) => handleAnswerChange(e.target.value)}
                placeholder={currentQuestion.question_type === 'numerical' 
                  ? "Show your working step by step, then provide your final numerical answer..."
                  : "Type your detailed answer here..."}
                className="min-h-[150px]"
                disabled={isSubmitting}
              />
            </div>

            <div className="flex gap-3">
              <Button
                onClick={handlePrevQuestion}
                disabled={currentQuestionIndex === 0}
                variant="outline"
                size="lg"
              >
                ← Previous
              </Button>
              
              <Button
                onClick={handleSubmitAnswer}
                disabled={isSubmitting || !currentAnswer.trim()}
                className="flex-1"
                size="lg"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Verifying Answer...
                  </>
                ) : (
                  "Submit Answer"
                )}
              </Button>
              
              <Button
                onClick={handleNextQuestion}
                disabled={currentQuestionIndex === questions.length - 1}
                variant="outline"
                size="lg"
              >
                Next →
              </Button>
            </div>
            
            {/* Submit Exam Button */}
            {submittedCount > 0 && (
              <div className="pt-4 border-t">
                <Button
                  onClick={handleSubmitExam}
                  disabled={isSubmitting}
                  variant="default"
                  size="lg"
                  className="w-full bg-green-600 hover:bg-green-700"
                >
                  {allQuestionsSubmitted ? "View Results" : `Submit Exam (${submittedCount}/${questions.length} answered)`}
                </Button>
              </div>
            )}
          </>
        ) : (
          <>
            <div className={`p-4 rounded-lg border-2 ${
              (isCurrentQuestionSubmitted ? questionResults[currentQuestion.id]?.isCorrect : currentFeedback?.isCorrect)
                ? 'bg-green-50 border-green-500 dark:bg-green-950/20' 
                : 'bg-orange-50 border-orange-500 dark:bg-orange-950/20'
            }`}>
              <div className="flex items-start gap-3 mb-3">
                {(isCurrentQuestionSubmitted ? questionResults[currentQuestion.id]?.isCorrect : currentFeedback?.isCorrect) ? (
                  <CheckCircle2 className="w-6 h-6 text-green-600 flex-shrink-0 mt-1" />
                ) : (
                  <XCircle className="w-6 h-6 text-orange-600 flex-shrink-0 mt-1" />
                )}
                <div>
                  <h4 className="font-semibold text-lg mb-2">
                    {(isCurrentQuestionSubmitted ? questionResults[currentQuestion.id]?.isCorrect : currentFeedback?.isCorrect) ? "Correct! ✓" : "Not Quite"}
                  </h4>
                  <p className="text-sm leading-relaxed">
                    {isCurrentQuestionSubmitted ? questionResults[currentQuestion.id]?.feedback : currentFeedback?.feedback}
                  </p>
                </div>
              </div>
            </div>

            <div className="bg-secondary/10 p-3 rounded-lg">
              <p className="text-sm"><span className="font-semibold">Your answer:</span> {currentAnswer || '(No answer)'}</p>
            </div>

            <div className="flex gap-3">
              <Button
                onClick={handlePrevQuestion}
                disabled={currentQuestionIndex === 0}
                variant="outline"
                size="lg"
              >
                ← Previous
              </Button>
              
              <Button
                onClick={handleNextQuestion}
                className="flex-1"
                size="lg"
                disabled={currentQuestionIndex === questions.length - 1}
              >
                Next Question →
              </Button>
            </div>
            
            {/* Submit Exam Button */}
            <div className="pt-4 border-t">
              <Button
                onClick={handleSubmitExam}
                disabled={isSubmitting}
                variant="default"
                size="lg"
                className="w-full bg-green-600 hover:bg-green-700"
              >
                {allQuestionsSubmitted ? "View Results" : `Submit Exam (${submittedCount}/${questions.length} answered)`}
              </Button>
            </div>
          </>
        )}
      </CardContent>

      <AlertDialog open={showReportDialog} onOpenChange={setShowReportDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Report Test Issue</AlertDialogTitle>
            <AlertDialogDescription>
              If you believe this question is incorrect, unclear, or has issues, please describe the problem below.
              This will flag the test and allow you to regenerate it.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <Textarea
            value={reportReason}
            onChange={(e) => setReportReason(e.target.value)}
            placeholder="Describe the issue (e.g., 'Question is ambiguous', 'Incorrect topic', 'Typo in question')..."
            className="min-h-[100px]"
          />
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isReporting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleReportIssue}
              disabled={isReporting || !reportReason.trim()}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {isReporting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Reporting...
                </>
              ) : (
                "Report & Flag Test"
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  );
}

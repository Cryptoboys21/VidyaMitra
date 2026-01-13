import { useState, useEffect, useRef, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { CheckCircle2, XCircle, Loader2, Trophy, RefreshCw, AlertCircle, Coins, SkipForward, Timer, Shield, AlertTriangle } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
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
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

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
}

export default function MasteryTestInterface({
  testSessionId,
  questions,
  subject,
  topic,
  onComplete,
  onClose,
  adaptiveInfo,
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
  const [skippedQuestions, setSkippedQuestions] = useState<Set<string>>(new Set());
  const [retryCount, setRetryCount] = useState<Record<string, number>>({});

  // ============= PHASE 1: TIME LIMIT STATE =============
  const [timeRemaining, setTimeRemaining] = useState<number>(90);
  const [showStartDialog, setShowStartDialog] = useState(true);
  const [testStarted, setTestStarted] = useState(false);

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

  const currentQuestion = questions[currentQuestionIndex];
  const progress = ((currentQuestionIndex + 1) / questions.length) * 100;
  const correctAnswers = results.filter(r => r.isCorrect).length;

  // Get time limit for current question
  const getTimeLimit = useCallback((question: Question): number => {
    if (question.time_limit_seconds) {
      return question.time_limit_seconds;
    }
    // Default time limits based on difficulty
    const baseTime = question.difficulty === 'easy' ? 60 : question.difficulty === 'medium' ? 90 : 120;
    return question.question_type === 'numerical' ? baseTime + 30 : baseTime;
  }, []);

  // Reset timer when question changes
  useEffect(() => {
    if (testStarted && !showFeedback) {
      const timeLimit = getTimeLimit(currentQuestion);
      setTimeRemaining(timeLimit);
      questionStartTimeRef.current = Date.now();
    }
  }, [currentQuestionIndex, testStarted, showFeedback, currentQuestion, getTimeLimit]);

  // ============= PHASE 1: COUNTDOWN TIMER =============
  useEffect(() => {
    if (!testStarted || showFeedback || testCompleted) return;

    const timer = setInterval(() => {
      setTimeRemaining((prev) => {
        if (prev <= 1) {
          // Auto-submit when time runs out
          clearInterval(timer);
          handleAutoSubmit();
          return 0;
        }
        // Show warnings at specific times
        if (prev === 30) {
          toast.warning("⏰ 30 seconds remaining!", { duration: 3000 });
        } else if (prev === 15) {
          toast.warning("⏰ 15 seconds! Submit your answer soon!", { duration: 3000 });
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [testStarted, showFeedback, testCompleted, currentQuestionIndex]);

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

    // Paste detection (allow but track)
    const handlePaste = (e: ClipboardEvent) => {
      setIntegrityData(prev => ({
        ...prev,
        pasteAttempts: prev.pasteAttempts + 1
      }));
      setIntegrityWarnings(prev => prev + 1);
      toast.warning("⚠️ Paste detected and logged", { duration: 3000 });
      // Allow the paste to proceed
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

  // Auto-submit handler for time expiry
  const handleAutoSubmit = async () => {
    if (isSubmitting) return;

    toast.error("⏰ Time's up! Auto-submitting your answer...", { duration: 3000 });
    
    const responseTimeMs = Date.now() - questionStartTimeRef.current;
    const responseTimeSeconds = Math.round(responseTimeMs / 1000);
    const expectedTimeSeconds = getTimeLimit(currentQuestion);

    setIsSubmitting(true);

    try {
      const { data, error } = await supabase.functions.invoke('submit-mastery-answer', {
        body: {
          testSessionId,
          questionId: currentQuestion.id,
          questionText: currentQuestion.question_text,
          studentAnswer: answer || '', // Allow empty for auto-submit
          expectedKeywords: currentQuestion.expected_answer_keywords,
          difficulty: currentQuestion.difficulty,
          questionType: currentQuestion.question_type || 'theory',
          expectedNumericalAnswer: currentQuestion.expected_numerical_answer,
          responseTimeSeconds,
          expectedTimeSeconds,
          integrityData,
          autoSubmitted: true,
        }
      });

      setResponseTimesMs(prev => [...prev, responseTimeMs]);

      if (error) throw error;

      const newResult = {
        question: currentQuestion.question_text,
        answer: answer || '(Time expired)',
        isCorrect: data.is_correct,
        feedback: data.feedback,
      };

      setResults([...results, newResult]);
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
            const coinsToAward = data.finalScore >= 90 ? 50 : data.finalScore >= 80 ? 35 : 25;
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
        
        setTimeout(() => {
          onComplete(data.finalScore, data.passed);
        }, 3000);
      }

    } catch (error: unknown) {
      console.error('Error auto-submitting answer:', error);
      const errorMessage = error instanceof Error ? error.message : 'Failed to submit answer';
      toast.error(errorMessage);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSubmitAnswer = async () => {
    if (!answer.trim()) {
      toast.error("Please provide an answer");
      return;
    }

    // PHASE 4: Check integrity before submission - warn if too low
    if (integrityWarnings >= 5) {
      toast.warning("⚠️ Your test has too many integrity violations. Your answer will be submitted but flagged for review.");
    }

    const responseTimeMs = Date.now() - questionStartTimeRef.current;
    const responseTimeSeconds = Math.round(responseTimeMs / 1000);
    const expectedTimeSeconds = getTimeLimit(currentQuestion);

    setIsSubmitting(true);

    try {
      const { data, error } = await supabase.functions.invoke('submit-mastery-answer', {
        body: {
          testSessionId,
          questionId: currentQuestion.id,
          questionText: currentQuestion.question_text,
          studentAnswer: answer,
          expectedKeywords: currentQuestion.expected_answer_keywords,
          difficulty: currentQuestion.difficulty,
          questionType: currentQuestion.question_type || 'theory',
          expectedNumericalAnswer: currentQuestion.expected_numerical_answer,
          responseTimeSeconds,
          expectedTimeSeconds,
          integrityData,
          autoSubmitted: false,
        }
      });

      setResponseTimesMs(prev => [...prev, responseTimeMs]);

      if (error) throw error;

      const newResult = {
        question: currentQuestion.question_text,
        answer,
        isCorrect: data.is_correct,
        feedback: data.feedback,
      };

      setResults([...results, newResult]);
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
            const coinsToAward = data.finalScore >= 90 ? 50 : data.finalScore >= 80 ? 35 : 25;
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
        
        setTimeout(() => {
          onComplete(data.finalScore, data.passed);
        }, 3000);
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
      setIsSubmitting(false);
    }
  };

  const handleNextQuestion = () => {
    if (currentQuestionIndex < questions.length - 1) {
      setCurrentQuestionIndex(currentQuestionIndex + 1);
      setAnswer("");
      setShowFeedback(false);
      setCurrentFeedback(null);
    }
  };

  const handleSkipQuestion = async () => {
    const questionId = currentQuestion.id;
    setSkippedQuestions(prev => new Set(prev).add(questionId));
    
    await trackDNAEvent('skip', {
      question_id: questionId,
      question_index: currentQuestionIndex + 1,
      total_questions: questions.length,
      time_on_question_seconds: Math.round((Date.now() - questionStartTimeRef.current) / 1000),
      difficulty: currentQuestion.difficulty,
      frustration_indicator: true
    });

    toast.info("Question skipped. You can come back to it later.");
    
    if (currentQuestionIndex < questions.length - 1) {
      setCurrentQuestionIndex(currentQuestionIndex + 1);
      setAnswer("");
      setShowFeedback(false);
      setCurrentFeedback(null);
    }
  };

  const handleRetryQuestion = async () => {
    const questionId = currentQuestion.id;
    const newRetryCount = (retryCount[questionId] || 0) + 1;
    setRetryCount(prev => ({ ...prev, [questionId]: newRetryCount }));
    
    await trackDNAEvent('retry', {
      question_id: questionId,
      question_index: currentQuestionIndex + 1,
      retry_attempt: newRetryCount,
      difficulty: currentQuestion.difficulty,
      persistence_indicator: true,
      previous_answer_was_correct: false
    });

    setAnswer("");
    setShowFeedback(false);
    setCurrentFeedback(null);
    questionStartTimeRef.current = Date.now();
    setTimeRemaining(getTimeLimit(currentQuestion));
    
    toast.info(`Retry attempt #${newRetryCount}. Try again!`);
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

  // Format time display
  const formatTime = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  // Get timer color based on remaining time
  const getTimerColor = (): string => {
    if (timeRemaining <= 15) return 'text-red-600 animate-pulse';
    if (timeRemaining <= 30) return 'text-orange-500';
    return 'text-green-600';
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

  // ============= START DIALOG =============
  if (showStartDialog) {
    return (
      <Dialog open={showStartDialog} onOpenChange={() => {}}>
        <DialogContent className="sm:max-w-lg" onPointerDownOutside={(e) => e.preventDefault()}>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Shield className="w-5 h-5 text-primary" />
              Test Integrity Rules
            </DialogTitle>
            <DialogDescription className="text-left">
              Please read these rules carefully before starting your test.
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4 py-4">
            <div className="bg-amber-50 dark:bg-amber-950/30 border border-amber-500/30 rounded-lg p-4">
              <h4 className="font-semibold text-amber-700 dark:text-amber-400 mb-2">⚠️ Important Rules:</h4>
              <ul className="text-sm space-y-2 text-amber-800 dark:text-amber-300">
                <li className="flex items-start gap-2">
                  <Timer className="w-4 h-4 mt-0.5 flex-shrink-0" />
                  <span>Each question has a <strong>time limit</strong> (60-150 seconds). Answer before time expires.</span>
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
                  <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
                  <span><strong>Pasting</strong> is allowed but will be tracked.</span>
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
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button onClick={handleStartTest} className="gap-2">
              <CheckCircle2 className="w-4 h-4" />
              I Understand - Start Test
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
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
        
        <Progress value={progress} className="h-2 mt-2" />
        <div className="flex justify-between items-center mt-2 text-sm">
          <span className="text-muted-foreground">
            Score so far: {correctAnswers}/{currentQuestionIndex} correct
          </span>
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

        {!showFeedback ? (
          <>
            <div>
              <label className="text-sm font-medium mb-2 block">
                Your Answer:
              </label>
              <Textarea
                value={answer}
                onChange={(e) => setAnswer(e.target.value)}
                placeholder={currentQuestion.question_type === 'numerical' 
                  ? "Show your working step by step, then provide your final numerical answer..."
                  : "Type your detailed answer here..."}
                className="min-h-[150px]"
                disabled={isSubmitting}
              />
            </div>

            <div className="flex gap-3">
              <Button
                onClick={handleSubmitAnswer}
                disabled={isSubmitting || !answer.trim()}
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
              
              {currentQuestionIndex < questions.length - 1 && (
                <Button
                  onClick={handleSkipQuestion}
                  disabled={isSubmitting}
                  variant="outline"
                  size="lg"
                >
                  <SkipForward className="mr-2 h-4 w-4" />
                  Skip
                </Button>
              )}
            </div>
          </>
        ) : (
          <>
            <div className={`p-4 rounded-lg border-2 ${
              currentFeedback?.isCorrect 
                ? 'bg-green-50 border-green-500 dark:bg-green-950/20' 
                : 'bg-orange-50 border-orange-500 dark:bg-orange-950/20'
            }`}>
              <div className="flex items-start gap-3 mb-3">
                {currentFeedback?.isCorrect ? (
                  <CheckCircle2 className="w-6 h-6 text-green-600 flex-shrink-0 mt-1" />
                ) : (
                  <XCircle className="w-6 h-6 text-orange-600 flex-shrink-0 mt-1" />
                )}
                <div>
                  <h4 className="font-semibold text-lg mb-2">
                    {currentFeedback?.isCorrect ? "Correct! ✓" : "Not Quite"}
                  </h4>
                  <p className="text-sm leading-relaxed">
                    {currentFeedback?.feedback}
                  </p>
                </div>
              </div>
            </div>

            <div className="bg-secondary/10 p-3 rounded-lg">
              <p className="text-sm"><span className="font-semibold">Your answer:</span> {answer || '(Time expired)'}</p>
            </div>

            <div className="flex gap-3">
              {!currentFeedback?.isCorrect && (retryCount[currentQuestion.id] || 0) < 2 && (
                <Button
                  onClick={handleRetryQuestion}
                  variant="outline"
                  size="lg"
                  className="flex-1"
                >
                  <RefreshCw className="mr-2 h-4 w-4" />
                  Retry ({2 - (retryCount[currentQuestion.id] || 0)} left)
                </Button>
              )}
              
              <Button
                onClick={handleNextQuestion}
                className="flex-1"
                size="lg"
              >
                {currentQuestionIndex < questions.length - 1 ? (
                  "Next Question →"
                ) : (
                  "View Results"
                )}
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

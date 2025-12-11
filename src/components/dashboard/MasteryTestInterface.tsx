import { useState, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { CheckCircle2, XCircle, Loader2, Trophy, RefreshCw, AlertCircle, Coins } from "lucide-react";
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

interface Question {
  id: string;
  question_text: string;
  difficulty: string;
  key_concepts?: string[];
  expected_answer_keywords?: string[];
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

  // Phase 2: Response time tracking
  const questionStartTimeRef = useRef<number>(Date.now());
  const [responseTimesMs, setResponseTimesMs] = useState<number[]>([]);

  // Reset question start time when question changes
  useEffect(() => {
    questionStartTimeRef.current = Date.now();
  }, [currentQuestionIndex]);

  const currentQuestion = questions[currentQuestionIndex];
  const progress = ((currentQuestionIndex + 1) / questions.length) * 100;
  const correctAnswers = results.filter(r => r.isCorrect).length;

  const handleSubmitAnswer = async () => {
    if (!answer.trim()) {
      toast.error("Please provide an answer");
      return;
    }

    // Phase 2: Calculate response time
    const responseTimeMs = Date.now() - questionStartTimeRef.current;
    const responseTimeSeconds = Math.round(responseTimeMs / 1000);
    
    // Expected time based on difficulty (in seconds)
    const expectedTimeByDifficulty: Record<string, number> = {
      easy: 60,
      medium: 120,
      hard: 180
    };
    const expectedTimeSeconds = expectedTimeByDifficulty[currentQuestion.difficulty] || 120;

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
          // Phase 2: Include response time data
          responseTimeSeconds,
          expectedTimeSeconds,
        }
      });

      // Track response time for stats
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

      // Check if test is completed
      if (data.completed) {
        setTestCompleted(true);
        setFinalScore(data.finalScore);
        setPassed(data.passed);
        
        // Award EduCoins for passing the test
        if (data.passed) {
          try {
            const coinsToAward = data.finalScore >= 90 ? 50 : data.finalScore >= 80 ? 35 : 25;
            const { data: coinData, error: coinError } = await supabase.functions.invoke('award-educoins', {
              body: {
                earnType: 'mastery_test',
                sourceId: testSessionId,
                metadata: {
                  subject,
                  topic,
                  score: data.finalScore,
                  totalQuestions: questions.length
                }
              }
            });
            
            if (!coinError && coinData?.success) {
              setEduCoinsAwarded(coinData.coinsAwarded);
              toast.success(`🎉 You earned ${coinData.coinsAwarded} EduCoins!`, { duration: 5000 });
            }
          } catch (e) {
            console.error('Failed to award EduCoins:', e);
            // Don't show error to user - coins are a bonus, not critical
          }
        }
        
        setTimeout(() => {
          onComplete(data.finalScore, data.passed);
        }, 3000);
      }

    } catch (error: any) {
      console.error('Error submitting answer:', error);
      
      // Provide specific error messages
      if (error.message?.includes('429')) {
        toast.error("Too many requests. Please wait a moment before submitting.");
      } else if (error.message?.includes('402')) {
        toast.error("AI service quota exceeded. Please contact support.");
      } else if (error.message?.includes('network') || error.message?.includes('fetch')) {
        toast.error("Network error. Your answer was not saved. Please try again.");
      } else if (error.message?.includes('concurrent')) {
        toast.error("Another submission is in progress. Please wait.");
      } else {
        toast.error(error.message || "Failed to submit answer. Please try again or contact support.");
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

  const handleReportIssue = async () => {
    if (!reportReason.trim()) {
      toast.error("Please provide a reason for reporting");
      return;
    }

    setIsReporting(true);

    try {
      const { data, error } = await supabase.functions.invoke('flag-mastery-test', {
        body: {
          testSessionId,
          reason: `Question ${currentQuestionIndex + 1}: ${reportReason}`
        }
      });

      if (error) throw error;

      toast.success("Test flagged successfully. You can regenerate it now.");
      setShowReportDialog(false);
      
      // Close the test interface after a short delay
      setTimeout(() => {
        onClose();
      }, 1500);

    } catch (error: any) {
      console.error('Error reporting issue:', error);
      toast.error(error.message || "Failed to report issue");
    } finally {
      setIsReporting(false);
    }
  };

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
          <div className="bg-secondary/20 p-4 rounded-lg">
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
              
              {/* EduCoins Reward Display */}
              {eduCoinsAwarded && (
                <div className="mt-4 p-4 bg-gradient-to-r from-amber-500/10 to-orange-500/10 border border-amber-500/30 rounded-xl">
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

  // Helper to get difficulty label color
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
          <div className="flex items-center gap-2">
            <Badge variant="secondary">
              {currentQuestionIndex + 1} / {questions.length}
            </Badge>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setShowReportDialog(true)}
              className="text-muted-foreground hover:text-destructive"
            >
              <AlertCircle className="w-4 h-4 mr-1" />
              Report Issue
            </Button>
          </div>
        </div>
        
        {/* Adaptive Difficulty Indicator */}
        {adaptiveInfo && (
          <div className="flex items-center gap-2 mb-2 flex-wrap">
            <Badge variant="outline" className={getDifficultyLabelColor(adaptiveInfo.difficultyLabel)}>
              {adaptiveInfo.difficultyLabel.charAt(0).toUpperCase() + adaptiveInfo.difficultyLabel.slice(1)} Level
            </Badge>
            <span className="text-xs text-muted-foreground">
              Adapted to your performance ({(adaptiveInfo.difficultyLevel * 100).toFixed(0)}% difficulty)
            </span>
          </div>
        )}
        
        <Progress value={progress} className="h-2" />
        <div className="flex justify-between items-center mt-2 text-sm">
          <span className="text-muted-foreground">
            Score so far: {correctAnswers}/{currentQuestionIndex} correct
          </span>
          <Badge variant={currentQuestion.difficulty === 'hard' ? 'destructive' : currentQuestion.difficulty === 'medium' ? 'default' : 'secondary'}>
            {currentQuestion.difficulty}
          </Badge>
        </div>
      </CardHeader>

      <CardContent className="space-y-6">
        <div>
          <h3 className="font-semibold text-lg mb-3">
            Question {currentQuestionIndex + 1}:
          </h3>
          <p className="text-base leading-relaxed">
            {currentQuestion.question_text}
          </p>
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
                placeholder="Type your detailed answer here..."
                className="min-h-[150px]"
                disabled={isSubmitting}
              />
            </div>

            <Button
              onClick={handleSubmitAnswer}
              disabled={isSubmitting || !answer.trim()}
              className="w-full"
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
              <p className="text-sm"><span className="font-semibold">Your answer:</span> {answer}</p>
            </div>

            <Button
              onClick={handleNextQuestion}
              className="w-full"
              size="lg"
            >
              {currentQuestionIndex < questions.length - 1 ? (
                "Next Question →"
              ) : (
                "View Results"
              )}
            </Button>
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

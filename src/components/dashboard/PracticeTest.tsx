import { useState, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Loader2, Trophy, AlertCircle, CheckCircle2 } from "lucide-react";
import { useTranslation } from '@/hooks/useTranslation';

interface PracticeTestProps {
  profile: any;
  onComplete: (sessionId: string, score: number, totalQuestions: number) => void;
}

interface Question {
  id: string;
  question_text: string;
  options: string[];
  correct_answer: string;
  difficulty: string;
  topic: string;
}

interface QuestionResponseTime {
  questionId: string;
  responseTimeMs: number;
  difficulty: string;
}

export default function PracticeTest({ profile, onComplete }: PracticeTestProps) {
  const { t } = useTranslation();
  const [loading, setLoading] = useState(false);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, string>>({});
  const [showResults, setShowResults] = useState(false);
  const [score, setScore] = useState(0);
  const [timeLeft, setTimeLeft] = useState(3600); // 60 minutes
  const [isStarted, setIsStarted] = useState(false);
  const [selectedSubject, setSelectedSubject] = useState<string>("Math");
  
  // Phase 2: Enhanced tracking
  const sessionStartTimeRef = useRef<number>(0);
  const questionStartTimeRef = useRef<number>(0);
  const [questionResponseTimes, setQuestionResponseTimes] = useState<QuestionResponseTime[]>([]);

  // Reset question timer when question changes
  useEffect(() => {
    if (isStarted && questions.length > 0) {
      questionStartTimeRef.current = Date.now();
    }
  }, [currentQuestionIndex, isStarted, questions.length]);

  // Timer countdown
  useEffect(() => {
    if (!isStarted || showResults) return;

    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          handleSubmitTest();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [isStarted, showResults]);

  const startTest = async () => {
    setLoading(true);
    try {
      // Create practice session
      const subjects = selectedSubject === "Mixed" 
        ? ["Math", "Physics", "Chemistry"] 
        : [selectedSubject];

      const { data: session, error: sessionError } = await supabase
        .from("practice_sessions")
        .insert({
          student_id: profile.id,
          subject: selectedSubject,
          academic_level: `Grade ${profile.grade}`,
          exam_type: profile.curriculum_type,
          duration_minutes: 60,
          questions_count: 10,
          status: "active",
        })
        .select()
        .single();

      if (sessionError) throw sessionError;

      setSessionId(session.id);

      // Generate questions
      const { data: questionsData, error: questionsError } = await supabase.functions.invoke(
        "generate-practice-questions",
        {
          body: {
            sessionId: session.id,
            grade: profile.grade,
            subjects: subjects,
            questionsCount: 10,
            difficulty: "mixed",
          },
        }
      );

      if (questionsError) throw questionsError;

      setQuestions(questionsData.questions);
      setIsStarted(true);
      sessionStartTimeRef.current = Date.now();
      
      // Phase 2: Track practice session start via DNA
      try {
        await supabase.functions.invoke('learning-dna-engine', {
          body: {
            action: 'update',
            event: {
              event_type: 'session_start',
              event_source: 'practice_test',
              subject: selectedSubject,
              topic: 'Practice Test',
              event_data: {
                session_id: session.id,
                questions_count: 10,
                started_at: new Date().toISOString(),
                academic_level: `Grade ${profile.grade}`
              }
            }
          }
        });
        console.log('[PracticeTest] DNA session_start tracked');
      } catch (dnaErr) {
        console.error('[PracticeTest] DNA tracking failed (non-critical):', dnaErr);
      }
      
      toast.success("Test started! Good luck!");
    } catch (error: any) {
      console.error("Error starting test:", error);
      
      if (error.message?.includes('429')) {
        toast.error("Too many test generation requests. Please wait a moment and try again.");
      } else if (error.message?.includes('402')) {
        toast.error("AI service quota exceeded. Please contact support to add credits.");
      } else if (error.message?.includes('network') || error.message?.includes('fetch')) {
        toast.error("Network error. Please check your connection and try again.");
      } else if (error.message?.includes('quota')) {
        toast.error("Daily test limit reached. Please try again tomorrow or upgrade your plan.");
      } else {
        toast.error(error.message || "Failed to start test. Please try again or contact support.");
      }
    } finally {
      setLoading(false);
    }
  };

  const handleAnswerSelect = (questionId: string, answer: string) => {
    // Calculate response time for this question
    const responseTimeMs = Date.now() - questionStartTimeRef.current;
    const currentQ = questions.find(q => q.id === questionId);
    
    // Store response time (only first answer per question)
    if (!questionResponseTimes.find(rt => rt.questionId === questionId)) {
      setQuestionResponseTimes(prev => [...prev, {
        questionId,
        responseTimeMs,
        difficulty: currentQ?.difficulty || 'medium'
      }]);
    }
    
    setSelectedAnswers((prev) => ({
      ...prev,
      [questionId]: answer,
    }));
  };

  const handleSubmitTest = async () => {
    if (!sessionId) return;

    setLoading(true);
    try {
      // Calculate score
      let correctCount = 0;
      const updatedQuestions = questions.map((q) => {
        const isCorrect = selectedAnswers[q.id] === q.correct_answer;
        if (isCorrect) correctCount++;

        return {
          session_id: sessionId,
          question_id: q.id,
          question_text: q.question_text,
          student_answer: selectedAnswers[q.id] || "",
          is_correct: isCorrect,
          difficulty: q.difficulty,
          topic: q.topic,
          answered_at: new Date().toISOString(),
        };
      });

      // Save answers
      const { error: answersError } = await supabase
        .from("practice_questions")
        .insert(updatedQuestions);

      if (answersError) throw answersError;

      // Update session
      const { error: sessionError } = await supabase
        .from("practice_sessions")
        .update({
          score: correctCount,
          total_questions: questions.length,
          status: "completed",
          completed_at: new Date().toISOString(),
        })
        .eq("id", sessionId);

      if (sessionError) throw sessionError;

      setScore(correctCount);
      setShowResults(true);
      toast.success(`Test completed! Score: ${correctCount}/${questions.length}`);

      // Phase 2: Enhanced DNA tracking with response times
      const durationMinutes = Math.round((Date.now() - sessionStartTimeRef.current) / 60000);
      const topicsCovered = [...new Set(questions.map(q => q.topic))];
      
      // Calculate response time stats
      const avgResponseTimeMs = questionResponseTimes.length > 0
        ? questionResponseTimes.reduce((sum, rt) => sum + rt.responseTimeMs, 0) / questionResponseTimes.length
        : 0;
      
      const fastResponses = questionResponseTimes.filter(rt => rt.responseTimeMs < 30000).length;
      const slowResponses = questionResponseTimes.filter(rt => rt.responseTimeMs > 120000).length;
      
      try {
        // Track session end
        await supabase.functions.invoke('learning-dna-engine', {
          body: {
            action: 'update',
            event: {
              event_type: 'session_end',
              event_source: 'practice_test',
              subject: selectedSubject,
              topic: 'Practice Test',
              event_data: {
                session_id: sessionId,
                duration_minutes: durationMinutes,
                ended_at: new Date().toISOString()
              }
            }
          }
        });
        
        // Track practice_session event with detailed metrics including response times
        await supabase.functions.invoke('learning-dna-engine', {
          body: {
            action: 'update',
            event: {
              event_type: 'practice_session',
              event_source: 'practice_test',
              subject: selectedSubject,
              topic: 'Practice Test',
              event_data: {
                session_id: sessionId,
                duration_minutes: durationMinutes,
                questions_attempted: questions.length,
                questions_correct: correctCount,
                accuracy_rate: correctCount / questions.length,
                topics_covered: topicsCovered,
                interleaved: topicsCovered.length > 1,
                completed: true,
                academic_level: `Grade ${profile.grade}`,
                // Phase 2: Response time analytics
                avg_response_time_seconds: Math.round(avgResponseTimeMs / 1000),
                fast_responses: fastResponses,
                slow_responses: slowResponses,
                response_time_data: questionResponseTimes.map(rt => ({
                  question_id: rt.questionId,
                  response_time_seconds: Math.round(rt.responseTimeMs / 1000),
                  difficulty: rt.difficulty
                }))
              }
            }
          }
        });
        console.log('[PracticeTest] DNA practice_session tracked with response times');
      } catch (dnaErr) {
        console.error('[PracticeTest] DNA tracking failed (non-critical):', dnaErr);
      }

      // Callback to parent
      onComplete(sessionId, correctCount, questions.length);
    } catch (error: any) {
      console.error("Error submitting test:", error);
      
      if (error.message?.includes('network') || error.message?.includes('fetch')) {
        toast.error("Network error. Your answers may not have been saved. Please try submitting again.");
      } else if (error.message?.includes('authenticated')) {
        toast.error("Session expired. Please log in again to save your results.");
      } else if (error.message?.includes('duplicate')) {
        toast.error("Test already submitted. Refresh the page to see your results.");
      } else {
        toast.error(error.message || "Failed to submit test. Please try again or contact support.");
      }
    } finally {
      setLoading(false);
    }
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, "0")}`;
  };

  const currentQuestion = questions[currentQuestionIndex];
  const progress = ((currentQuestionIndex + 1) / questions.length) * 100;

  if (!isStarted) {
    return (
      <Card className="max-w-2xl mx-auto">
        <CardHeader>
          <CardTitle className="text-2xl">{t('dashboard.startPracticeTest')}</CardTitle>
          <CardDescription>
            {t('dashboard.practiceTestDesc')}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="subject-select">{t('dashboard.selectSubjectForTest')}</Label>
            <select
              id="subject-select"
              value={selectedSubject}
              onChange={(e) => setSelectedSubject(e.target.value)}
              className="w-full p-2 border rounded-md"
              disabled={loading}
            >
              <option value="Math">{t('dashboard.mathOnly')}</option>
              <option value="Physics">{t('dashboard.physicsOnly')}</option>
              <option value="Chemistry">{t('dashboard.chemistryOnly')}</option>
              <option value="Biology">{t('dashboard.biologyOnly')}</option>
              <option value="Mixed">{t('dashboard.mixed')}</option>
            </select>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-medium">{t('dashboard.duration')}:</span>
              <span>60 {t('common.loading')}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="font-medium">{t('dashboard.numberOfQuestions')}:</span>
              <span>10</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="font-medium">{t('dashboard.difficulty')}:</span>
              <span>{t('dashboard.mixed')}</span>
            </div>
          </div>

          <Button
            onClick={startTest}
            disabled={loading}
            className="w-full"
            size="lg"
          >
            {loading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                {t('dashboard.generatingQuestions')}
              </>
            ) : (
              t('dashboard.startTest')
            )}
          </Button>
        </CardContent>
      </Card>
    );
  }

  if (showResults) {
    const percentage = (score / questions.length) * 100;
    const passed = percentage >= 60;

    return (
      <Card className="max-w-2xl mx-auto">
        <CardHeader className="text-center">
          <div className="mx-auto mb-4">
            {passed ? (
              <Trophy className="h-16 w-16 text-yellow-500" />
            ) : (
              <AlertCircle className="h-16 w-16 text-orange-500" />
            )}
          </div>
          <CardTitle className="text-3xl">{t('dashboard.testComplete')}</CardTitle>
          <CardDescription>
            {passed ? t('dashboard.greatJob') : t('dashboard.keepPracticing')}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="text-center space-y-2">
            <div className="text-5xl font-bold text-primary">
              {score}/{questions.length}
            </div>
            <div className="text-xl text-muted-foreground">
              {percentage.toFixed(0)}% {t('dashboard.correct')}
            </div>
          </div>

          <div className="space-y-4">
            <h3 className="font-semibold text-lg">{t('dashboard.questionReview')}</h3>
            {questions.map((q, idx) => {
              const userAnswer = selectedAnswers[q.id];
              const isCorrect = userAnswer === q.correct_answer;

              return (
                <div
                  key={q.id}
                  className={`p-4 rounded-lg border ${
                    isCorrect ? "border-green-500 bg-green-50" : "border-red-500 bg-red-50"
                  }`}
                >
                  <div className="flex items-start justify-between mb-2">
                    <span className="font-medium">Q{idx + 1}:</span>
                    {isCorrect ? (
                      <CheckCircle2 className="h-5 w-5 text-green-600" />
                    ) : (
                      <AlertCircle className="h-5 w-5 text-red-600" />
                    )}
                  </div>
                  <p className="text-sm mb-2">{q.question_text}</p>
                  <div className="text-xs space-y-1">
                    <div>
                      <span className="font-medium">{t('dashboard.yourAnswer')}</span>{" "}
                      <span className={isCorrect ? "text-green-700" : "text-red-700"}>
                        {userAnswer || t('dashboard.notAnswered')}
                      </span>
                    </div>
                    {!isCorrect && (
                      <div>
                        <span className="font-medium">{t('dashboard.correctAnswer')}</span>{" "}
                        <span className="text-green-700">{q.correct_answer}</span>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          <Button
            onClick={() => {
              setIsStarted(false);
              setShowResults(false);
              setQuestions([]);
              setSelectedAnswers({});
              setCurrentQuestionIndex(0);
              setScore(0);
              setTimeLeft(3600);
            }}
            className="w-full"
          >
            {t('dashboard.takeAnotherTest')}
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header with timer and progress */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex items-center justify-between mb-4">
            <div className="space-y-1">
              <div className="text-sm text-muted-foreground">
                {t('dashboard.question')} {currentQuestionIndex + 1} of {questions.length}
              </div>
              <Progress value={progress} className="w-48" />
            </div>
            <div className="text-right">
              <div className="text-sm text-muted-foreground">{t('dashboard.timeRemaining')}</div>
              <div className={`text-2xl font-bold ${timeLeft < 300 ? "text-red-500" : ""}`}>
                {formatTime(timeLeft)}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Question Card */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>{t('dashboard.question')} {currentQuestionIndex + 1}</CardTitle>
            <div className="flex gap-2">
              <Badge variant="outline">{currentQuestion.topic}</Badge>
              <Badge variant="secondary">{currentQuestion.difficulty}</Badge>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          <p className="text-lg">{currentQuestion.question_text}</p>

          <RadioGroup
            value={selectedAnswers[currentQuestion.id] || ""}
            onValueChange={(value) => handleAnswerSelect(currentQuestion.id, value)}
          >
            {currentQuestion.options.map((option, idx) => (
              <div key={idx} className="flex items-center space-x-2 p-4 rounded-lg border hover:bg-accent">
                <RadioGroupItem value={option} id={`option-${idx}`} />
                <Label htmlFor={`option-${idx}`} className="flex-1 cursor-pointer">
                  {option}
                </Label>
              </div>
            ))}
          </RadioGroup>

          <div className="flex gap-4">
            <Button
              variant="outline"
              onClick={() => setCurrentQuestionIndex((prev) => Math.max(0, prev - 1))}
              disabled={currentQuestionIndex === 0}
            >
              {t('dashboard.previous')}
            </Button>
            {currentQuestionIndex < questions.length - 1 ? (
              <Button
                onClick={() => setCurrentQuestionIndex((prev) => prev + 1)}
                className="flex-1"
              >
                {t('dashboard.nextQuestion')}
              </Button>
            ) : (
              <Button
                onClick={handleSubmitTest}
                disabled={loading}
                className="flex-1"
                variant="default"
              >
                {loading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    {t('dashboard.processing')}
                  </>
                ) : (
                  t('dashboard.submitTest')
                )}
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Answer Navigation */}
      <Card>
        <CardHeader>
          <CardTitle className="text-sm">{t('dashboard.answerStatus')}</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-10 gap-2">
            {questions.map((q, idx) => (
              <Button
                key={q.id}
                size="sm"
                variant={selectedAnswers[q.id] ? "default" : "outline"}
                onClick={() => setCurrentQuestionIndex(idx)}
                className="h-10"
              >
                {idx + 1}
              </Button>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

import { useState, useEffect, useCallback, useRef } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Label } from '@/components/ui/label';
import { 
  Clock, 
  CheckCircle2, 
  XCircle, 
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Flag,
  Award,
  TrendingUp,
  BookOpen
} from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

interface Question {
  question_id: string;
  question_number: number;
  subject: string;
  topic: string;
  question_text: string;
  options: {
    A: string;
    B: string;
    C: string;
    D: string;
  };
  correct_answer: string;
  explanation: string;
  difficulty: string;
  marks: number;
  tags?: string[];
}

interface PrelimsTestInterfaceProps {
  testId: string;
  onComplete?: () => void;
}

export const PrelimsTestInterface = ({ testId, onComplete }: PrelimsTestInterfaceProps) => {
  const [test, setTest] = useState<any>(null);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [flaggedQuestions, setFlaggedQuestions] = useState<Set<string>>(new Set());
  const [timeRemaining, setTimeRemaining] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showResults, setShowResults] = useState(false);
  const [testResults, setTestResults] = useState<any>(null);
  const { toast } = useToast();
  
  // DNA tracking refs
  const sessionStartTimeRef = useRef<number>(Date.now());
  const dnaSessionStarted = useRef<boolean>(false);

  // DNA tracking helper
  const trackDNAEvent = async (eventType: string, eventData: Record<string, any>) => {
    try {
      await supabase.functions.invoke('learning-dna-engine', {
        body: {
          action: 'update',
          event: {
            event_type: eventType,
            event_source: 'prelims_test',
            subject: test?.subjects?.join(', ') || 'UPSC',
            topic: test?.test_type || 'Prelims',
            event_data: eventData
          }
        }
      });
      console.log(`[PrelimsTest] DNA ${eventType} tracked`);
    } catch (err) {
      console.error(`[PrelimsTest] DNA tracking failed (non-critical):`, err);
    }
  };

  useEffect(() => {
    loadTest();
  }, [testId]);

  // Track session start when test loads
  useEffect(() => {
    if (test && !dnaSessionStarted.current && !showResults) {
      dnaSessionStarted.current = true;
      sessionStartTimeRef.current = Date.now();
      trackDNAEvent('session_start', {
        test_id: testId,
        exam_type: test.exam_type,
        test_type: test.test_type,
        total_questions: test.total_questions,
        duration_minutes: test.duration_minutes,
        started_at: new Date().toISOString()
      });
    }
  }, [test, showResults]);

  // Cleanup: track session end on unmount
  useEffect(() => {
    return () => {
      if (dnaSessionStarted.current && !showResults) {
        const durationMinutes = Math.round((Date.now() - sessionStartTimeRef.current) / 60000);
        trackDNAEvent('session_end', {
          test_id: testId,
          duration_minutes: durationMinutes,
          ended_at: new Date().toISOString(),
          was_completed: false
        });
      }
    };
  }, [showResults]);

  // Timer effect
  useEffect(() => {
    if (!test || timeRemaining <= 0 || showResults) return;

    const timer = setInterval(() => {
      setTimeRemaining((prev) => {
        if (prev <= 1) {
          handleAutoSubmit();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [test, timeRemaining, showResults]);

  const loadTest = async () => {
    try {
      const { data, error } = await supabase
        .from('upsc_prelims_tests')
        .select('*')
        .eq('id', testId)
        .single();

      if (error) throw error;

      setTest(data);
      setQuestions((data.questions_data as unknown as Question[]) || []);
      setTimeRemaining(data.duration_minutes * 60);

      // Check if already completed
      if (data.status === 'completed') {
        setShowResults(true);
        loadResults(data);
      }
    } catch (error) {
      console.error('Error loading test:', error);
      toast({
        title: 'Error',
        description: 'Failed to load test',
        variant: 'destructive',
      });
    }
  };

  const loadResults = (testData: any) => {
    setTestResults({
      test: testData,
      summary: {
        total_questions: testData.total_questions,
        attempted: testData.correct_answers + testData.incorrect_answers,
        correct: testData.correct_answers,
        incorrect: testData.incorrect_answers,
        unanswered: testData.unanswered,
        score: testData.score,
        percentage: testData.percentage,
        accuracy: testData.accuracy_percentage,
        subject_wise_score: testData.subject_wise_score,
      }
    });
  };

  const handleAnswerSelect = (questionId: string, answer: string) => {
    setAnswers((prev) => ({
      ...prev,
      [questionId]: answer,
    }));
  };

  const toggleFlag = (questionId: string) => {
    setFlaggedQuestions((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(questionId)) {
        newSet.delete(questionId);
      } else {
        newSet.add(questionId);
      }
      return newSet;
    });
  };

  const handleAutoSubmit = useCallback(async () => {
    if (isSubmitting) return;
    
    toast({
      title: 'Time Up!',
      description: 'Auto-submitting your test...',
    });
    
    await submitTest();
  }, [isSubmitting]);

  const submitTest = async () => {
    setIsSubmitting(true);
    try {
      const timeTaken = (test.duration_minutes * 60) - timeRemaining;
      const durationMinutes = Math.round(timeTaken / 60);
      
      const { data, error } = await supabase.functions.invoke('submit-prelims-test', {
        body: {
          test_id: testId,
          answers,
          time_taken_seconds: timeTaken,
        },
      });

      if (error) throw error;

      setShowResults(true);
      setTestResults(data);
      
      // Track session end on completion
      await trackDNAEvent('session_end', {
        test_id: testId,
        duration_minutes: durationMinutes,
        ended_at: new Date().toISOString(),
        was_completed: true
      });

      // Track practice_session with detailed metrics
      const subjectsCovered = [...new Set(questions.map(q => q.subject))];
      await trackDNAEvent('practice_session', {
        test_id: testId,
        exam_type: test.exam_type,
        test_type: test.test_type,
        duration_minutes: durationMinutes,
        questions_attempted: data.summary.attempted,
        questions_correct: data.summary.correct,
        questions_incorrect: data.summary.incorrect,
        unanswered: data.summary.unanswered,
        accuracy_rate: data.summary.accuracy / 100,
        score: data.summary.score,
        percentage: data.summary.percentage,
        subjects_covered: subjectsCovered,
        interleaved: subjectsCovered.length > 1,
        completed: true
      });
      
      toast({
        title: 'Test Submitted',
        description: `Score: ${data.summary.score}/${data.summary.max_score} (${data.summary.percentage.toFixed(1)}%)`,
      });

      onComplete?.();
    } catch (error) {
      console.error('Error submitting test:', error);
      toast({
        title: 'Error',
        description: 'Failed to submit test',
        variant: 'destructive',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const formatTime = (seconds: number) => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  if (!test || questions.length === 0) {
    return (
      <div className="flex items-center justify-center p-12">
        <div className="text-center">
          <Clock className="h-12 w-12 animate-spin mx-auto mb-4 text-muted-foreground" />
          <p className="text-muted-foreground">Loading test...</p>
        </div>
      </div>
    );
  }

  if (showResults && testResults) {
    return (
      <div className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Award className="h-6 w-6 text-yellow-500" />
              Test Results
            </CardTitle>
            <CardDescription>
              {test.exam_type} - {test.test_type} Test
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Summary Cards */}
            <div className="grid gap-4 md:grid-cols-4">
              <Card>
                <CardHeader className="pb-3">
                  <CardDescription>Score</CardDescription>
                  <CardTitle className="text-2xl">
                    {testResults.summary.score.toFixed(2)}/{testResults.summary.max_score}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <Progress value={testResults.summary.percentage} className="h-2" />
                  <p className="text-sm text-muted-foreground mt-2">
                    {testResults.summary.percentage.toFixed(1)}%
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-3">
                  <CardDescription>Accuracy</CardDescription>
                  <CardTitle className="text-2xl flex items-center gap-2">
                    <TrendingUp className="h-5 w-5 text-green-500" />
                    {testResults.summary.accuracy.toFixed(1)}%
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-muted-foreground">
                    {testResults.summary.correct} / {testResults.summary.attempted} attempted
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-3">
                  <CardDescription>Correct Answers</CardDescription>
                  <CardTitle className="text-2xl flex items-center gap-2 text-green-500">
                    <CheckCircle2 className="h-5 w-5" />
                    {testResults.summary.correct}
                  </CardTitle>
                </CardHeader>
              </Card>

              <Card>
                <CardHeader className="pb-3">
                  <CardDescription>Incorrect</CardDescription>
                  <CardTitle className="text-2xl flex items-center gap-2 text-red-500">
                    <XCircle className="h-5 w-5" />
                    {testResults.summary.incorrect}
                  </CardTitle>
                </CardHeader>
              </Card>
            </div>

            {/* Subject-wise Analysis */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Subject-wise Performance</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {Object.entries(testResults.summary.subject_wise_score || {}).map(([subject, data]: [string, any]) => (
                    <div key={subject} className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="font-medium">{subject}</span>
                        <span className="text-sm text-muted-foreground">
                          {data.correct}/{data.total_questions} ({((data.correct / data.total_questions) * 100).toFixed(1)}%)
                        </span>
                      </div>
                      <Progress 
                        value={(data.correct / data.total_questions) * 100} 
                        className="h-2"
                      />
                      <div className="flex gap-4 text-xs text-muted-foreground">
                        <span>Score: {data.score.toFixed(2)}</span>
                        <span>Attempted: {data.attempted}</span>
                        <span className="text-green-500">✓ {data.correct}</span>
                        <span className="text-red-500">✗ {data.incorrect}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            <Button onClick={() => window.location.reload()} className="w-full">
              Take Another Test
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const currentQuestion = questions[currentQuestionIndex];
  const answeredCount = Object.keys(answers).length;
  const progress = (answeredCount / questions.length) * 100;

  return (
    <div className="space-y-6">
      {/* Test Header */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>{test.exam_type} Prelims Test</CardTitle>
              <CardDescription>{test.test_type} - {test.subjects.join(', ')}</CardDescription>
            </div>
            <div className={`flex items-center gap-2 text-lg font-bold ${timeRemaining < 300 ? 'text-red-500 animate-pulse' : ''}`}>
              <Clock className="h-5 w-5" />
              {formatTime(timeRemaining)}
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span>Progress: {answeredCount}/{questions.length}</span>
              <span>{progress.toFixed(0)}%</span>
            </div>
            <Progress value={progress} />
          </div>
        </CardContent>
      </Card>

      {/* Question Card */}
      <Card>
        <CardHeader>
          <div className="flex items-start justify-between">
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <Badge variant="secondary">Q{currentQuestion.question_number}</Badge>
                <Badge variant="outline">{currentQuestion.subject}</Badge>
                <Badge variant="outline">{currentQuestion.difficulty}</Badge>
                <Badge>{currentQuestion.marks} marks</Badge>
              </div>
              <CardTitle className="text-lg">{currentQuestion.question_text}</CardTitle>
            </div>
            <Button
              variant={flaggedQuestions.has(currentQuestion.question_id) ? 'default' : 'outline'}
              size="sm"
              onClick={() => toggleFlag(currentQuestion.question_id)}
            >
              <Flag className="h-4 w-4" />
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          <RadioGroup
            value={answers[currentQuestion.question_id] || ''}
            onValueChange={(value) => handleAnswerSelect(currentQuestion.question_id, value)}
          >
            {Object.entries(currentQuestion.options).map(([key, value]) => (
              <div key={key} className="flex items-center space-x-2 p-3 rounded-lg border hover:bg-accent">
                <RadioGroupItem value={key} id={`option-${key}`} />
                <Label htmlFor={`option-${key}`} className="flex-1 cursor-pointer">
                  <span className="font-medium">{key}. </span>{value}
                </Label>
              </div>
            ))}
          </RadioGroup>

          {/* Navigation */}
          <div className="flex items-center justify-between pt-4 border-t">
            <Button
              variant="outline"
              onClick={() => setCurrentQuestionIndex((prev) => Math.max(0, prev - 1))}
              disabled={currentQuestionIndex === 0}
            >
              <ChevronLeft className="h-4 w-4 mr-2" />
              Previous
            </Button>

            <div className="flex gap-2">
              <Button
                variant="outline"
                onClick={() => handleAnswerSelect(currentQuestion.question_id, '')}
                disabled={!answers[currentQuestion.question_id]}
              >
                Clear
              </Button>
              
              {currentQuestionIndex === questions.length - 1 ? (
                <Button onClick={submitTest} disabled={isSubmitting}>
                  {isSubmitting ? 'Submitting...' : 'Submit Test'}
                </Button>
              ) : (
                <Button
                  onClick={() => setCurrentQuestionIndex((prev) => Math.min(questions.length - 1, prev + 1))}
                >
                  Next
                  <ChevronRight className="h-4 w-4 ml-2" />
                </Button>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Question Palette */}
      <Card>
        <CardHeader>
          <CardTitle className="text-sm">Question Palette</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-10 gap-2">
            {questions.map((q, idx) => {
              const isAnswered = !!answers[q.question_id];
              const isFlagged = flaggedQuestions.has(q.question_id);
              const isCurrent = idx === currentQuestionIndex;

              return (
                <button
                  key={q.question_id}
                  onClick={() => setCurrentQuestionIndex(idx)}
                  className={`
                    p-2 rounded-lg text-sm font-medium transition-colors
                    ${isCurrent ? 'ring-2 ring-primary' : ''}
                    ${isAnswered ? 'bg-green-500 text-white' : 'bg-muted'}
                    ${isFlagged ? 'border-2 border-orange-500' : ''}
                  `}
                >
                  {q.question_number}
                </button>
              );
            })}
          </div>
          <div className="flex gap-4 mt-4 text-xs">
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 bg-green-500 rounded" />
              <span>Answered</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 bg-muted rounded" />
              <span>Not Answered</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 border-2 border-orange-500 rounded" />
              <span>Flagged</span>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
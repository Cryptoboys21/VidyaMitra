import { useState, useEffect, useRef } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  Clock, FileText, Send, CheckCircle2, AlertCircle, 
  BookOpen, TrendingUp, Target, Lightbulb, Award,
  Loader2, RefreshCw
} from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";

interface Question {
  id: string;
  question_text: string;
  word_limit: number;
  marks: number;
  subject: string;
  topic: string;
  suggested_approach?: any;
}

interface Evaluation {
  overall_score: number;
  breakdown: {
    structure_score: number;
    content_score: number;
    analysis_score: number;
    presentation_score: number;
  };
  strengths: string[];
  improvements: string[];
  missing_points: string[];
  current_affairs_missed: string[];
  model_answer_structure: string;
  word_limit_feedback: string;
}

interface AnswerWritingInterfaceProps {
  subject: string;
  topic?: string;
  questionId?: string;
}

export default function AnswerWritingInterface({ 
  subject, 
  topic,
  questionId 
}: AnswerWritingInterfaceProps) {
  const [selectedQuestion, setSelectedQuestion] = useState<Question | null>(null);
  const [answer, setAnswer] = useState("");
  const [wordCount, setWordCount] = useState(0);
  const [timeElapsed, setTimeElapsed] = useState(0);
  const [isTimerRunning, setIsTimerRunning] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [evaluation, setEvaluation] = useState<Evaluation | null>(null);
  const [isLoadingQuestions, setIsLoadingQuestions] = useState(false);
  const [availableQuestions, setAvailableQuestions] = useState<Question[]>([]);
  
  const timerRef = useRef<NodeJS.Timeout>();
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Word counter
  useEffect(() => {
    const words = answer.trim().split(/\s+/).filter(w => w.length > 0);
    setWordCount(words.length);
  }, [answer]);

  // Timer
  useEffect(() => {
    if (isTimerRunning) {
      timerRef.current = setInterval(() => {
        setTimeElapsed(prev => prev + 1);
      }, 1000);
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isTimerRunning]);

  // Load questions
  useEffect(() => {
    loadQuestions();
  }, [subject, topic]);

  const loadQuestions = async () => {
    setIsLoadingQuestions(true);
    try {
      let query = supabase
        .from('upsc_question_bank')
        .select('id, question_text, question_type, subject, topic, word_limit, marks, difficulty_level, exam_type, is_pyq, year, paper_name, tags, explanation, pyq_paper, pyq_question_number, source_document, verification_status, created_at')
        .eq('subject', subject)
        .in('question_type', ['mains_short', 'mains_long']);

      if (topic) {
        query = query.eq('topic', topic);
      }

      if (questionId) {
        query = query.eq('id', questionId);
      }

      const { data, error } = await query.limit(10);

      if (error) throw error;
      
      setAvailableQuestions(data || []);
      if (data && data.length > 0 && !selectedQuestion) {
        setSelectedQuestion(data[0]);
      }
    } catch (error) {
      console.error('Error loading questions:', error);
      toast.error('Failed to load questions');
    } finally {
      setIsLoadingQuestions(false);
    }
  };

  const generateNewQuestions = async () => {
    setIsLoadingQuestions(true);
    try {
      const { data, error } = await supabase.functions.invoke('generate-upsc-questions', {
        body: {
          subject,
          topic: topic || 'General',
          difficulty: 'medium',
          questionType: 'mains_short',
          count: 5,
          includeCurrentAffairs: true
        }
      });

      if (error) throw error;

      toast.success(`Generated ${data.count} new questions`);
      await loadQuestions();
    } catch (error: any) {
      console.error('Error generating questions:', error);
      toast.error(error.message || 'Failed to generate questions');
    } finally {
      setIsLoadingQuestions(false);
    }
  };

  const handleStartTimer = () => {
    setIsTimerRunning(true);
    textareaRef.current?.focus();
  };

  const handlePauseTimer = () => {
    setIsTimerRunning(false);
  };

  const handleSubmitAnswer = async () => {
    if (!selectedQuestion) {
      toast.error('Please select a question');
      return;
    }

    if (wordCount < 50) {
      toast.error('Answer is too short. Write at least 50 words.');
      return;
    }

    setIsSubmitting(true);
    setIsTimerRunning(false);

    try {
      const { data, error } = await supabase.functions.invoke('evaluate-upsc-answer', {
        body: {
          questionText: selectedQuestion.question_text,
          studentAnswer: answer,
          wordLimit: selectedQuestion.word_limit,
          subject: selectedQuestion.subject,
          questionId: selectedQuestion.id
        }
      });

      if (error) throw error;

      if (data.success) {
        setEvaluation(data.evaluation);
        toast.success(`Evaluated! Score: ${data.evaluation.overall_score}/100`);
      } else {
        throw new Error(data.error || 'Evaluation failed');
      }
    } catch (error: any) {
      console.error('Error submitting answer:', error);
      toast.error(error.message || 'Failed to evaluate answer');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleNewAttempt = () => {
    setAnswer("");
    setWordCount(0);
    setTimeElapsed(0);
    setEvaluation(null);
    setIsTimerRunning(false);
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const getWordLimitColor = () => {
    if (!selectedQuestion) return "text-muted-foreground";
    const limit = selectedQuestion.word_limit;
    const percentage = (wordCount / limit) * 100;
    
    if (percentage > 110) return "text-destructive";
    if (percentage > 90 && percentage <= 110) return "text-green-600";
    if (percentage > 70) return "text-yellow-600";
    return "text-muted-foreground";
  };

  const getScoreColor = (score: number) => {
    if (score >= 75) return "text-green-600";
    if (score >= 60) return "text-yellow-600";
    return "text-destructive";
  };

  return (
    <div className="space-y-6">
      {/* Question Selection */}
      <Card variant="glass" className="border-2">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <FileText className="w-5 h-5 text-primary" />
                Answer Writing Practice
              </CardTitle>
              <CardDescription>
                {subject} {topic && `- ${topic}`}
              </CardDescription>
            </div>
            <Button
              onClick={generateNewQuestions}
              disabled={isLoadingQuestions}
              variant="outline"
              size="sm"
            >
              {isLoadingQuestions ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <RefreshCw className="w-4 h-4" />
              )}
              <span className="ml-2">Generate Questions</span>
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {availableQuestions.length > 0 ? (
            <div className="space-y-4">
              <div className="grid gap-2">
                {availableQuestions.map((q) => (
                  <Card
                    key={q.id}
                    className={`cursor-pointer transition-all hover-lift ${
                      selectedQuestion?.id === q.id 
                        ? 'border-2 border-primary bg-primary/5' 
                        : 'hover:border-primary/50'
                    }`}
                    onClick={() => {
                      setSelectedQuestion(q);
                      handleNewAttempt();
                    }}
                  >
                    <CardContent className="p-4">
                      <div className="flex items-start justify-between gap-4">
                        <p className="text-sm flex-1">{q.question_text}</p>
                        <div className="flex gap-2">
                          <Badge variant="secondary">{q.word_limit}W</Badge>
                          <Badge variant="outline">{q.marks}M</Badge>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          ) : (
            <Alert>
              <AlertCircle className="w-4 h-4" />
              <AlertDescription>
                No questions available. Click "Generate Questions" to create practice questions.
              </AlertDescription>
            </Alert>
          )}
        </CardContent>
      </Card>

      {/* Writing Area */}
      {selectedQuestion && !evaluation && (
        <Card variant="elevated">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="text-lg">
                {selectedQuestion.question_text}
              </CardTitle>
              <div className="flex gap-2">
                <Badge variant="secondary">
                  <Clock className="w-3 h-3 mr-1" />
                  {formatTime(timeElapsed)}
                </Badge>
                <Badge variant={wordCount > selectedQuestion.word_limit * 1.1 ? "destructive" : "default"}>
                  <FileText className="w-3 h-3 mr-1" />
                  <span className={getWordLimitColor()}>
                    {wordCount}/{selectedQuestion.word_limit}
                  </span>
                </Badge>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Textarea
                ref={textareaRef}
                value={answer}
                onChange={(e) => setAnswer(e.target.value)}
                onFocus={handleStartTimer}
                placeholder="Start writing your answer here..."
                className="min-h-[400px] font-mono text-sm leading-relaxed"
              />
              <Progress 
                value={(wordCount / selectedQuestion.word_limit) * 100} 
                className="h-1"
              />
            </div>

            {selectedQuestion.suggested_approach && (
              <Alert>
                <Lightbulb className="w-4 h-4" />
                <AlertDescription>
                  <p className="font-semibold mb-2">Suggested Approach:</p>
                  <ul className="text-sm space-y-1 ml-4 list-disc">
                    <li><strong>Introduction:</strong> {selectedQuestion.suggested_approach.introduction}</li>
                    <li><strong>Body:</strong> Cover {selectedQuestion.suggested_approach.body_dimensions?.join(', ')}</li>
                    <li><strong>Conclusion:</strong> {selectedQuestion.suggested_approach.conclusion_focus}</li>
                  </ul>
                </AlertDescription>
              </Alert>
            )}

            <div className="flex gap-2">
              {!isTimerRunning ? (
                <Button onClick={handleStartTimer} variant="outline">
                  <Clock className="w-4 h-4 mr-2" />
                  {timeElapsed > 0 ? 'Resume Timer' : 'Start Timer'}
                </Button>
              ) : (
                <Button onClick={handlePauseTimer} variant="outline">
                  Pause Timer
                </Button>
              )}
              
              <Button
                onClick={handleSubmitAnswer}
                disabled={isSubmitting || wordCount < 50}
                variant="gradient"
                className="ml-auto"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Evaluating...
                  </>
                ) : (
                  <>
                    <Send className="w-4 h-4 mr-2" />
                    Submit for Evaluation
                  </>
                )}
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Evaluation Results */}
      {evaluation && (
        <div className="space-y-4">
          {/* Score Overview */}
          <Card variant="featured" className="border-2">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Award className="w-5 h-5" />
                Evaluation Results
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
                <Card variant="glass">
                  <CardContent className="p-4 text-center">
                    <p className="text-sm text-muted-foreground mb-1">Overall</p>
                    <p className={`text-3xl font-bold ${getScoreColor(evaluation.overall_score)}`}>
                      {evaluation.overall_score}
                    </p>
                    <p className="text-xs text-muted-foreground">/100</p>
                  </CardContent>
                </Card>

                <Card variant="glass">
                  <CardContent className="p-4 text-center">
                    <p className="text-sm text-muted-foreground mb-1">Structure</p>
                    <p className="text-2xl font-semibold">{evaluation.breakdown.structure_score}</p>
                  </CardContent>
                </Card>

                <Card variant="glass">
                  <CardContent className="p-4 text-center">
                    <p className="text-sm text-muted-foreground mb-1">Content</p>
                    <p className="text-2xl font-semibold">{evaluation.breakdown.content_score}</p>
                  </CardContent>
                </Card>

                <Card variant="glass">
                  <CardContent className="p-4 text-center">
                    <p className="text-sm text-muted-foreground mb-1">Analysis</p>
                    <p className="text-2xl font-semibold">{evaluation.breakdown.analysis_score}</p>
                  </CardContent>
                </Card>

                <Card variant="glass">
                  <CardContent className="p-4 text-center">
                    <p className="text-sm text-muted-foreground mb-1">Presentation</p>
                    <p className="text-2xl font-semibold">{evaluation.breakdown.presentation_score}</p>
                  </CardContent>
                </Card>
              </div>
            </CardContent>
          </Card>

          {/* Detailed Feedback */}
          <Tabs defaultValue="strengths" className="w-full">
            <TabsList className="grid w-full grid-cols-5">
              <TabsTrigger value="strengths">
                <CheckCircle2 className="w-4 h-4 mr-2" />
                Strengths
              </TabsTrigger>
              <TabsTrigger value="improvements">
                <TrendingUp className="w-4 h-4 mr-2" />
                Improvements
              </TabsTrigger>
              <TabsTrigger value="missing">
                <Target className="w-4 h-4 mr-2" />
                Missing Points
              </TabsTrigger>
              <TabsTrigger value="current-affairs">
                <BookOpen className="w-4 h-4 mr-2" />
                Current Affairs
              </TabsTrigger>
              <TabsTrigger value="model">
                <Award className="w-4 h-4 mr-2" />
                Model Answer
              </TabsTrigger>
            </TabsList>

            <TabsContent value="strengths">
              <Card>
                <CardContent className="p-6">
                  <ul className="space-y-3">
                    {evaluation.strengths.map((strength, idx) => (
                      <li key={idx} className="flex gap-3">
                        <CheckCircle2 className="w-5 h-5 text-green-600 flex-shrink-0 mt-0.5" />
                        <span>{strength}</span>
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="improvements">
              <Card>
                <CardContent className="p-6">
                  <ul className="space-y-3">
                    {evaluation.improvements.map((improvement, idx) => (
                      <li key={idx} className="flex gap-3">
                        <TrendingUp className="w-5 h-5 text-yellow-600 flex-shrink-0 mt-0.5" />
                        <span>{improvement}</span>
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="missing">
              <Card>
                <CardContent className="p-6">
                  <ul className="space-y-3">
                    {evaluation.missing_points.map((point, idx) => (
                      <li key={idx} className="flex gap-3">
                        <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
                        <span>{point}</span>
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="current-affairs">
              <Card>
                <CardContent className="p-6">
                  {evaluation.current_affairs_missed.length > 0 ? (
                    <ul className="space-y-3">
                      {evaluation.current_affairs_missed.map((item, idx) => (
                        <li key={idx} className="flex gap-3">
                          <BookOpen className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-muted-foreground">Great! You've integrated relevant current affairs.</p>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="model">
              <Card>
                <CardContent className="p-6">
                  <div className="prose prose-sm max-w-none">
                    <p className="whitespace-pre-wrap">{evaluation.model_answer_structure}</p>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>

          {/* Word Limit Feedback */}
          {evaluation.word_limit_feedback && (
            <Alert>
              <FileText className="w-4 h-4" />
              <AlertDescription>{evaluation.word_limit_feedback}</AlertDescription>
            </Alert>
          )}

          {/* Action Buttons */}
          <div className="flex gap-2">
            <Button onClick={handleNewAttempt} variant="outline">
              Write Another Answer
            </Button>
            <Button onClick={() => setSelectedQuestion(availableQuestions[Math.floor(Math.random() * availableQuestions.length)])} variant="gradient">
              Try Different Question
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
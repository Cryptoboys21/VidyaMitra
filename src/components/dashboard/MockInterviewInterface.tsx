import { useState, useEffect, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Loader2, Users, Send, Clock, MessageSquare, Award, CheckCircle2, AlertCircle, TrendingUp } from "lucide-react";
import { toast } from "sonner";
import { ScrollArea } from "@/components/ui/scroll-area";

interface Message {
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
}

interface Evaluation {
  scores: {
    content_knowledge: number;
    communication: number;
    analytical_ability: number;
    personality: number;
    overall_suitability: number;
  };
  total_score: number;
  percentage: number;
  grade: string;
  strengths: Array<{ aspect: string; example: string; comment: string }>;
  improvements: Array<{ aspect: string; issue: string; suggestion: string }>;
  answer_analysis: {
    best_answers: Array<{ question: string; answer: string; why_good: string }>;
    weakest_answers: Array<{ question: string; answer: string; improvement: string }>;
  };
  detailed_feedback: {
    content_knowledge: string;
    communication: string;
    analytical_ability: string;
    personality: string;
    overall_suitability: string;
  };
  recommendations: string[];
  interview_board_comment: string;
}

export default function MockInterviewInterface() {
  const [interviewId, setInterviewId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [currentAnswer, setCurrentAnswer] = useState("");
  const [isStarting, setIsStarting] = useState(false);
  const [isResponding, setIsResponding] = useState(false);
  const [isEvaluating, setIsEvaluating] = useState(false);
  const [evaluation, setEvaluation] = useState<Evaluation | null>(null);
  const [timeElapsed, setTimeElapsed] = useState(0);
  const [isActive, setIsActive] = useState(false);
  const [interviews, setInterviews] = useState<any[]>([]);
  const [hasDafProfile, setHasDafProfile] = useState(false);
  
  const scrollRef = useRef<HTMLDivElement>(null);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    if (isActive) {
      timerRef.current = setInterval(() => {
        setTimeElapsed(prev => prev + 1);
      }, 1000);
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isActive]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  useEffect(() => {
    checkDafProfile();
    loadInterviewHistory();
  }, []);

  const checkDafProfile = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data } = await supabase
        .from('upsc_daf_profile')
        .select('id')
        .eq('student_id', user.id)
        .single();

      setHasDafProfile(!!data);
    } catch (error) {
      console.error('Error checking DAF profile:', error);
    }
  };

  const loadInterviewHistory = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data, error } = await supabase
        .from('upsc_mock_interviews')
        .select('*')
        .eq('student_id', user.id)
        .order('created_at', { ascending: false })
        .limit(10);

      if (error) throw error;
      setInterviews(data || []);
    } catch (error: any) {
      console.error('Error loading interview history:', error);
    }
  };

  const startInterview = async () => {
    setIsStarting(true);
    try {
      const { data, error } = await supabase.functions.invoke('start-mock-interview', {
        body: { interview_type: 'personality_test' }
      });

      if (error) throw error;

      setInterviewId(data.interview_id);
      setMessages([{
        role: 'assistant',
        content: data.first_question,
        timestamp: new Date().toISOString()
      }]);
      setIsActive(true);
      toast.success("Interview started! Best of luck!");
    } catch (error: any) {
      console.error('Error starting interview:', error);
      toast.error(error.message || "Failed to start interview");
    } finally {
      setIsStarting(false);
    }
  };

  const submitAnswer = async () => {
    if (!currentAnswer.trim() || !interviewId) return;

    const userMessage: Message = {
      role: 'user',
      content: currentAnswer,
      timestamp: new Date().toISOString()
    };

    setMessages(prev => [...prev, userMessage]);
    setCurrentAnswer("");
    setIsResponding(true);

    try {
      const { data, error } = await supabase.functions.invoke('mock-interview-chat', {
        body: {
          interview_id: interviewId,
          answer: currentAnswer
        }
      });

      if (error) throw error;

      const assistantMessage: Message = {
        role: 'assistant',
        content: data.next_question,
        timestamp: new Date().toISOString()
      };

      setMessages(prev => [...prev, assistantMessage]);

      if (data.is_concluded) {
        setIsActive(false);
        toast.success("Interview concluded! Evaluating your performance...");
        setTimeout(() => evaluateInterview(), 2000);
      }
    } catch (error: any) {
      console.error('Error submitting answer:', error);
      toast.error(error.message || "Failed to submit answer");
    } finally {
      setIsResponding(false);
    }
  };

  const evaluateInterview = async () => {
    if (!interviewId) return;

    setIsEvaluating(true);
    try {
      const { data, error } = await supabase.functions.invoke('evaluate-mock-interview', {
        body: { interview_id: interviewId }
      });

      if (error) throw error;

      setEvaluation(data);
      await loadInterviewHistory();
      toast.success(`Interview evaluated! Score: ${data.percentage}%`);
    } catch (error: any) {
      console.error('Error evaluating interview:', error);
      toast.error(error.message || "Failed to evaluate interview");
    } finally {
      setIsEvaluating(false);
    }
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Users className="h-6 w-6 text-primary" />
            UPSC Mock Interview Practice
          </CardTitle>
          <CardDescription>
            AI-powered personality test interview with personalized evaluation
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue="interview" className="space-y-4">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="interview">Mock Interview</TabsTrigger>
              <TabsTrigger value="history">History</TabsTrigger>
            </TabsList>

            <TabsContent value="interview" className="space-y-4">
              {!interviewId && !evaluation && (
                <div className="space-y-4">
                  {!hasDafProfile && (
                    <Card className="bg-yellow-50 dark:bg-yellow-950/20 border-yellow-200">
                      <CardContent className="pt-6">
                        <p className="text-sm text-yellow-800 dark:text-yellow-200">
                          <strong>Tip:</strong> Create your DAF (Detailed Application Form) profile for more personalized interview questions based on your background, hobbies, and optional subject.
                        </p>
                      </CardContent>
                    </Card>
                  )}

                  <Card className="bg-gradient-to-br from-primary/10 to-primary/5">
                    <CardHeader>
                      <CardTitle className="text-lg">About the Mock Interview</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      <p className="text-sm">
                        This is an AI-powered simulation of the UPSC Personality Test (Interview). The interview will:
                      </p>
                      <ul className="text-sm space-y-2 ml-4">
                        <li className="flex gap-2">
                          <CheckCircle2 className="h-4 w-4 text-green-600 mt-0.5 flex-shrink-0" />
                          <span>Ask 15-20 questions covering various dimensions</span>
                        </li>
                        <li className="flex gap-2">
                          <CheckCircle2 className="h-4 w-4 text-green-600 mt-0.5 flex-shrink-0" />
                          <span>Test your knowledge, personality, and analytical skills</span>
                        </li>
                        <li className="flex gap-2">
                          <CheckCircle2 className="h-4 w-4 text-green-600 mt-0.5 flex-shrink-0" />
                          <span>Provide comprehensive evaluation with detailed feedback</span>
                        </li>
                        <li className="flex gap-2">
                          <CheckCircle2 className="h-4 w-4 text-green-600 mt-0.5 flex-shrink-0" />
                          <span>Adapt questions based on your responses</span>
                        </li>
                      </ul>
                    </CardContent>
                  </Card>

                  <Button
                    onClick={startInterview}
                    disabled={isStarting}
                    className="w-full"
                    size="lg"
                  >
                    {isStarting ? (
                      <>
                        <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                        Starting Interview...
                      </>
                    ) : (
                      <>
                        <Users className="mr-2 h-5 w-5" />
                        Start Mock Interview
                      </>
                    )}
                  </Button>
                </div>
              )}

              {interviewId && !evaluation && (
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <Card>
                      <CardContent className="pt-6">
                        <div className="flex items-center gap-2">
                          <Clock className="h-5 w-5 text-muted-foreground" />
                          <div>
                            <p className="text-2xl font-bold">{formatTime(timeElapsed)}</p>
                            <p className="text-xs text-muted-foreground">Time Elapsed</p>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                    <Card>
                      <CardContent className="pt-6">
                        <div className="flex items-center gap-2">
                          <MessageSquare className="h-5 w-5 text-muted-foreground" />
                          <div>
                            <p className="text-2xl font-bold">{Math.floor(messages.length / 2)}</p>
                            <p className="text-xs text-muted-foreground">Questions Answered</p>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  </div>

                  <Card>
                    <CardHeader>
                      <CardTitle className="text-base flex items-center gap-2">
                        <Users className="h-5 w-5" />
                        Interview in Progress
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <ScrollArea className="h-[400px] pr-4" ref={scrollRef}>
                        <div className="space-y-4">
                          {messages.map((message, idx) => (
                            <div
                              key={idx}
                              className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
                            >
                              <div
                                className={`max-w-[80%] rounded-lg p-4 ${
                                  message.role === 'user'
                                    ? 'bg-primary text-primary-foreground'
                                    : 'bg-muted'
                                }`}
                              >
                                <p className="text-xs font-semibold mb-1">
                                  {message.role === 'user' ? 'You' : 'Board Member'}
                                </p>
                                <p className="text-sm whitespace-pre-wrap">{message.content}</p>
                              </div>
                            </div>
                          ))}
                          {isResponding && (
                            <div className="flex justify-start">
                              <div className="bg-muted rounded-lg p-4">
                                <Loader2 className="h-4 w-4 animate-spin" />
                              </div>
                            </div>
                          )}
                        </div>
                      </ScrollArea>

                      <div className="flex gap-2">
                        <Textarea
                          placeholder="Type your answer..."
                          value={currentAnswer}
                          onChange={(e) => setCurrentAnswer(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' && !e.shiftKey) {
                              e.preventDefault();
                              submitAnswer();
                            }
                          }}
                          disabled={isResponding || !isActive}
                          className="min-h-[80px]"
                        />
                        <Button
                          onClick={submitAnswer}
                          disabled={isResponding || !currentAnswer.trim() || !isActive}
                          size="lg"
                        >
                          <Send className="h-4 w-4" />
                        </Button>
                      </div>

                      {isActive && (
                        <p className="text-xs text-muted-foreground text-center">
                          Press Enter to send • Shift+Enter for new line
                        </p>
                      )}

                      {isEvaluating && (
                        <Card className="bg-primary/5">
                          <CardContent className="pt-6">
                            <div className="flex items-center gap-3">
                              <Loader2 className="h-5 w-5 animate-spin text-primary" />
                              <div>
                                <p className="font-medium">Evaluating your interview...</p>
                                <p className="text-xs text-muted-foreground">
                                  Analyzing your responses and generating detailed feedback
                                </p>
                              </div>
                            </div>
                          </CardContent>
                        </Card>
                      )}
                    </CardContent>
                  </Card>
                </div>
              )}

              {evaluation && (
                <div className="space-y-4">
                  <Card className="bg-gradient-to-br from-primary/10 to-primary/5">
                    <CardHeader>
                      <CardTitle className="flex items-center justify-between">
                        <span className="flex items-center gap-2">
                          <Award className="h-6 w-6" />
                          Interview Evaluation
                        </span>
                        <Badge variant={evaluation.percentage >= 70 ? "default" : "secondary"} className="text-lg px-4 py-1">
                          {evaluation.grade} - {evaluation.percentage}%
                        </Badge>
                      </CardTitle>
                      <CardDescription className="text-base mt-2">
                        {evaluation.interview_board_comment}
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-6">
                      {/* Score Breakdown */}
                      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
                        {Object.entries(evaluation.scores).map(([key, value]) => (
                          <Card key={key}>
                            <CardContent className="pt-6 text-center">
                              <p className="text-2xl font-bold text-primary">{value}</p>
                              <p className="text-xs text-muted-foreground capitalize mt-1">
                                {key.replace(/_/g, ' ')}
                              </p>
                            </CardContent>
                          </Card>
                        ))}
                      </div>

                      {/* Strengths */}
                      <div>
                        <h3 className="font-semibold flex items-center gap-2 mb-3">
                          <CheckCircle2 className="h-5 w-5 text-green-600" />
                          Key Strengths
                        </h3>
                        <div className="space-y-3">
                          {evaluation.strengths.map((strength, idx) => (
                            <Card key={idx}>
                              <CardContent className="pt-4">
                                <p className="font-medium text-sm">{strength.aspect}</p>
                                <p className="text-xs text-muted-foreground mt-1">{strength.comment}</p>
                                {strength.example && (
                                  <p className="text-xs italic mt-2 text-green-700 dark:text-green-400">
                                    Example: {strength.example}
                                  </p>
                                )}
                              </CardContent>
                            </Card>
                          ))}
                        </div>
                      </div>

                      {/* Areas for Improvement */}
                      <div>
                        <h3 className="font-semibold flex items-center gap-2 mb-3">
                          <TrendingUp className="h-5 w-5 text-orange-600" />
                          Areas for Improvement
                        </h3>
                        <div className="space-y-3">
                          {evaluation.improvements.map((improvement, idx) => (
                            <Card key={idx}>
                              <CardContent className="pt-4">
                                <p className="font-medium text-sm">{improvement.aspect}</p>
                                <p className="text-xs text-muted-foreground mt-1">{improvement.issue}</p>
                                <p className="text-xs font-medium mt-2 text-primary">
                                  → {improvement.suggestion}
                                </p>
                              </CardContent>
                            </Card>
                          ))}
                        </div>
                      </div>

                      {/* Answer Analysis */}
                      <div className="grid md:grid-cols-2 gap-4">
                        <div>
                          <h3 className="font-semibold mb-3">Best Answers</h3>
                          <div className="space-y-2">
                            {evaluation.answer_analysis.best_answers.map((answer, idx) => (
                              <Card key={idx} className="bg-green-50 dark:bg-green-950/20">
                                <CardContent className="pt-4">
                                  <p className="text-xs font-medium mb-1">Q: {answer.question}</p>
                                  <p className="text-xs text-muted-foreground italic mb-2">"{answer.answer.substring(0, 100)}..."</p>
                                  <p className="text-xs text-green-700 dark:text-green-400">{answer.why_good}</p>
                                </CardContent>
                              </Card>
                            ))}
                          </div>
                        </div>
                        <div>
                          <h3 className="font-semibold mb-3">Needs Improvement</h3>
                          <div className="space-y-2">
                            {evaluation.answer_analysis.weakest_answers.map((answer, idx) => (
                              <Card key={idx} className="bg-orange-50 dark:bg-orange-950/20">
                                <CardContent className="pt-4">
                                  <p className="text-xs font-medium mb-1">Q: {answer.question}</p>
                                  <p className="text-xs text-muted-foreground italic mb-2">"{answer.answer.substring(0, 100)}..."</p>
                                  <p className="text-xs text-orange-700 dark:text-orange-400">{answer.improvement}</p>
                                </CardContent>
                              </Card>
                            ))}
                          </div>
                        </div>
                      </div>

                      {/* Recommendations */}
                      <div>
                        <h3 className="font-semibold mb-3">Recommendations</h3>
                        <ul className="space-y-2">
                          {evaluation.recommendations.map((rec, idx) => (
                            <li key={idx} className="flex gap-2 text-sm">
                              <span className="text-primary">→</span>
                              <span>{rec}</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      <Button
                        onClick={() => {
                          setInterviewId(null);
                          setMessages([]);
                          setEvaluation(null);
                          setTimeElapsed(0);
                        }}
                        className="w-full"
                      >
                        Take Another Interview
                      </Button>
                    </CardContent>
                  </Card>
                </div>
              )}
            </TabsContent>

            <TabsContent value="history">
              <div className="space-y-4">
                {interviews.length === 0 ? (
                  <p className="text-center text-muted-foreground py-8">
                    No interviews taken yet. Start your first mock interview!
                  </p>
                ) : (
                  interviews.map((interview) => (
                    <Card key={interview.id}>
                      <CardHeader>
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <CardTitle className="text-base capitalize">
                              {interview.interview_type.replace(/_/g, ' ')}
                            </CardTitle>
                            <CardDescription className="mt-1">
                              {new Date(interview.created_at).toLocaleDateString()} • {interview.questions_asked} questions
                              {interview.duration_minutes && ` • ${interview.duration_minutes} min`}
                            </CardDescription>
                          </div>
                          {interview.overall_score && (
                            <Badge variant={interview.overall_score >= 70 ? "default" : "secondary"}>
                              {interview.overall_score}%
                            </Badge>
                          )}
                        </div>
                      </CardHeader>
                    </Card>
                  ))
                )}
              </div>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
}
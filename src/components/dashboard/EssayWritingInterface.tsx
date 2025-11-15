import { useState, useEffect, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Loader2, Clock, FileText, Send, Sparkles, TrendingUp, CheckCircle2, AlertCircle } from "lucide-react";
import { toast } from "sonner";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

interface EssayTopic {
  topic: string;
  theme: string;
  sub_themes: string[];
  keywords: string[];
  suggested_approach: string;
  difficulty: string;
  word_count_target: number;
}

interface Evaluation {
  scores: {
    content: number;
    structure: number;
    analysis: number;
    language: number;
    presentation: number;
  };
  total_score: number;
  grade: string;
  percentage: number;
  strengths: string[];
  improvements: string[];
  detailed_feedback: {
    content: string;
    structure: string;
    analysis: string;
    language: string;
    presentation: string;
  };
  suggestions: string[];
}

const ESSAY_THEMES = [
  "Philosophy & Ethics",
  "Social Issues",
  "Economic Development",
  "Governance & Polity",
  "Environment & Sustainability",
  "Science & Technology",
  "International Relations",
  "Culture & Society"
];

export default function EssayWritingInterface() {
  const [selectedTheme, setSelectedTheme] = useState<string>("");
  const [difficulty, setDifficulty] = useState<string>("medium");
  const [currentTopic, setCurrentTopic] = useState<EssayTopic | null>(null);
  const [essayContent, setEssayContent] = useState("");
  const [essayId, setEssayId] = useState<string | null>(null);
  const [wordCount, setWordCount] = useState(0);
  const [timeElapsed, setTimeElapsed] = useState(0);
  const [isWriting, setIsWriting] = useState(false);
  const [isGeneratingTopic, setIsGeneratingTopic] = useState(false);
  const [isEvaluating, setIsEvaluating] = useState(false);
  const [evaluation, setEvaluation] = useState<Evaluation | null>(null);
  const [showHistory, setShowHistory] = useState(false);
  const [essays, setEssays] = useState<any[]>([]);
  
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    if (isWriting) {
      timerRef.current = setInterval(() => {
        setTimeElapsed(prev => prev + 1);
      }, 1000);
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isWriting]);

  useEffect(() => {
    const words = essayContent.trim().split(/\s+/).filter(w => w.length > 0);
    setWordCount(words.length);
  }, [essayContent]);

  useEffect(() => {
    loadEssayHistory();
  }, []);

  const loadEssayHistory = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data, error } = await supabase
        .from('upsc_essays')
        .select('*')
        .eq('student_id', user.id)
        .order('created_at', { ascending: false })
        .limit(10);

      if (error) throw error;
      setEssays(data || []);
    } catch (error: any) {
      console.error('Error loading essay history:', error);
    }
  };

  const generateTopic = async () => {
    if (!selectedTheme) {
      toast.error("Please select a theme");
      return;
    }

    setIsGeneratingTopic(true);
    try {
      const { data, error } = await supabase.functions.invoke('generate-essay-topic', {
        body: { theme: selectedTheme, difficulty }
      });

      if (error) throw error;

      setCurrentTopic(data);
      setEssayContent("");
      setWordCount(0);
      setTimeElapsed(0);
      setEvaluation(null);
      
      // Create essay record
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      const { data: essayData, error: insertError } = await supabase
        .from('upsc_essays')
        .insert({
          student_id: user.id,
          topic: data.topic,
          theme: data.theme,
          word_count_target: data.word_count_target
        })
        .select()
        .single();

      if (insertError) throw insertError;
      
      setEssayId(essayData.id);
      toast.success("Essay topic generated! Start writing.");
    } catch (error: any) {
      console.error('Error generating topic:', error);
      toast.error(error.message || "Failed to generate topic");
    } finally {
      setIsGeneratingTopic(false);
    }
  };

  const startWriting = () => {
    if (!currentTopic) {
      toast.error("Generate a topic first");
      return;
    }
    setIsWriting(true);
  };

  const saveAndEvaluate = async () => {
    if (!essayId || !currentTopic) return;
    
    if (wordCount < 800) {
      toast.error("Essay should be at least 800 words");
      return;
    }

    setIsEvaluating(true);
    setIsWriting(false);
    
    try {
      // Save essay content
      const { error: saveError } = await supabase
        .from('upsc_essays')
        .update({
          essay_content: essayContent,
          word_count: wordCount,
          time_taken_minutes: Math.floor(timeElapsed / 60)
        })
        .eq('id', essayId);

      if (saveError) throw saveError;

      // Get evaluation
      const { data, error } = await supabase.functions.invoke('evaluate-essay', {
        body: {
          essay_id: essayId,
          essay_content: essayContent,
          topic: currentTopic.topic,
          theme: currentTopic.theme,
          word_count: wordCount
        }
      });

      if (error) throw error;

      setEvaluation(data);
      await loadEssayHistory();
      toast.success(`Essay evaluated! Score: ${data.percentage}%`);
    } catch (error: any) {
      console.error('Error evaluating essay:', error);
      toast.error(error.message || "Failed to evaluate essay");
    } finally {
      setIsEvaluating(false);
    }
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const getProgressColor = () => {
    const target = currentTopic?.word_count_target || 1000;
    const progress = (wordCount / target) * 100;
    if (progress < 80) return "bg-red-500";
    if (progress < 100) return "bg-yellow-500";
    if (progress <= 120) return "bg-green-500";
    return "bg-orange-500";
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileText className="h-6 w-6 text-primary" />
            UPSC/MPSC Essay Writing Practice
          </CardTitle>
          <CardDescription>
            Practice essay writing with AI-powered evaluation based on UPSC standards
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue="write" className="space-y-4">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="write">Write Essay</TabsTrigger>
              <TabsTrigger value="history" onClick={() => setShowHistory(true)}>History</TabsTrigger>
            </TabsList>

            <TabsContent value="write" className="space-y-4">
              {!currentTopic && (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="text-sm font-medium mb-2 block">Theme</label>
                      <Select value={selectedTheme} onValueChange={setSelectedTheme}>
                        <SelectTrigger>
                          <SelectValue placeholder="Select theme" />
                        </SelectTrigger>
                        <SelectContent>
                          {ESSAY_THEMES.map(theme => (
                            <SelectItem key={theme} value={theme}>{theme}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <label className="text-sm font-medium mb-2 block">Difficulty</label>
                      <Select value={difficulty} onValueChange={setDifficulty}>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="easy">Easy</SelectItem>
                          <SelectItem value="medium">Medium</SelectItem>
                          <SelectItem value="hard">Hard</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <Button
                    onClick={generateTopic}
                    disabled={isGeneratingTopic || !selectedTheme}
                    className="w-full"
                  >
                    {isGeneratingTopic ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Generating Topic...
                      </>
                    ) : (
                      <>
                        <Sparkles className="mr-2 h-4 w-4" />
                        Generate Essay Topic
                      </>
                    )}
                  </Button>
                </div>
              )}

              {currentTopic && !evaluation && (
                <div className="space-y-4">
                  <Card className="bg-muted/50">
                    <CardHeader>
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <CardTitle className="text-lg mb-2">{currentTopic.topic}</CardTitle>
                          <div className="flex flex-wrap gap-2 mb-3">
                            <Badge variant="secondary">{currentTopic.theme}</Badge>
                            <Badge variant="outline">{currentTopic.difficulty}</Badge>
                            <Badge variant="outline">{currentTopic.word_count_target} words</Badge>
                          </div>
                        </div>
                      </div>
                      <CardDescription className="mt-2">
                        <strong>Approach:</strong> {currentTopic.suggested_approach}
                      </CardDescription>
                      <div className="mt-3">
                        <strong className="text-sm">Keywords:</strong>
                        <div className="flex flex-wrap gap-1 mt-1">
                          {currentTopic.keywords.map((keyword, idx) => (
                            <Badge key={idx} variant="secondary" className="text-xs">
                              {keyword}
                            </Badge>
                          ))}
                        </div>
                      </div>
                    </CardHeader>
                  </Card>

                  {isWriting && (
                    <div className="grid grid-cols-3 gap-4">
                      <Card>
                        <CardContent className="pt-6">
                          <div className="flex items-center gap-2">
                            <FileText className="h-5 w-5 text-muted-foreground" />
                            <div>
                              <p className="text-2xl font-bold">{wordCount}</p>
                              <p className="text-xs text-muted-foreground">Words</p>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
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
                            <TrendingUp className="h-5 w-5 text-muted-foreground" />
                            <div>
                              <p className="text-2xl font-bold">
                                {Math.round((wordCount / currentTopic.word_count_target) * 100)}%
                              </p>
                              <p className="text-xs text-muted-foreground">Progress</p>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    </div>
                  )}

                  {isWriting && (
                    <div className="space-y-2">
                      <Progress 
                        value={Math.min((wordCount / currentTopic.word_count_target) * 100, 100)} 
                        className={getProgressColor()}
                      />
                    </div>
                  )}

                  <Textarea
                    placeholder="Start writing your essay here..."
                    value={essayContent}
                    onChange={(e) => setEssayContent(e.target.value)}
                    disabled={!isWriting}
                    className="min-h-[400px] font-serif text-base leading-relaxed"
                  />

                  <div className="flex gap-2">
                    {!isWriting ? (
                      <Button onClick={startWriting} className="flex-1">
                        <FileText className="mr-2 h-4 w-4" />
                        Start Writing
                      </Button>
                    ) : (
                      <>
                        <Button
                          onClick={saveAndEvaluate}
                          disabled={isEvaluating || wordCount < 800}
                          className="flex-1"
                        >
                          {isEvaluating ? (
                            <>
                              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                              Evaluating...
                            </>
                          ) : (
                            <>
                              <Send className="mr-2 h-4 w-4" />
                              Submit & Evaluate
                            </>
                          )}
                        </Button>
                        <Button
                          variant="outline"
                          onClick={() => {
                            setCurrentTopic(null);
                            setEssayContent("");
                            setIsWriting(false);
                          }}
                        >
                          Cancel
                        </Button>
                      </>
                    )}
                  </div>
                </div>
              )}

              {evaluation && (
                <div className="space-y-4">
                  <Card className="bg-gradient-to-br from-primary/10 to-primary/5">
                    <CardHeader>
                      <CardTitle className="flex items-center justify-between">
                        <span>Essay Evaluation</span>
                        <Badge 
                          variant={evaluation.percentage >= 70 ? "default" : "destructive"}
                          className="text-lg px-4 py-1"
                        >
                          {evaluation.grade} - {evaluation.percentage}%
                        </Badge>
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-6">
                      {/* Score Breakdown */}
                      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
                        {Object.entries(evaluation.scores).map(([key, value]) => (
                          <Card key={key}>
                            <CardContent className="pt-6 text-center">
                              <p className="text-2xl font-bold text-primary">{value}</p>
                              <p className="text-xs text-muted-foreground capitalize mt-1">{key}</p>
                            </CardContent>
                          </Card>
                        ))}
                      </div>

                      {/* Strengths */}
                      <div>
                        <h3 className="font-semibold flex items-center gap-2 mb-3">
                          <CheckCircle2 className="h-5 w-5 text-green-600" />
                          Strengths
                        </h3>
                        <ul className="space-y-2">
                          {evaluation.strengths.map((strength, idx) => (
                            <li key={idx} className="flex gap-2">
                              <span className="text-green-600">•</span>
                              <span>{strength}</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      {/* Areas for Improvement */}
                      <div>
                        <h3 className="font-semibold flex items-center gap-2 mb-3">
                          <AlertCircle className="h-5 w-5 text-orange-600" />
                          Areas for Improvement
                        </h3>
                        <ul className="space-y-2">
                          {evaluation.improvements.map((improvement, idx) => (
                            <li key={idx} className="flex gap-2">
                              <span className="text-orange-600">•</span>
                              <span>{improvement}</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      {/* Detailed Feedback */}
                      <div className="space-y-3">
                        <h3 className="font-semibold">Detailed Feedback</h3>
                        {Object.entries(evaluation.detailed_feedback).map(([key, feedback]) => (
                          <Card key={key}>
                            <CardHeader>
                              <CardTitle className="text-sm capitalize">{key}</CardTitle>
                            </CardHeader>
                            <CardContent>
                              <p className="text-sm text-muted-foreground">{feedback}</p>
                            </CardContent>
                          </Card>
                        ))}
                      </div>

                      {/* Suggestions */}
                      <div>
                        <h3 className="font-semibold mb-3">Suggestions</h3>
                        <ul className="space-y-2">
                          {evaluation.suggestions.map((suggestion, idx) => (
                            <li key={idx} className="flex gap-2">
                              <span className="text-primary">→</span>
                              <span>{suggestion}</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      <Button
                        onClick={() => {
                          setCurrentTopic(null);
                          setEssayContent("");
                          setEvaluation(null);
                          setIsWriting(false);
                        }}
                        className="w-full"
                      >
                        Write Another Essay
                      </Button>
                    </CardContent>
                  </Card>
                </div>
              )}
            </TabsContent>

            <TabsContent value="history">
              <div className="space-y-4">
                {essays.length === 0 ? (
                  <p className="text-center text-muted-foreground py-8">
                    No essays written yet. Start by generating a topic!
                  </p>
                ) : (
                  essays.map((essay) => (
                    <Card key={essay.id}>
                      <CardHeader>
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <CardTitle className="text-base">{essay.topic}</CardTitle>
                            <CardDescription className="mt-1">
                              {new Date(essay.created_at).toLocaleDateString()} • {essay.word_count} words
                            </CardDescription>
                          </div>
                          {essay.score && (
                            <Badge variant={essay.score >= 70 ? "default" : "secondary"}>
                              {essay.score}%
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
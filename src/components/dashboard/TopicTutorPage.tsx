import { useState, useEffect, useCallback } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Progress } from "@/components/ui/progress";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { ArrowLeft, Loader2, BookOpen, Award, CheckCircle2, XCircle, Send } from "lucide-react";
import TutorChat from "./TutorChat";

interface TopicTutorPageProps {
  profile: any;
  studentTextbookId: string;
  subject: string;
  chapterIndex: number;
  chapterTitle: string;
  topicIndex: number;
  topicName: string;
  onBack: () => void;
  onTopicComplete: (passed: boolean, score: number) => void;
}

const MASTERY_THRESHOLD = 70;

export default function TopicTutorPage({
  profile,
  studentTextbookId,
  subject,
  chapterIndex,
  chapterTitle,
  topicIndex,
  topicName,
  onBack,
  onTopicComplete
}: TopicTutorPageProps) {
  const [loading, setLoading] = useState(true);
  const [questionId, setQuestionId] = useState<string | null>(null);
  const [showMasteryTest, setShowMasteryTest] = useState(false);
  const [testCompleted, setTestCompleted] = useState(false);
  const [testScore, setTestScore] = useState<number | null>(null);
  const [testPassed, setTestPassed] = useState(false);
  const [topicProgressId, setTopicProgressId] = useState<string | null>(null);
  
  // Inline test states
  const [testQuestions, setTestQuestions] = useState<any[]>([]);
  const [currentQIndex, setCurrentQIndex] = useState(0);
  const [testAnswer, setTestAnswer] = useState("");
  const [submittingAnswer, setSubmittingAnswer] = useState(false);
  const [testResults, setTestResults] = useState<{correct: boolean; feedback: string}[]>([]);
  const [generatingTest, setGeneratingTest] = useState(false);
  const [testSessionId, setTestSessionId] = useState<string | null>(null);
  const [showFeedback, setShowFeedback] = useState(false);
  const [currentFeedback, setCurrentFeedback] = useState<{correct: boolean; message: string} | null>(null);

  useEffect(() => {
    initializeTopicSession();
  }, [studentTextbookId, chapterIndex, topicIndex]);

  const initializeTopicSession = async () => {
    try {
      setLoading(true);

      // Get or create topic progress record
      const { data: progressData, error: progressError } = await supabase
        .from('chapter_topic_progress')
        .select('id, mastery_status')
        .eq('student_textbook_id', studentTextbookId)
        .eq('chapter_index', chapterIndex)
        .eq('topic_index', topicIndex)
        .single();

      if (progressError && progressError.code !== 'PGRST116') throw progressError;

      if (progressData) {
        setTopicProgressId(progressData.id);
        
        // Update status to in_progress if not already mastered
        if (progressData.mastery_status !== 'mastered') {
          await supabase
            .from('chapter_topic_progress')
            .update({ mastery_status: 'in_progress' })
            .eq('id', progressData.id);
        }
      }

      // Create a question record for the tutor session
      const { data: questionData, error: questionError } = await supabase
        .from('questions')
        .insert({
          student_id: profile.id,
          subject: subject,
          question_text: `Teach me about: ${topicName} (Chapter: ${chapterTitle})`,
          academic_level: profile.education_level === 'professional' ? 'professional' : `grade-${profile.grade}`,
          detected_topic: topicName,
          tutor_type: `tutor-${subject.toLowerCase().replace(/\s+/g, '-')}`
        })
        .select()
        .single();

      if (questionError) throw questionError;

      setQuestionId(questionData.id);
    } catch (error: any) {
      console.error('Error initializing topic session:', error);
      toast.error("Failed to start topic session");
    } finally {
      setLoading(false);
    }
  };

  const handleStartMasteryTest = useCallback(async () => {
    setGeneratingTest(true);
    try {
      const { data, error } = await supabase.functions.invoke('generate-mastery-test', {
        body: { topic: topicName, subject, questionCount: 5 }
      });
      
      if (error) throw error;
      
      // CRITICAL: Store the test session ID from response
      setTestSessionId(data.testSessionId);
      setTestQuestions(data.questions || []);
      setCurrentQIndex(0);
      setTestResults([]);
      setShowFeedback(false);
      setCurrentFeedback(null);
      setShowMasteryTest(true);
    } catch (e: any) {
      toast.error("Failed to generate test: " + (e.message || "Please try again"));
    } finally {
      setGeneratingTest(false);
    }
  }, [topicName, subject]);

  const submitTestAnswer = async () => {
    if (!testAnswer.trim() || !testSessionId) {
      if (!testSessionId) toast.error("Test session not found. Please restart the test.");
      return;
    }
    setSubmittingAnswer(true);
    
    try {
      const currentQ = testQuestions[currentQIndex];
      const { data, error } = await supabase.functions.invoke('submit-mastery-answer', {
        body: { 
          testSessionId: testSessionId,
          questionId: currentQ.id,
          questionText: currentQ.question_text, 
          studentAnswer: testAnswer,
          expectedKeywords: currentQ.expected_answer_keywords || [],
          difficulty: currentQ.difficulty || 'medium'
        }
      });
      
      if (error) throw error;
      
      const isCorrect = data?.is_correct || false;
      const feedback = data?.feedback || (isCorrect ? 'Correct!' : 'Review this concept.');
      const newResults = [...testResults, { correct: isCorrect, feedback }];
      setTestResults(newResults);
      
      // Show feedback before moving to next question
      setCurrentFeedback({ correct: isCorrect, message: feedback });
      setShowFeedback(true);
      setTestAnswer("");
      
      // Check if test is completed from backend response
      if (data?.completed) {
        const score = data.final_score;
        const passed = data.passed;
        // Will proceed after feedback is dismissed
        setTimeout(() => {
          handleMasteryTestComplete(score, passed);
        }, 100);
      }
    } catch (e: any) {
      toast.error("Failed to submit answer: " + (e.message || "Please try again"));
    } finally {
      setSubmittingAnswer(false);
    }
  };

  const proceedToNextQuestion = () => {
    setShowFeedback(false);
    setCurrentFeedback(null);
    
    if (currentQIndex < testQuestions.length - 1) {
      setCurrentQIndex(currentQIndex + 1);
    } else {
      // Calculate final score if not already done by backend
      const correctCount = testResults.filter(r => r.correct).length;
      const score = Math.round((correctCount / testQuestions.length) * 100);
      const passed = score >= MASTERY_THRESHOLD;
      handleMasteryTestComplete(score, passed);
    }
  };

  const handleMasteryTestComplete = async (score: number, passed: boolean) => {
    try {
      setTestScore(score);
      setTestPassed(passed);
      setTestCompleted(true);
      setShowMasteryTest(false);

      if (topicProgressId) {
        const { data: currentProgress } = await supabase
          .from('chapter_topic_progress')
          .select('attempts')
          .eq('id', topicProgressId)
          .single();

        await supabase
          .from('chapter_topic_progress')
          .update({
            mastery_score: score,
            attempts: (currentProgress?.attempts || 0) + 1,
            last_attempt_at: new Date().toISOString(),
            mastery_status: passed ? 'mastered' : 'in_progress',
            mastered_at: passed ? new Date().toISOString() : null
          })
          .eq('id', topicProgressId);

        if (passed) {
          await unlockNextTopic();
          try {
            await supabase.functions.invoke('award-educoins', {
              body: { source_type: 'topic_mastery', source_id: topicProgressId, amount: 10 }
            });
          } catch (e) {}
        }
      }

      onTopicComplete(passed, score);
    } catch (error: any) {
      console.error('Error updating topic progress:', error);
    }
  };

  const unlockNextTopic = async () => {
    try {
      // Get next topic in this chapter
      const { data: nextTopic, error } = await supabase
        .from('chapter_topic_progress')
        .select('id, mastery_status')
        .eq('student_textbook_id', studentTextbookId)
        .eq('chapter_index', chapterIndex)
        .eq('topic_index', topicIndex + 1)
        .single();

      if (error && error.code !== 'PGRST116') throw error;

      if (nextTopic && nextTopic.mastery_status === 'locked') {
        await supabase
          .from('chapter_topic_progress')
          .update({ mastery_status: 'unlocked' })
          .eq('id', nextTopic.id);
        
        toast.success("🎉 Next topic unlocked!");
      } else if (!nextTopic) {
        // No more topics in this chapter - check if chapter is complete
        toast.success("🏆 Chapter completed! Great work!");
        
        // Update completed_chapters in student_textbooks
        const { data: textbook } = await supabase
          .from('student_textbooks')
          .select('completed_chapters')
          .eq('id', studentTextbookId)
          .single();

        if (textbook) {
          await supabase
            .from('student_textbooks')
            .update({ 
              completed_chapters: (textbook.completed_chapters || 0) + 1,
              current_chapter_index: chapterIndex + 1
            })
            .eq('id', studentTextbookId);
        }
      }
    } catch (error) {
      console.error('Error unlocking next topic:', error);
    }
  };

  const handleTutorClose = () => {
    // Don't close, show option to take test
    toast.info("Ready to test your knowledge? Click 'Take Mastery Test' when you're prepared!");
  };

  const handleRetryTest = () => {
    setTestCompleted(false);
    setTestScore(null);
    setTestPassed(false);
    setShowMasteryTest(true);
  };

  const handleContinueLearning = () => {
    setTestCompleted(false);
    setTestScore(null);
    setShowMasteryTest(false);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  // Show test result
  if (testCompleted && testScore !== null) {
    return (
      <div className="space-y-6">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={onBack}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div>
            <p className="text-sm text-muted-foreground">{subject} • {chapterTitle}</p>
            <h2 className="text-xl font-bold">{topicName}</h2>
          </div>
        </div>

        <Card className={`border-2 ${testPassed ? 'border-green-500 bg-green-50 dark:bg-green-950/20' : 'border-amber-500 bg-amber-50 dark:bg-amber-950/20'}`}>
          <CardContent className="py-8 text-center">
            {testPassed ? (
              <>
                <CheckCircle2 className="h-16 w-16 text-green-500 mx-auto mb-4" />
                <h3 className="text-2xl font-bold text-green-700 dark:text-green-400 mb-2">
                  Topic Mastered! 🎉
                </h3>
                <p className="text-green-600 dark:text-green-300 mb-4">
                  You scored {testScore}% - Well done!
                </p>
                <Badge className="bg-green-500 text-white mb-6">
                  <Award className="h-4 w-4 mr-1" />
                  +10 EduCoins
                </Badge>
              </>
            ) : (
              <>
                <XCircle className="h-16 w-16 text-amber-500 mx-auto mb-4" />
                <h3 className="text-2xl font-bold text-amber-700 dark:text-amber-400 mb-2">
                  Almost There!
                </h3>
                <p className="text-amber-600 dark:text-amber-300 mb-4">
                  You scored {testScore}% - Need {MASTERY_THRESHOLD}% to master this topic
                </p>
              </>
            )}

            <div className="flex flex-col sm:flex-row gap-3 justify-center mt-6">
              {testPassed ? (
                <Button onClick={onBack}>
                  Continue to Next Topic
                </Button>
              ) : (
                <>
                  <Button variant="outline" onClick={handleContinueLearning}>
                    <BookOpen className="h-4 w-4 mr-2" />
                    Review with Tutor
                  </Button>
                  <Button onClick={handleRetryTest}>
                    Retry Test
                  </Button>
                </>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Show mastery test (inline)
  if (showMasteryTest && testQuestions.length > 0) {
    const currentQ = testQuestions[currentQIndex];
    return (
      <div className="space-y-6">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => setShowMasteryTest(false)}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div className="flex-1">
            <p className="text-sm text-muted-foreground">Mastery Test • Question {currentQIndex + 1}/{testQuestions.length}</p>
            <h2 className="text-xl font-bold">{topicName}</h2>
          </div>
        </div>

        <Progress value={((currentQIndex + (showFeedback ? 1 : 0)) / testQuestions.length) * 100} className="h-2" />

        {/* Feedback Card */}
        {showFeedback && currentFeedback && (
          <Card className={`border-2 ${currentFeedback.correct ? 'border-green-500 bg-green-50 dark:bg-green-950/20' : 'border-amber-500 bg-amber-50 dark:bg-amber-950/20'}`}>
            <CardContent className="py-6">
              <div className="flex items-start gap-3">
                {currentFeedback.correct ? (
                  <CheckCircle2 className="h-6 w-6 text-green-500 flex-shrink-0 mt-0.5" />
                ) : (
                  <XCircle className="h-6 w-6 text-amber-500 flex-shrink-0 mt-0.5" />
                )}
                <div className="flex-1">
                  <p className={`font-semibold ${currentFeedback.correct ? 'text-green-700 dark:text-green-400' : 'text-amber-700 dark:text-amber-400'}`}>
                    {currentFeedback.correct ? '✓ Correct!' : '✗ Not quite right'}
                  </p>
                  <p className="text-sm text-muted-foreground mt-1">{currentFeedback.message}</p>
                </div>
              </div>
              <Button onClick={proceedToNextQuestion} className="w-full mt-4">
                {currentQIndex < testQuestions.length - 1 ? 'Next Question' : 'See Results'}
              </Button>
            </CardContent>
          </Card>
        )}

        {/* Question Card */}
        {!showFeedback && (
          <Card>
            <CardContent className="pt-6 space-y-4">
              <div className="flex items-center gap-2 mb-2">
                <Badge variant="outline" className="text-xs">
                  {currentQ?.difficulty || 'medium'}
                </Badge>
              </div>
              <p className="text-lg font-medium">{currentQ?.question_text}</p>
              <Textarea
                value={testAnswer}
                onChange={(e) => setTestAnswer(e.target.value)}
                placeholder="Type your answer..."
                rows={4}
                disabled={submittingAnswer}
              />
              <Button 
                onClick={submitTestAnswer} 
                disabled={!testAnswer.trim() || submittingAnswer}
                className="w-full"
              >
                {submittingAnswer ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Send className="h-4 w-4 mr-2" />}
                Submit Answer
              </Button>
            </CardContent>
          </Card>
        )}
      </div>
    );
  }

  // Show tutor chat
  if (questionId) {
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="icon" onClick={onBack}>
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <div>
              <p className="text-sm text-muted-foreground">{subject} • {chapterTitle}</p>
              <h2 className="text-xl font-bold">{topicName}</h2>
            </div>
          </div>
          
          <Button onClick={handleStartMasteryTest} disabled={generatingTest}>
            {generatingTest ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Award className="h-4 w-4 mr-2" />}
            Take Mastery Test
          </Button>
        </div>

        <div className="flex-1 min-h-0 h-[calc(100vh-200px)]">
          <TutorChat
            questionId={questionId}
            tutorType={`tutor-${subject.toLowerCase().replace(/\s+/g, '-')}`}
            tutorName={`${subject} Tutor`}
            topic={topicName}
            academicLevel={profile.education_level === 'professional' ? 'professional' : `grade-${profile.grade}`}
            studentName={profile.full_name || profile.first_name || undefined}
            onClose={handleTutorClose}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="flex items-center justify-center py-12">
      <p className="text-muted-foreground">Failed to initialize topic session</p>
    </div>
  );
}

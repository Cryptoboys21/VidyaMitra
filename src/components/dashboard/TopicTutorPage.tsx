import { useState, useEffect, useCallback, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { ArrowLeft, Loader2, BookOpen, Award, CheckCircle2, XCircle } from "lucide-react";
import TutorChat from "./TutorChat";
import MasteryTestInterface from "./MasteryTestInterface";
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

/**
 * Maps a subject name to the correct edge function tutor type.
 * Handles variations like "Science Part 1", "Mathematics", etc.
 */
const getCorrectTutorType = (subject: string): string => {
  const lowerSubject = subject.toLowerCase();
  
  // Mapping table - check in order of specificity
  const tutorMappings: Array<{ match: RegExp | string; tutor: string }> = [
    // Science variants
    { match: /science/i, tutor: 'tutor-science' },
    // Math variants  
    { match: /math/i, tutor: 'tutor-math' },
    // Physics variants
    { match: /physics/i, tutor: 'tutor-physics' },
    // Chemistry variants
    { match: /chemistry/i, tutor: 'tutor-chemistry' },
    // Biology variants
    { match: /biology/i, tutor: 'tutor-biology' },
    // History variants
    { match: /history/i, tutor: 'tutor-history' },
    // Geography variants
    { match: /geography/i, tutor: 'tutor-geography' },
    // Economics variants
    { match: /economics/i, tutor: 'tutor-economics' },
    // English variants
    { match: /english/i, tutor: 'tutor-english' },
    // Hindi variants
    { match: /hindi/i, tutor: 'tutor-hindi' },
    // Computer Science variants
    { match: /computer/i, tutor: 'tutor-computer-science' },
    // Accountancy variants
    { match: /account/i, tutor: 'tutor-accountancy' },
    // Business Studies variants
    { match: /business/i, tutor: 'tutor-business-studies' },
    // Social Science/Studies - map to appropriate tutors
    { match: /social/i, tutor: 'tutor-social-science' },
    // Environmental Science
    { match: /environment/i, tutor: 'tutor-environmental-studies' },
  ];

  for (const mapping of tutorMappings) {
    if (typeof mapping.match === 'string') {
      if (lowerSubject.includes(mapping.match)) {
        return mapping.tutor;
      }
    } else if (mapping.match.test(subject)) {
      return mapping.tutor;
    }
  }

  // Default fallback
  return 'chat-with-tutor';
};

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
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [questionId, setQuestionId] = useState<string | null>(null);
  const [showMasteryTest, setShowMasteryTest] = useState(false);
  const [testCompleted, setTestCompleted] = useState(false);
  const [testScore, setTestScore] = useState<number | null>(null);
  const [testPassed, setTestPassed] = useState(false);
  const [topicProgressId, setTopicProgressId] = useState<string | null>(null);
  
  // CRITICAL: Use ref to prevent stale closure issues in callbacks
  const topicProgressIdRef = useRef<string | null>(null);
  const propsRef = useRef({ studentTextbookId, chapterIndex, topicIndex, chapterTitle, topicName, subject });
  
  // Keep refs in sync with props
  useEffect(() => {
    propsRef.current = { studentTextbookId, chapterIndex, topicIndex, chapterTitle, topicName, subject };
  }, [studentTextbookId, chapterIndex, topicIndex, chapterTitle, topicName, subject]);
  
  // Test states
  const [testQuestions, setTestQuestions] = useState<any[]>([]);
  const [generatingTest, setGeneratingTest] = useState(false);
  const [testSessionId, setTestSessionId] = useState<string | null>(null);

  useEffect(() => {
    initializeTopicSession();
  }, [studentTextbookId, chapterIndex, topicIndex]);

  const initializeTopicSession = async () => {
    try {
      setLoading(true);

      // Get or create topic progress record using maybeSingle to avoid errors
      const { data: progressData, error: progressError } = await supabase
        .from('chapter_topic_progress')
        .select('id, mastery_status')
        .eq('student_textbook_id', studentTextbookId)
        .eq('chapter_index', chapterIndex)
        .eq('topic_index', topicIndex)
        .maybeSingle();

      if (progressError) {
        console.error('[TopicTutorPage] Error fetching progress:', progressError);
      }

      if (progressData) {
        console.log(`[TopicTutorPage] Found progress record: ${progressData.id}, status: ${progressData.mastery_status}`);
        setTopicProgressId(progressData.id);
        topicProgressIdRef.current = progressData.id; // CRITICAL: Store in ref for stable access
        
        // Update status to in_progress if not already mastered
        if (progressData.mastery_status !== 'mastered') {
          await supabase
            .from('chapter_topic_progress')
            .update({ mastery_status: 'in_progress' })
            .eq('id', progressData.id);
        }
      } else {
        console.log('[TopicTutorPage] No progress record found, will create on mastery test completion');
      }

      // Determine the correct tutor type based on subject
      const tutorType = getCorrectTutorType(subject);
      console.log(`[TopicTutorPage] Subject: "${subject}" mapped to tutor: "${tutorType}"`);

      // Create a question record for the tutor session
      const { data: questionData, error: questionError } = await supabase
        .from('questions')
        .insert({
          student_id: profile.id,
          subject: subject,
          question_text: `Teach me about: ${topicName} (Chapter: ${chapterTitle})`,
          academic_level: profile.education_level === 'professional' ? 'professional' : `grade-${profile.grade}`,
          detected_topic: topicName,
          tutor_type: tutorType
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
    
    // Defensive logging: detect if textbook context is missing
    if (!studentTextbookId) {
      console.warn('[TopicTutorPage] ⚠️ studentTextbookId is falsy when starting mastery test!', { studentTextbookId, chapterIndex, topicIndex });
    } else {
      console.log('[TopicTutorPage] Starting mastery test with textbook context:', { studentTextbookId, chapterIndex, topicIndex });
    }
    
    try {
      const { data, error } = await supabase.functions.invoke('generate-mastery-test', {
        body: { 
          topic: topicName, 
          subject, 
          questionCount: 5,
          // PHASE 11: Pass textbook context so it gets stored in the session
          studentTextbookId,
          chapterIndex,
          topicIndex
        }
      });
      
      if (error) throw error;
      
      // CRITICAL: Store the test session ID from response
      setTestSessionId(data.testSessionId);
      setTestQuestions(data.questions || []);
      setShowMasteryTest(true);
    } catch (e: any) {
      toast.error("Failed to generate test: " + (e.message || "Please try again"));
    } finally {
      setGeneratingTest(false);
    }
  }, [topicName, subject, studentTextbookId, chapterIndex, topicIndex]);

  const handleMasteryTestComplete = useCallback(async (score: number, passed: boolean) => {
    console.log(`[TopicTutorPage] handleMasteryTestComplete called: score=${score}, passed=${passed}`);
    
    try {
      setTestScore(score);
      setTestPassed(passed);
      setTestCompleted(true);
      setShowMasteryTest(false);

      // PHASE 10: The server-side atomic function now handles:
      // 1. Updating chapter_topic_progress (mastery_status, mastery_score, attempts)
      // 2. Unlocking the next topic if passed
      // We only need to handle UI state and EduCoins here

      if (passed) {
        // Award EduCoins for mastery
        try {
          const progressId = topicProgressIdRef.current || topicProgressId;
          if (progressId) {
            await supabase.functions.invoke('award-educoins', {
              body: { 
                source_type: 'module_mastery', 
                source_id: progressId,
                metadata: { mastery_level: 'topic', name: topicName, average_score: score }
              }
            });
          }
        } catch (e) {
          console.log('[TopicTutorPage] EduCoins award failed (non-critical):', e);
        }

        console.log(`[TopicTutorPage] Mastery achieved (server updated): subject=${subject}, topic=${topicName}, score=${score}`);
        toast.success("🏆 Topic mastered! Next topic unlocked!");
        
        // Handle chapter completion if this was the last topic
        await handleChapterCompletionCheck();
      }

      onTopicComplete(passed, score);
    } catch (error: any) {
      console.error('[TopicTutorPage] Error in handleMasteryTestComplete:', error);
      toast.error("An error occurred. Please try again.");
    }
  }, [topicProgressId, onTopicComplete, topicName, subject]);

  // Check if chapter is complete (no more locked topics)
  const handleChapterCompletionCheck = async () => {
    const props = propsRef.current;
    
    try {
      // Check if there's a next topic in this chapter
      const { data: nextTopic } = await supabase
        .from('chapter_topic_progress')
        .select('id, mastery_status')
        .eq('student_textbook_id', props.studentTextbookId)
        .eq('chapter_index', props.chapterIndex)
        .eq('topic_index', props.topicIndex + 1)
        .maybeSingle();

      if (!nextTopic) {
        // No more topics in this chapter - chapter is complete
        console.log('[TopicTutorPage] No more topics in chapter - chapter complete');
        toast.success("🏆 Chapter completed! Great work!");
        
        // Update completed_chapters counter in student_textbooks
        const { data: textbook } = await supabase
          .from('student_textbooks')
          .select('completed_chapters')
          .eq('id', props.studentTextbookId)
          .single();

        if (textbook) {
          await supabase
            .from('student_textbooks')
            .update({ 
              completed_chapters: (textbook.completed_chapters || 0) + 1,
              current_chapter_index: props.chapterIndex + 1
            })
            .eq('id', props.studentTextbookId);
          console.log('[TopicTutorPage] Updated completed_chapters count');
        }
      }
    } catch (error) {
      console.error('[TopicTutorPage] Error checking chapter completion:', error);
    }
  };

  // PHASE 2 FIX: Ensure proper navigation with fallback
  const handleTutorClose = useCallback(() => {
    if (onBack && typeof onBack === 'function') {
      onBack();
    } else {
      // Fallback navigation if onBack doesn't work
      navigate('/dashboard?view=student');
    }
  }, [onBack, navigate]);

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

  // Show mastery test using MasteryTestInterface component
  if (showMasteryTest && testQuestions.length > 0 && testSessionId) {
    return (
      <MasteryTestInterface
        testSessionId={testSessionId}
        questions={testQuestions}
        subject={subject}
        topic={topicName}
        onComplete={(score, passed) => handleMasteryTestComplete(score, passed)}
        onClose={() => setShowMasteryTest(false)}
        // PHASE 10: Pass textbook context for server-side chapter_topic_progress sync
        studentTextbookId={studentTextbookId}
        chapterIndex={chapterIndex}
        topicIndex={topicIndex}
      />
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

        <TutorChat
          questionId={questionId}
          tutorType={getCorrectTutorType(subject)}
          tutorName={`${subject} Tutor`}
          topic={topicName}
          academicLevel={profile.education_level === 'professional' ? 'professional' : `grade-${profile.grade}`}
          studentName={profile.full_name || profile.first_name || undefined}
          onClose={handleTutorClose}
        />
      </div>
    );
  }

  return (
    <div className="flex items-center justify-center py-12">
      <p className="text-muted-foreground">Failed to initialize topic session</p>
    </div>
  );
}

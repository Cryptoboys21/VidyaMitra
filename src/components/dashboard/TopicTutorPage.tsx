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
    try {
      const { data, error } = await supabase.functions.invoke('generate-mastery-test', {
        body: { topic: topicName, subject, questionCount: 5 }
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
  }, [topicName, subject]);

  const handleMasteryTestComplete = useCallback(async (score: number, passed: boolean) => {
    console.log(`[TopicTutorPage] handleMasteryTestComplete called: score=${score}, passed=${passed}`);
    
    try {
      setTestScore(score);
      setTestPassed(passed);
      setTestCompleted(true);
      setShowMasteryTest(false);

      // CRITICAL: Use ref values to prevent stale closure issues
      let progressId = topicProgressIdRef.current || topicProgressId;
      const props = propsRef.current;
      let currentAttempts = 0;

      console.log(`[TopicTutorPage] Using progressId: ${progressId} (from ref: ${topicProgressIdRef.current})`);

      // If we don't have a progress ID, try to find or create the record
      if (!progressId) {
        console.log('[TopicTutorPage] No topicProgressId - attempting to find by fields');
        
        const { data: matchingProgress, error: findError } = await supabase
          .from('chapter_topic_progress')
          .select('id, attempts')
          .eq('student_textbook_id', props.studentTextbookId)
          .eq('chapter_index', props.chapterIndex)
          .eq('topic_index', props.topicIndex)
          .maybeSingle();
          
        if (!findError && matchingProgress) {
          progressId = matchingProgress.id;
          currentAttempts = matchingProgress.attempts || 0;
          topicProgressIdRef.current = progressId;
          setTopicProgressId(progressId);
          console.log(`[TopicTutorPage] Found progress by fields: ${progressId}`);
        } else {
          console.log('[TopicTutorPage] No progress record found, creating new one');
          // Create a new progress record
          const { data: newProgress, error: createError } = await supabase
            .from('chapter_topic_progress')
            .insert({
              student_id: profile.id,
              student_textbook_id: props.studentTextbookId,
              chapter_index: props.chapterIndex,
              chapter_title: props.chapterTitle,
              topic_index: props.topicIndex,
              topic_name: props.topicName,
              mastery_status: passed ? 'mastered' : 'in_progress',
              mastery_score: score,
              attempts: 1,
              last_attempt_at: new Date().toISOString(),
              mastered_at: passed ? new Date().toISOString() : null
            })
            .select()
            .single();
          
          if (!createError && newProgress) {
            progressId = newProgress.id;
            topicProgressIdRef.current = progressId;
            setTopicProgressId(progressId);
            console.log(`[TopicTutorPage] Created new progress record: ${progressId}`);
            
            // Unlock next topic if passed
            if (passed) {
              await unlockNextTopic();
              
              // Award EduCoins
              try {
                await supabase.functions.invoke('award-educoins', {
                  body: { source_type: 'topic_mastery', source_id: progressId, amount: 10 }
                });
              } catch (e) {
                console.log('[TopicTutorPage] EduCoins award failed (non-critical):', e);
              }
            }
            
            onTopicComplete(passed, score);
            return; // Exit early since we already handled everything
          } else {
            console.error('[TopicTutorPage] Failed to create progress:', createError);
          }
        }
      } else {
        // Get current attempts count
        const { data: currentProgress } = await supabase
          .from('chapter_topic_progress')
          .select('attempts')
          .eq('id', progressId)
          .single();
        currentAttempts = currentProgress?.attempts || 0;
      }

      // Update the progress record if we have an ID
      if (progressId) {
        console.log(`[TopicTutorPage] Updating progress: id=${progressId}, score=${score}, passed=${passed}`);
        
        const { error: updateError } = await supabase
          .from('chapter_topic_progress')
          .update({
            mastery_score: score,
            attempts: currentAttempts + 1,
            last_attempt_at: new Date().toISOString(),
            mastery_status: passed ? 'mastered' : 'in_progress',
            mastered_at: passed ? new Date().toISOString() : null,
            updated_at: new Date().toISOString()
          })
          .eq('id', progressId);

        if (updateError) {
          console.error('[TopicTutorPage] Failed to update progress:', updateError);
          toast.error("Failed to save progress. Please try again.");
        } else {
          console.log('[TopicTutorPage] Progress updated successfully');
          
          // VERIFICATION: Confirm the update actually persisted
          const { data: verifyData } = await supabase
            .from('chapter_topic_progress')
            .select('mastery_status, mastery_score')
            .eq('id', progressId)
            .single();
          
          if (verifyData) {
            console.log(`[TopicTutorPage] Verified: status=${verifyData.mastery_status}, score=${verifyData.mastery_score}`);
            if (passed && verifyData.mastery_status !== 'mastered') {
              console.error('[TopicTutorPage] CRITICAL: Update verification failed! Status should be mastered');
              // Retry the update
              await supabase
                .from('chapter_topic_progress')
                .update({
                  mastery_status: 'mastered',
                  mastery_score: score,
                  mastered_at: new Date().toISOString()
                })
                .eq('id', progressId);
            }
          }
        }

        // Unlock next topic if passed
        if (passed) {
          await unlockNextTopic();
          
          // Award EduCoins
          try {
            await supabase.functions.invoke('award-educoins', {
              body: { source_type: 'topic_mastery', source_id: progressId, amount: 10 }
            });
          } catch (e) {
            console.log('[TopicTutorPage] EduCoins award failed (non-critical):', e);
          }

          console.log(`[TopicTutorPage] Mastery achieved: subject=${props.subject}, topic=${props.topicName}, score=${score}`);
        }
      }

      onTopicComplete(passed, score);
    } catch (error: any) {
      console.error('[TopicTutorPage] Error updating topic progress:', error);
      toast.error("An error occurred. Please try again.");
    }
  }, [topicProgressId, profile.id, onTopicComplete]);

  const unlockNextTopic = useCallback(async () => {
    // Use props from ref to avoid stale closure
    const props = propsRef.current;
    
    try {
      // Small delay to ensure previous update is committed
      await new Promise(resolve => setTimeout(resolve, 100));
      
      console.log(`[TopicTutorPage] Attempting to unlock next topic after chapter=${props.chapterIndex}, topic=${props.topicIndex}`);
      
      // Get next topic in this chapter using maybeSingle
      const { data: nextTopic, error } = await supabase
        .from('chapter_topic_progress')
        .select('id, mastery_status')
        .eq('student_textbook_id', props.studentTextbookId)
        .eq('chapter_index', props.chapterIndex)
        .eq('topic_index', props.topicIndex + 1)
        .maybeSingle();

      if (error) {
        console.error('[TopicTutorPage] Error finding next topic:', error);
        return;
      }

      if (nextTopic && nextTopic.mastery_status === 'locked') {
        const { error: updateError } = await supabase
          .from('chapter_topic_progress')
          .update({ 
            mastery_status: 'unlocked',
            updated_at: new Date().toISOString()
          })
          .eq('id', nextTopic.id);
        
        if (!updateError) {
          console.log('[TopicTutorPage] Next topic unlocked successfully');
          toast.success("🎉 Next topic unlocked!");
        } else {
          console.error('[TopicTutorPage] Failed to unlock next topic:', updateError);
        }
      } else if (!nextTopic) {
        // No more topics in this chapter - this chapter is complete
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
      } else {
        console.log(`[TopicTutorPage] Next topic exists but is already ${nextTopic.mastery_status}`);
      }
    } catch (error) {
      console.error('[TopicTutorPage] Error unlocking next topic:', error);
    }
  }, []);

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

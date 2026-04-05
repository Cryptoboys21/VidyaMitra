import { useState, useRef, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

interface Message {
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
}

interface UseMasteryTestFlowProps {
  tutorType: string;
  topic: string;
  academicLevel: string;
  questionId: string;
  conversationId: string | null;
  currentLanguage: string;
  onMessagesUpdate: (updater: (prev: Message[]) => Message[]) => void;
  dnaTracking: {
    trackUnderstanding: (topic: string, level: string) => void;
    trackConfusion: (topic: string, msgCount: number) => void;
  };
}

export function useMasteryTestFlow({
  tutorType,
  topic,
  academicLevel,
  questionId,
  conversationId,
  currentLanguage,
  onMessagesUpdate,
  dnaTracking,
}: UseMasteryTestFlowProps) {
  const [showMasteryTestButton, setShowMasteryTestButton] = useState(false);
  const [masteryTestTopic, setMasteryTestTopic] = useState('');
  const [startingMasteryTest, setStartingMasteryTest] = useState(false);
  const [showMasteryTestInterface, setShowMasteryTestInterface] = useState(false);
  const [masteryTestSessionId, setMasteryTestSessionId] = useState<string | null>(null);
  const [masteryQuestions, setMasteryQuestions] = useState<any[]>([]);
  const [testCompleted, setTestCompleted] = useState(false);
  const [suggestedTopics, setSuggestedTopics] = useState<string[]>([]);
  const [incorrectQuestions, setIncorrectQuestions] = useState<any[]>([]);
  const [isReteaching, setIsReteaching] = useState(false);
  const [lastTestScore, setLastTestScore] = useState<number>(0);
  const [waitingForComprehension, setWaitingForComprehension] = useState(false);
  const [reteachingMessageCount, setReteachingMessageCount] = useState(0);
  const [showComprehensionButtons, setShowComprehensionButtons] = useState(false);
  const [testGenerationStep, setTestGenerationStep] = useState<string>('');
  const lastTestGenerationRef = useRef<number | null>(null);

  const effectiveTopic = masteryTestTopic || topic;

  const handleMasteryTrigger = useCallback((tutorResponse: string) => {
    const match = tutorResponse.match(/\[TRIGGER_MASTERY_TEST:([^\]]+)\]/);
    if (match) {
      setMasteryTestTopic(match[1]);
      setShowComprehensionButtons(true);
      return tutorResponse.replace(/\[TRIGGER_MASTERY_TEST:[^\]]+\]/, '').trim();
    }
    return tutorResponse;
  }, []);

  const handleStartMasteryTest = useCallback(async () => {
    const now = Date.now();
    if (lastTestGenerationRef.current) {
      const elapsed = now - lastTestGenerationRef.current;
      if (elapsed < 60000) {
        toast.warning(`Please wait ${Math.ceil((60000 - elapsed) / 1000)} seconds before generating a new test.`);
        return;
      }
    }
    lastTestGenerationRef.current = now;

    setStartingMasteryTest(true);
    setTestGenerationStep('Preparing your test...');
    setShowComprehensionButtons(false);
    setWaitingForComprehension(false);

    onMessagesUpdate(prev => [...prev, {
      role: 'assistant',
      content: `📝 **Generating your mastery test...**\n\nPreparing 5 questions on **${effectiveTopic}**. This may take a few seconds.`,
      timestamp: new Date().toISOString()
    }]);

    let attempts = 0;
    const maxAttempts = 2;

    while (attempts < maxAttempts) {
      try {
        attempts++;
        setTestGenerationStep(attempts === 1 ? 'Generating questions...' : 'Retrying question generation...');

        const normalizedSubject = tutorType.startsWith('tutor-')
          ? tutorType.replace('tutor-', '').replace(/-/g, ' ')
          : tutorType;

        const { data, error } = await supabase.functions.invoke('generate-mastery-test', {
          body: { subject: normalizedSubject, topic: effectiveTopic }
        });

        let errorMessage = error?.message || '';
        if (error?.context) {
          try {
            const body = typeof error.context.body === 'string' ? JSON.parse(error.context.body) : error.context.body;
            errorMessage = body?.error || errorMessage;
          } catch {}
        }

        const isNonRetryable = /429|Rate limit|401|Unauthorized|402|quota|Maximum regeneration/.test(errorMessage);
        if (isNonRetryable) {
          setStartingMasteryTest(false);
          setTestGenerationStep('');
          onMessagesUpdate(prev => {
            const filtered = prev.filter(m => !m.content.includes('Generating your mastery test'));
            return [...filtered, {
              role: 'assistant' as const,
              content: `❌ **Test Generation Failed**\n\n${errorMessage}\n\n💡 You can continue asking questions in the meantime.`,
              timestamp: new Date().toISOString()
            }];
          });
          toast.error('Failed to generate test.');
          return;
        }

        if (error) throw new Error(errorMessage || error.message);

        const sessionId = data?.testSessionId;
        const questions = Array.isArray(data?.questions) ? data.questions : [];
        if (!sessionId || questions.length === 0) {
          throw new Error('Test generation returned incomplete data. Please try again.');
        }

        onMessagesUpdate(prev => prev.filter(m => !m.content.includes('Generating your mastery test')));
        setMasteryTestSessionId(sessionId);
        setMasteryQuestions(questions);
        setShowMasteryTestInterface(true);
        setShowMasteryTestButton(false);
        setStartingMasteryTest(false);
        setTestGenerationStep('');
        return;

      } catch (error: any) {
        if (attempts >= maxAttempts) {
          setStartingMasteryTest(false);
          setTestGenerationStep('');
          onMessagesUpdate(prev => {
            const filtered = prev.filter(m => !m.content.includes('Generating your mastery test'));
            return [...filtered, {
              role: 'assistant' as const,
              content: `❌ **Test Generation Failed**\n\n${error.message}\n\n💡 Click "Take Mastery Test" to try again.`,
              timestamp: new Date().toISOString()
            }];
          });
          toast.error('Failed to generate test.');
        } else {
          setTestGenerationStep('Retrying in a moment...');
          await new Promise(resolve => setTimeout(resolve, 1500));
        }
      }
    }
    setStartingMasteryTest(false);
    setTestGenerationStep('');
  }, [tutorType, effectiveTopic, onMessagesUpdate]);

  const handleMasteryTestComplete = useCallback(async (score: number, passed: boolean) => {
    setShowMasteryTestInterface(false);

    if (passed) {
      setTestCompleted(true);
      const topics = [
        `Advanced ${effectiveTopic}`,
        `Applications of ${effectiveTopic}`,
        `Problem Solving in ${effectiveTopic}`
      ];
      setSuggestedTopics(topics);

      onMessagesUpdate(prev => [...prev, {
        role: 'assistant',
        content: `🎉 **Excellent Work!**\n\nYou've mastered **${effectiveTopic}** with a score of **${score}%**!\n\n**You're now ready for:**\n${topics.map((t, i) => `${i + 1}. ${t}`).join('\n')}\n\n✨ This conversation is now complete.`,
        timestamp: new Date().toISOString()
      }]);

      if (conversationId) {
        await supabase.from('teaching_sessions').update({
          completed_at: new Date().toISOString(),
          is_active: false
        }).eq('id', conversationId);
      }

      toast.success(`🎉 Congratulations! You've mastered ${effectiveTopic}!`);
    } else {
      setLastTestScore(score);
      onMessagesUpdate(prev => [...prev, {
        role: 'assistant',
        content: `📚 **Let's Review Together!**\n\nYou scored **${score}%**. You need 70% to master this topic.\n\n💡 Don't worry! I'll re-teach these concepts step-by-step.`,
        timestamp: new Date().toISOString()
      }]);
      toast.info("Let's review the concepts you missed together!");
    }
  }, [effectiveTopic, conversationId, onMessagesUpdate]);

  const startReteaching = useCallback(async () => {
    if (incorrectQuestions.length === 0) return;
    setIsReteaching(true);
    setReteachingMessageCount(0);

    const reteachingContext = incorrectQuestions.map((q, i) =>
      `**Question ${i + 1}:**\n${q.questionText}\n**My Answer:** ${q.studentAnswer}\n**Feedback:** ${q.aiFeedback}`
    ).join('\n\n---\n\n');

    const reteachPrompt = `I scored ${lastTestScore}% on "${effectiveTopic}". Here are the questions I got wrong:\n\n${reteachingContext}\n\nPlease help me understand these concepts better.`;

    try {
      const { data, error } = await supabase.functions.invoke(tutorType, {
        body: {
          questionId,
          conversationId,
          userMessage: reteachPrompt,
          questionText: reteachPrompt,
          topic: effectiveTopic,
          academicLevel,
          language: currentLanguage,
          isReteaching: true,
          previousTestScore: lastTestScore,
          incorrectCount: incorrectQuestions.length
        }
      });

      if (error) throw error;

      onMessagesUpdate(prev => [...prev, {
        role: 'assistant',
        content: data.response || 'Let me help you understand these concepts better...',
        timestamp: new Date().toISOString()
      }]);

      setIncorrectQuestions([]);
      setWaitingForComprehension(true);

      setTimeout(() => {
        onMessagesUpdate(prev => [...prev, {
          role: 'assistant',
          content: `\n\n---\n\n🤔 **Comprehension Check**\n\nDo these explanations make sense? Are you ready to test again, or need me to clarify anything?`,
          timestamp: new Date().toISOString()
        }]);
      }, 1500);

    } catch (error: any) {
      toast.error('Failed to start review.');
      setWaitingForComprehension(false);
      setIsReteaching(false);
    }
  }, [incorrectQuestions, lastTestScore, effectiveTopic, tutorType, questionId, conversationId, academicLevel, currentLanguage, onMessagesUpdate]);

  const handleComprehensionResponse = useCallback((messageToSend: string): 'affirmative' | 'negative' | 'ambiguous' | 'not_waiting' => {
    if (!waitingForComprehension) return 'not_waiting';

    const lower = messageToSend.toLowerCase();
    const affirmativeKeywords = ['yes', 'understand', 'got it', 'clear', 'ready', 'makes sense', "let's test", 'test me'];
    const negativeKeywords = ['no', 'confused', "don't understand", 'not clear', 'explain again', 'not ready'];

    const isAffirmative = affirmativeKeywords.some(k => lower.includes(k));
    const isNegative = negativeKeywords.some(k => lower.includes(k));

    if (isAffirmative && reteachingMessageCount >= 1) {
      setWaitingForComprehension(false);
      setIsReteaching(false);
      setReteachingMessageCount(0);
      setShowMasteryTestButton(true);
      return 'affirmative';
    }
    if (isNegative || reteachingMessageCount < 1) {
      setReteachingMessageCount(prev => prev + 1);
      return 'negative';
    }
    return 'ambiguous';
  }, [waitingForComprehension, reteachingMessageCount]);

  const resetAll = useCallback(() => {
    setShowMasteryTestInterface(false);
    setMasteryQuestions([]);
    setMasteryTestSessionId(null);
    setShowMasteryTestButton(false);
    setShowComprehensionButtons(false);
    setWaitingForComprehension(false);
    setTestCompleted(false);
    setSuggestedTopics([]);
    setStartingMasteryTest(false);
    setIsReteaching(false);
  }, []);

  return {
    // State
    showMasteryTestButton,
    masteryTestTopic: effectiveTopic,
    startingMasteryTest,
    showMasteryTestInterface,
    masteryTestSessionId,
    masteryQuestions,
    testCompleted,
    suggestedTopics,
    incorrectQuestions,
    isReteaching,
    waitingForComprehension,
    showComprehensionButtons,
    testGenerationStep,
    // Actions
    handleMasteryTrigger,
    handleStartMasteryTest,
    handleMasteryTestComplete,
    startReteaching,
    handleComprehensionResponse,
    resetAll,
    setShowComprehensionButtons,
    setIncorrectQuestions,
    setShowMasteryTestButton,
    setShowMasteryTestInterface,
  };
}

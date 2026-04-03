import { useState, useRef, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

interface Message {
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
}

interface UseMasteryTestFlowOptions {
  tutorType: string;
  topic: string;
  conversationId: string | null;
  academicLevel: string;
  messages: Message[];
  setMessages: React.Dispatch<React.SetStateAction<Message[]>>;
  dnaTracking: { trackUnderstanding: (topic: string, level: string) => void; trackConfusion: (topic: string, msgCount: number) => void };
  currentLanguage: string;
  questionId: string;
  studentId: string;
  lastTestScore: number;
  setLastTestScore: React.Dispatch<React.SetStateAction<number>>;
}

export function useMasteryTestFlow({
  tutorType, topic, conversationId, academicLevel, messages, setMessages,
  dnaTracking, currentLanguage, questionId, studentId, lastTestScore, setLastTestScore
}: UseMasteryTestFlowOptions) {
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
  const [waitingForComprehension, setWaitingForComprehension] = useState(false);
  const [reteachingMessageCount, setReteachingMessageCount] = useState(0);
  const [showComprehensionButtons, setShowComprehensionButtons] = useState(false);
  const [testGenerationStep, setTestGenerationStep] = useState('');

  const lastTestGenerationRef = useRef<number | null>(null);

  const effectiveTopic = masteryTestTopic || topic;

  const handleStartMasteryTest = useCallback(async () => {
    const now = Date.now();
    if (lastTestGenerationRef.current) {
      const timeSince = now - lastTestGenerationRef.current;
      if (timeSince < 60000) {
        toast.warning(`Please wait ${Math.ceil((60000 - timeSince) / 1000)} seconds before generating a new test.`);
        return;
      }
    }
    lastTestGenerationRef.current = now;

    setStartingMasteryTest(true);
    setTestGenerationStep('Preparing your test...');
    setShowComprehensionButtons(false);
    setWaitingForComprehension(false);

    const loadingMsg: Message = {
      role: 'assistant',
      content: `📝 **Generating your mastery test...**\n\nPreparing 5 questions on **${effectiveTopic}**. This may take a few seconds.`,
      timestamp: new Date().toISOString()
    };
    setMessages(prev => [...prev, loadingMsg]);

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
            if (typeof error.context.body === 'string') {
              errorMessage = JSON.parse(error.context.body).error || errorMessage;
            } else if (error.context.body?.error) {
              errorMessage = error.context.body.error;
            }
          } catch {}
        }

        const isNonRetryable = ['429', 'Rate limit', '401', 'Unauthorized', '402', 'quota', 'Maximum regeneration']
          .some(k => errorMessage.includes(k));

        if (isNonRetryable) {
          setStartingMasteryTest(false);
          setTestGenerationStep('');
          setMessages(prev => {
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

        if (!sessionId) throw new Error('No test session returned.');
        if (questions.length === 0) throw new Error('No questions returned.');

        setMessages(prev => prev.filter(m => !m.content.includes('Generating your mastery test')));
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
          setMessages(prev => {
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
  }, [tutorType, effectiveTopic, setMessages]);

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

      const completionMsg: Message = {
        role: 'assistant',
        content: `🎉 **Excellent Work!**\n\nYou've mastered **${effectiveTopic}** with a score of **${score}%**!\n\n**You're now ready for:**\n${topics.map((t, i) => `${i + 1}. ${t}`).join('\n')}\n\n✨ This conversation is now complete.`,
        timestamp: new Date().toISOString()
      };
      setMessages(prev => [...prev, completionMsg]);

      await supabase
        .from('teaching_sessions')
        .update({ completed_at: new Date().toISOString(), is_active: false })
        .eq('id', conversationId);

      toast.success(`🎉 Congratulations! You've mastered ${effectiveTopic}!`);
    } else {
      setLastTestScore(score);
      const failedMsg: Message = {
        role: 'assistant',
        content: `📚 **Let's Review Together!**\n\nYou scored **${score}%**. You need 70% to master this topic.\n\n💡 Don't worry! I'll re-teach these concepts step-by-step.`,
        timestamp: new Date().toISOString()
      };
      setMessages(prev => [...prev, failedMsg]);
      toast.info('Let\'s review the concepts you missed!');
    }
  }, [effectiveTopic, conversationId, setMessages, setLastTestScore]);

  const resetMasteryState = useCallback(() => {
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
    showMasteryTestButton, setShowMasteryTestButton,
    masteryTestTopic, setMasteryTestTopic,
    startingMasteryTest,
    showMasteryTestInterface, setShowMasteryTestInterface,
    masteryTestSessionId, masteryQuestions,
    testCompleted, suggestedTopics,
    incorrectQuestions, setIncorrectQuestions,
    isReteaching, setIsReteaching,
    waitingForComprehension, setWaitingForComprehension,
    reteachingMessageCount, setReteachingMessageCount,
    showComprehensionButtons, setShowComprehensionButtons,
    testGenerationStep,
    handleStartMasteryTest,
    handleMasteryTestComplete,
    resetMasteryState,
    effectiveTopic,
  };
}

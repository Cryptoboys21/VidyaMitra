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
  onLoadingChange: (loading: boolean) => void;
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
  onLoadingChange,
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

  // Check tutor response for mastery trigger and strip marker
  const handleMasteryTrigger = useCallback((tutorResponse: string) => {
    const match = tutorResponse.match(/\[TRIGGER_MASTERY_TEST:([^\]]+)\]/);
    if (match) {
      setMasteryTestTopic(match[1]);
      setShowComprehensionButtons(true);
      return tutorResponse.replace(/\[TRIGGER_MASTERY_TEST:[^\]]+\]/, '').trim();
    }
    return tutorResponse;
  }, []);

  // Handle comprehension check during reteaching flow
  // Returns action type so the caller can decide what to do next
  const handleComprehensionResponse = useCallback((messageToSend: string, messagesLength: number): 
    'show_test_button' | 'continue_teaching' | 'ask_clarity' | 'not_waiting' => {
    if (!waitingForComprehension) return 'not_waiting';

    const lower = messageToSend.toLowerCase();
    const affirmativeKeywords = ['yes', 'understand', 'got it', 'clear', 'ready', 'makes sense',
      'i get it', "let's test", 'test me', 'ready to test', 'try again',
      'समझ गया', 'समझ गयी', 'ठीक है', 'हाँ', 'तयार हूँ'];
    const negativeKeywords = ['no', 'confused', "don't understand", "didn't get", 'not clear',
      'explain again', 'still confused', 'need help', 'not ready',
      'नहीं समझा', 'समझ नहीं आया', 'फिर से समझाओ'];

    const isAffirmative = affirmativeKeywords.some(k => lower.includes(k));
    const isNegative = negativeKeywords.some(k => lower.includes(k));

    if (isAffirmative && reteachingMessageCount >= 1) {
      setWaitingForComprehension(false);
      setIsReteaching(false);
      setReteachingMessageCount(0);

      onMessagesUpdate(prev => [...prev,
        { role: 'user', content: messageToSend, timestamp: new Date().toISOString() },
        {
          role: 'assistant',
          content: `✅ **Great! I can see you're ready.**\n\nYou've worked hard to understand these concepts. Click the "Start Mastery Test" button below when you're ready to prove your mastery of **${effectiveTopic}**!\n\n💪 You've got this!`,
          timestamp: new Date().toISOString()
        }
      ]);
      setShowMasteryTestButton(true);
      toast.success('Ready to test! Click the button below when you\'re prepared.');
      return 'show_test_button';
    }
    
    if (isNegative || reteachingMessageCount < 1) {
      setReteachingMessageCount(prev => prev + 1);
      return 'continue_teaching';
    }

    // Ambiguous
    onMessagesUpdate(prev => [...prev,
      { role: 'user', content: messageToSend, timestamp: new Date().toISOString() },
      {
        role: 'assistant',
        content: `I want to make sure you're truly ready! 🤔\n\n**Do you feel confident you understand the concepts we just reviewed?**\n\nRespond with:\n- "Yes, I'm ready to test" if you understand\n- "No, please explain more" if you need help\n\nTake your time - mastery is more important than speed! 📚`,
        timestamp: new Date().toISOString()
      }
    ]);
    return 'ask_clarity';
  }, [waitingForComprehension, reteachingMessageCount, effectiveTopic, onMessagesUpdate]);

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

        // Extract detailed error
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
              content: `❌ **Test Generation Failed**\n\n${
                errorMessage.includes('429') || errorMessage.includes('Rate limit')
                  ? 'Too many requests. Please wait 1 minute and try again.'
                  : errorMessage.includes('401') || errorMessage.includes('Unauthorized')
                  ? 'Session expired. Please refresh the page.'
                  : errorMessage.includes('402') || errorMessage.includes('quota')
                  ? 'AI service quota exceeded. Please contact support.'
                  : 'Maximum test attempts reached. Please try a different topic.'
              }\n\n💡 You can continue asking questions in the meantime.`,
              timestamp: new Date().toISOString()
            }];
          });
          toast.error('Failed to generate test. See message above.');
          return;
        }

        if (error) throw new Error(errorMessage || error.message);

        const sessionId = data?.testSessionId;
        const questions = Array.isArray(data?.questions) ? data.questions : [];
        if (!sessionId || questions.length === 0) {
          throw new Error('Test generation returned incomplete data. Please try again.');
        }

        // SUCCESS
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
              content: `❌ **Test Generation Failed**\n\n${error.message}\n\n💡 Click "Take Mastery Test" to try again, or continue learning with more questions.`,
              timestamp: new Date().toISOString()
            }];
          });
          toast.error('Failed to generate test. See message above.');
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
        content: `🎉 **Excellent Work!**\n\nYou've mastered **${effectiveTopic}** with a score of **${score}%**!\n\n**You're now ready for:**\n${topics.map((t, i) => `${i + 1}. ${t}`).join('\n')}\n\n✨ This conversation is now complete. Click a topic above to start a new learning session!`,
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
        content: `📚 **Let's Review Together!**\n\nYou scored **${score}%**. You need 70% to master this topic.\n\n💡 Don't worry! I'll re-teach these concepts step-by-step. Let's strengthen your understanding...`,
        timestamp: new Date().toISOString()
      }]);
      toast.info("Let's review the concepts you missed together!");

      // Auto-trigger reteaching after delay
      setTimeout(() => {
        startReteachingInternal();
      }, 2000);
    }
  }, [effectiveTopic, conversationId, onMessagesUpdate]);

  const startReteachingInternal = useCallback(async () => {
    if (incorrectQuestions.length === 0) {
      toast.error('No incorrect questions found for review');
      return;
    }

    setIsReteaching(true);
    onLoadingChange(true);
    setReteachingMessageCount(0);

    try {
      const reteachingContext = incorrectQuestions.map((q, i) =>
        `**Question ${i + 1}:**\n${q.questionText}\n\n**My Answer:** ${q.studentAnswer}\n\n**Feedback:** ${q.aiFeedback}\n\n---`
      ).join('\n\n');

      const reteachPrompt = `I just completed a mastery test on "${effectiveTopic}" and scored ${lastTestScore}%. I got ${incorrectQuestions.length} question${incorrectQuestions.length > 1 ? 's' : ''} wrong.

Here are the questions I answered incorrectly:

${reteachingContext}

Please help me understand these concepts better. For each incorrect answer:
1. Explain why my answer was wrong
2. Teach me the correct concept clearly
3. Show me an example
4. Give me tips to remember this

After you finish re-teaching, I want to try the mastery test again on this same topic: "${effectiveTopic}"`;

      onMessagesUpdate(prev => [...prev, {
        role: 'user',
        content: '🔄 *Starting focused review on areas that need improvement...*',
        timestamp: new Date().toISOString()
      }]);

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
          content: `\n\n---\n\n🤔 **Comprehension Check**\n\nBefore you retry the test, I want to make sure you truly understand these concepts.\n\n**Please tell me:**\n- Do these explanations make sense now?\n- Can you explain back to me what you learned?\n- Do you feel ready to test again, or do you need me to clarify anything?\n\n💡 *Take your time - understanding is more important than rushing!*`,
          timestamp: new Date().toISOString()
        }]);
      }, 1500);

      toast.info('Review complete! Let me know if you understand or need more help.');
    } catch (error: any) {
      if (error.message?.includes('429')) {
        toast.error('Too many requests. Please wait a moment before requesting review.');
      } else if (error.message?.includes('402')) {
        toast.error('AI service quota exceeded. Please contact support.');
      } else {
        toast.error('Failed to start review. You can ask questions about the concepts you missed.');
      }
      setWaitingForComprehension(false);
      setIsReteaching(false);
    } finally {
      onLoadingChange(false);
    }
  }, [incorrectQuestions, lastTestScore, effectiveTopic, tutorType, questionId, conversationId, academicLevel, currentLanguage, onMessagesUpdate, onLoadingChange]);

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
    handleComprehensionResponse,
    resetAll,
    setShowComprehensionButtons,
    setIncorrectQuestions,
    setShowMasteryTestButton,
    setShowMasteryTestInterface,
    setReteachingMessageCount,
  };
}

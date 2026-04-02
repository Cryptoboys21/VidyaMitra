import { useState, useRef, useEffect, useCallback } from "react";
import { createPortal } from "react-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Send, Loader2, MessageCircle, ThumbsUp, HelpCircle, Lightbulb, Save, Globe, Mic, MicOff, CheckSquare, Award, ArrowRight } from "lucide-react";
import { VoiceRecorder } from "./VoiceRecorder";
import { AudioPlayer } from "./AudioPlayer";
import { WhisperTranscription } from "./WhisperTranscription";
import { Badge } from "@/components/ui/badge";
import RealWorldExamples from "./RealWorldExamples";
import TutorMessage from "./TutorMessage";
import LiveProgressIndicator from "./LiveProgressIndicator";
import MasteryTestInterface from "./MasteryTestInterface";
import MathKeyboard from "./MathKeyboard";
import { useSessionTimer } from "@/hooks/useSessionTimer";
import { useLiveProgress } from "@/hooks/useLiveProgress";
import { useSessionAutoSave } from "@/hooks/useSessionAutoSave";
import { useDNASessionTracking } from "@/hooks/useDNASessionTracking";
import { useAchievements } from "./AchievementToast";
import { useLanguage } from "@/contexts/LanguageContext";
import { useTranslation } from "@/hooks/useTranslation";
import { tutorRequiresMathKeyboard } from "@/lib/mathSubjects";
import { mapTutorTypeToSubject } from "@/lib/subjectNameMapping";
import 'katex/dist/katex.min.css';

interface TutorChatProps {
  questionId: string;
  tutorType: string;
  tutorName: string;
  topic: string;
  academicLevel: string;
  studentName?: string;
  onClose: () => void;
  onMessageSent?: () => void;
}

interface Message {
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
}

const QUICK_REPLIES = [
  { icon: HelpCircle, text: "Explain again", message: "Can you explain that differently? I'm still confused." },
  { icon: Lightbulb, text: "Show example", message: "Can you show me a practical example?" },
  { icon: CheckSquare, text: "Practice problem", message: "Give me a practice problem to solve." },
  { icon: Globe, text: "Real-life use", message: "How is this useful in real life?" },
  { icon: MessageCircle, text: "I'm stuck", message: "I'm stuck and need help understanding this step by step." },
];

export default function TutorChat({ questionId, tutorType, tutorName, topic, academicLevel, studentName, onClose, onMessageSent }: TutorChatProps) {
  const { currentLanguage } = useLanguage();
  const { t } = useTranslation();
  const [messages, setMessages] = useState<Message[]>([]);
  const [userInput, setUserInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [studentId, setStudentId] = useState<string>('');
  const [voiceMode, setVoiceMode] = useState(false);
  const [isProcessingVoice, setIsProcessingVoice] = useState(false);
  const [transcribingAudioBlob, setTranscribingAudioBlob] = useState<Blob | null>(null);
  const [showMasteryTestButton, setShowMasteryTestButton] = useState(false);
  const [masteryTestTopic, setMasteryTestTopic] = useState('');
  const [startingMasteryTest, setStartingMasteryTest] = useState(false);
  const [isInitializingTeaching, setIsInitializingTeaching] = useState(false);
  
  // Mastery test states - using MasteryTestInterface component
  const [showMasteryTestInterface, setShowMasteryTestInterface] = useState(false);
  const [masteryTestSessionId, setMasteryTestSessionId] = useState<string | null>(null);
  const [masteryQuestions, setMasteryQuestions] = useState<any[]>([]);
  const [testCompleted, setTestCompleted] = useState(false);
  const [suggestedTopics, setSuggestedTopics] = useState<string[]>([]);
  const [incorrectQuestions, setIncorrectQuestions] = useState<any[]>([]);
  const [isReteaching, setIsReteaching] = useState(false);
  const [lastTestScore, setLastTestScore] = useState<number>(0); // Track last test score for reteaching
  const [waitingForComprehension, setWaitingForComprehension] = useState(false);
  const [reteachingMessageCount, setReteachingMessageCount] = useState(0);
  const [showComprehensionButtons, setShowComprehensionButtons] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const timerStartedRef = useRef(false);
  const autoTeachingTriggeredRef = useRef(false);

  // Get language metadata for display
  const languages = [
    { code: 'English', name: 'English', flag: '🇬🇧' },
    { code: 'Hindi', name: 'हिन्दी', flag: '🇮🇳' },
    { code: 'Marathi', name: 'मराठी', flag: '🇮🇳' },
    { code: 'Tamil', name: 'தமிழ்', flag: '🇮🇳' },
    { code: 'Telugu', name: 'తెలుగు', flag: '🇮🇳' },
    { code: 'Bengali', name: 'বাংলা', flag: '🇮🇳' },
    { code: 'Gujarati', name: 'ગુજરાતી', flag: '🇮🇳' },
    { code: 'Kannada', name: 'ಕನ್ನಡ', flag: '🇮🇳' },
    { code: 'Malayalam', name: 'മലയാളം', flag: '🇮🇳' },
    { code: 'Punjabi', name: 'ਪੰਜਾਬੀ', flag: '🇮🇳' },
    { code: 'Spanish', name: 'Español', flag: '🇪🇸' },
    { code: 'French', name: 'Français', flag: '🇫🇷' },
    { code: 'German', name: 'Deutsch', flag: '🇩🇪' },
    { code: 'Chinese', name: '中文', flag: '🇨🇳' },
    { code: 'Arabic', name: 'العربية', flag: '🇸🇦' },
  ];
  const currentLangData = languages.find(l => l.code === currentLanguage) || languages[0];

  // Session timer hook
  const sessionTimer = useSessionTimer({
    sessionId: conversationId,
    subject: tutorType,
    topic: topic,
  });

  // Live progress hook
  const liveProgress = useLiveProgress(studentId, tutorType);

  // 🧬 DNA Session Tracking hook - automatically tracks session start/end
  const dnaTracking = useDNASessionTracking({
    enabled: !!studentId,
    sessionId: conversationId,
    eventSource: 'tutor_chat',
    subject: tutorType.replace('tutor-', '').replace(/-/g, ' '),
    topic: topic,
    academicLevel: academicLevel
  });

  // Auto-save hook
  const autoSave = useSessionAutoSave({
    enabled: !!conversationId,
    sessionState: {
      questionId,
      conversationId,
      messages,
      hintsRevealed: 0,
      lastActivity: new Date().toISOString(),
    },
    onRestore: (state) => {
      setMessages(state.messages);
      toast.success('Session restored from last save');
    },
  });

  // Achievement tracking
  const efficiency = liveProgress.progress.questionsAsked > 0 
    ? ((liveProgress.progress.questionsAsked - liveProgress.progress.hintsUsed) / liveProgress.progress.questionsAsked) * 100 
    : 100;
    
  useAchievements({
    questionsAsked: liveProgress.progress.questionsAsked,
    conceptsLearned: liveProgress.progress.conceptsLearned.length,
    timeSpentMinutes: sessionTimer.elapsedMinutes,
    efficiency,
  });

  const loadConversation = useCallback(async () => {
    try {
      const { data, error } = await supabase
        .from('teaching_sessions')
        .select('*')
        .eq('question_id', questionId)
        .eq('is_active', true)
        .maybeSingle();

      if (error && error.code !== 'PGRST116') throw error;

      if (data) {
        setConversationId(data.id);
        const parsedMessages = (data.messages as unknown as Message[]) || [];
        setMessages(parsedMessages);
      } else {
        // NEW: Show personalized loading message instead of generic one
        setMessages([{
          role: 'assistant',
          content: `👋 Preparing your lesson on **${topic}**...\n\n_Your tutor is getting ready to teach you!_`,
          timestamp: new Date().toISOString()
        }]);
        
        // Set flag to auto-start teaching
        setIsInitializingTeaching(true);
      }

    } catch (error: any) {
      console.error('Error loading conversation:', error);
      
      if (error.message?.includes('network') || error.message?.includes('fetch')) {
        toast.error("Network error loading conversation. Please check your connection.");
      } else if (error.message?.includes('authenticated')) {
        toast.error("Session expired. Please log in again.");
      } else {
        toast.error("Failed to load conversation history. Starting fresh session.");
      }
    }
  }, [questionId, topic]);

  useEffect(() => {
    // Get student ID and load conversation
    const init = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (session?.user) {
        setStudentId(session.user.id);
      }
      loadConversation();
    };
    init();
  }, [loadConversation]);

  // NEW: Auto-trigger teaching when initialization flag is set
  useEffect(() => {
    if (isInitializingTeaching && studentId && !loading && !autoTeachingTriggeredRef.current) {
      autoTeachingTriggeredRef.current = true;
      
      const autoStartTeaching = async () => {
        // Build auto-teaching request with student name
        const teachRequest = studentName 
          ? `START_TEACHING_TOPIC: ${topic} | STUDENT_NAME: ${studentName}`
          : `START_TEACHING_TOPIC: ${topic}`;
        
        await sendMessage(teachRequest);
        setIsInitializingTeaching(false);
      };
      
      // Small delay to ensure UI is ready
      const timer = setTimeout(autoStartTeaching, 500);
      return () => clearTimeout(timer);
    }
  }, [isInitializingTeaching, studentId, loading, topic, studentName]);

  useEffect(() => {
    // Auto-scroll to bottom when new messages arrive
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  // Start timer when conversation starts (only once)
  useEffect(() => {
    if (conversationId && !timerStartedRef.current) {
      console.log('[TutorChat] Starting session timer');
      sessionTimer.start();
      timerStartedRef.current = true;
    }
  }, [conversationId, sessionTimer.start]);

  // IMPORTANT: Do NOT mark sessions completed on component unmount.
  // In React 18 dev/preview, StrictMode can mount/unmount components twice,
  // which was prematurely completing sessions and could cause the UI to disappear.
  // We only complete/close a session when the user explicitly clicks "Close".
  useEffect(() => {
    return () => {
      // no-op
    };
  }, []);

  const handleVoiceRecording = async (audioBlob: Blob, mimeType: string) => {
    console.log('[TutorChat] Voice recording received, starting transcription...');
    setIsProcessingVoice(true);
    setTranscribingAudioBlob(audioBlob);
  };

  const handleTranscriptComplete = async (transcribedText: string) => {
    console.log('[TutorChat] Transcription complete:', transcribedText);
    setTranscribingAudioBlob(null);
    
    try {
      // Add user message with transcribed text
      const newUserMsg: Message = {
        role: 'user',
        content: `🎤 "${transcribedText}"`,
        timestamp: new Date().toISOString()
      };
      setMessages(prev => [...prev, newUserMsg]);

      // Send transcribed text to tutor (using existing text-based function)
      await sendMessage(transcribedText);

    } catch (error: any) {
      console.error('Error sending transcribed message:', error);
      
      if (error.message?.includes('429')) {
        toast.error('Too many requests. Please wait before sending another message.');
      } else if (error.message?.includes('402')) {
        toast.error('AI service quota exceeded. Please contact support.');
      } else if (error.message?.includes('network')) {
        toast.error('Network error. Your voice message was not sent. Please try again.');
      } else {
        toast.error('Failed to send voice message. Please try text input instead.');
      }
    } finally {
      setIsProcessingVoice(false);
    }
  };

  const handleTranscriptError = (errorMessage: string) => {
    console.error('[TutorChat] Transcription error:', errorMessage);
    setTranscribingAudioBlob(null);
    setIsProcessingVoice(false);
    toast.error(errorMessage);
  };

  const sendMessage = async (messageOverride?: string) => {
    const messageToSend = messageOverride || userInput.trim();
    if (!messageToSend || loading) return;

    // Clear input and hide comprehension buttons
    if (!messageOverride) {
      setUserInput('');
    }
    setShowComprehensionButtons(false);
    onMessageSent?.();
    
    let activeConversationId = conversationId; // Track the active conversation ID
    
    // CONVERSATION AUTO-CONTINUATION: Archive old messages and start new conversation when approaching limit
    if (messages.length >= 180 && !loading) {
      try {
        setLoading(true);
        
        // Archive first 100 messages in current conversation
        const messagesToArchive = messages.slice(0, 100);
        const remainingMessages = messages.slice(100);
        
        // Update current conversation with archived messages
        await supabase
          .from('teaching_sessions')
          .update({ 
            archived_messages: messagesToArchive as any,
            is_active: false 
          })
          .eq('id', conversationId);
        
        // Get current conversation part number
        const { data: currentSession } = await supabase
          .from('teaching_sessions')
          .select('conversation_part')
          .eq('id', conversationId)
          .single();
        
        const nextPart = (currentSession?.conversation_part || 1) + 1;
        
        // Create new linked conversation
        const { data: newSession, error: newSessionError } = await supabase
          .from('teaching_sessions')
          .insert({
            student_id: studentId,
            subject: tutorType,
            topic: topic || 'Continued Discussion',
            tutor_type: tutorType,
            academic_level: academicLevel,
            session_type: 'continuation',
            messages: [],
            parent_conversation_id: conversationId,
            conversation_part: nextPart,
            is_active: true,
            started_at: new Date().toISOString()
          })
          .select()
          .single();
        
        if (newSessionError) throw newSessionError;
        
        // Create transition message
        const transitionMsg: Message = {
          role: 'assistant',
          content: `📚 **Conversation Continued (Part ${nextPart})**\n\nWe've had a great discussion so far! I've saved our earlier conversation and we're starting a fresh thread to keep things running smoothly.\n\nI remember everything we discussed, so let's continue where we left off! What would you like to explore next?`,
          timestamp: new Date().toISOString()
        };
        
        // Update state with new conversation
        setConversationId(newSession.id);
        activeConversationId = newSession.id; // Use new ID for this message
        setMessages([transitionMsg]);
        
        toast.success(`Conversation continued! (Part ${nextPart})`, { duration: 3000 });
        setLoading(false);
        
      } catch (error) {
        console.error('Error creating continuation conversation:', error);
        toast.error('Failed to continue conversation. Please start a new session.');
        setLoading(false);
        return;
      }
    }
    
    // Soft warning at 150 messages
    if (messages.length >= 150 && messages.length < 180) {
      toast.info(
        "This conversation will automatically continue soon to maintain optimal performance.",
        { duration: 4000 }
      );
    }
    
    // COMPREHENSION CHECK: If we're waiting for student understanding confirmation
    if (waitingForComprehension) {
      const lowerMsg = messageToSend.toLowerCase();
      
      // Check for affirmative responses (understanding confirmed)
      const affirmativeKeywords = ['yes', 'understand', 'got it', 'clear', 'ready', 'makes sense', 
                                   'i get it', "let's test", 'test me', 'ready to test', 'try again',
                                   'समझ गया', 'समझ गयी', 'ठीक है', 'हाँ', 'तयार हूँ'];
      const isAffirmative = affirmativeKeywords.some(keyword => lowerMsg.includes(keyword));
      
      // Check for negative responses (still confused)
      const negativeKeywords = ['no', 'confused', "don't understand", "didn't get", 'not clear', 
                                'explain again', 'still confused', 'need help', 'not ready',
                                'नहीं समझा', 'समझ नहीं आया', 'फिर से समझाओ'];
      const isNegative = negativeKeywords.some(keyword => lowerMsg.includes(keyword));
      
      // Require at least 1 exchange during re-teaching before allowing test
      if (isAffirmative && reteachingMessageCount >= 1) {
        // Student confirmed understanding after engaging with content
        setWaitingForComprehension(false);
        setIsReteaching(false);
        setReteachingMessageCount(0);
        
        // Add confirmation message
        const confirmMsg: Message = {
          role: 'user',
          content: messageToSend,
          timestamp: new Date().toISOString()
        };
        setMessages(prev => [...prev, confirmMsg]);
        
        // Show success message and test button
        const readyMsg: Message = {
          role: 'assistant',
          content: `✅ **Great! I can see you're ready.**\n\nYou've worked hard to understand these concepts. Click the "Start Mastery Test" button below when you're ready to prove your mastery of **${masteryTestTopic || topic}**!\n\n💪 You've got this!`,
          timestamp: new Date().toISOString()
        };
        setMessages(prev => [...prev, readyMsg]);
        setShowMasteryTestButton(true);
        
        toast.success('Ready to test! Click the button below when you\'re prepared.');
        return;
        
      } else if (isNegative || reteachingMessageCount < 1) {
        // Student still confused OR hasn't engaged enough - continue teaching
        setReteachingMessageCount(prev => prev + 1);
        // Fall through to normal message handling to continue conversation
      } else {
        // Ambiguous response - ask for clarity
        const clarifyMsg: Message = {
          role: 'user',
          content: messageToSend,
          timestamp: new Date().toISOString()
        };
        setMessages(prev => [...prev, clarifyMsg]);
        
        const askAgainMsg: Message = {
          role: 'assistant',
          content: `I want to make sure you're truly ready! 🤔\n\n**Do you feel confident you understand the concepts we just reviewed?**\n\nRespond with:\n- "Yes, I'm ready to test" if you understand\n- "No, please explain more" if you need help\n\nTake your time - mastery is more important than speed! 📚`,
          timestamp: new Date().toISOString()
        };
        setMessages(prev => [...prev, askAgainMsg]);
        return;
      }
    }
    
    setLoading(true);

    // Call the subject-specific tutor function directly
    const tutorFunctionName = tutorType; // Already has correct format like "tutor-chemistry"

    try {
      // Optimistically add user message to UI (if not already added by comprehension check)
      if (!waitingForComprehension) {
        const newUserMsg: Message = {
          role: 'user',
          content: messageToSend,
          timestamp: new Date().toISOString()
        };
        setMessages(prev => [...prev, newUserMsg]);
      } else {
        // We're in re-teaching mode, increment counter
        setReteachingMessageCount(prev => prev + 1);
      }
      
      const { data, error } = await supabase.functions.invoke(tutorFunctionName, {
        body: {
          questionId,
          conversationId: activeConversationId,
          userMessage: messageToSend,
          questionText: messageToSend, // For backward compatibility
          topic,
          academicLevel,
          language: currentLanguage,
          imageUrl: null // Explicitly null for follow-ups
        }
      });

      if (error) {
        console.error('Edge function error:', {
          error: error.message,
          tutorFunction: tutorFunctionName,
          conversationId: activeConversationId,
          questionId
        });
        
        // Provide specific error messages based on error type
        let errorMessage = 'Failed to send message. Please try again.';
        
        if (error.message?.includes('rate limit') || error.message?.includes('429')) {
          errorMessage = 'Too many requests. Please wait a moment and try again.';
        } else if (error.message?.includes('quota') || error.message?.includes('limit exceeded')) {
          errorMessage = 'Daily question limit reached. Please upgrade your plan or try tomorrow.';
        } else if (error.message?.includes('network') || error.message?.includes('fetch')) {
          errorMessage = 'Network error. Please check your connection and try again.';
        } else if (error.message?.includes('timeout')) {
          errorMessage = 'Request timed out. Please try again.';
        } else if (error.message?.includes('unauthorized') || error.message?.includes('401')) {
          errorMessage = 'Session expired. Please refresh the page and log in again.';
        }
        
        throw new Error(errorMessage);
      }

      // Check if response contains mastery test trigger
      const masteryTriggerMatch = data.tutorResponse.match(/\[TRIGGER_MASTERY_TEST:([^\]]+)\]/);
      if (masteryTriggerMatch) {
        const testTopic = masteryTriggerMatch[1];
        setMasteryTestTopic(testTopic);
        setShowComprehensionButtons(true); // Show interactive buttons instead
        
        // Remove the trigger marker from the display
        data.tutorResponse = data.tutorResponse.replace(/\[TRIGGER_MASTERY_TEST:[^\]]+\]/, '').trim();
      }

      // Add tutor response to messages
      const tutorMsg: Message = {
        role: 'assistant',
        content: data.tutorResponse,
        timestamp: new Date().toISOString()
      };
      setMessages(prev => [...prev, tutorMsg]);

      if (!activeConversationId) {
        setConversationId(data.conversationId);
      }

      // ANALYTICS FIX: Detect if this is an auto-teaching start message (NOT a real student question)
      const isAutoTeachingMessage = messageToSend.startsWith('START_TEACHING_TOPIC:');
      const lowerMessage = messageToSend.toLowerCase();
      
      // Only track analytics for REAL student messages (not auto-teaching prompts)
      if (!isAutoTeachingMessage) {
        // Update live progress (UI state only)
        liveProgress.incrementQuestions();

        // Check if user is asking for hints
        const isHintRequest = lowerMessage.includes('hint') || 
                              lowerMessage.includes('help me understand') ||
                              lowerMessage.includes('give me a clue') ||
                              lowerMessage.includes('i don\'t understand') ||
                              lowerMessage.includes('explain again');
        
        const hintsForThisMessage = isHintRequest ? 1 : 0;
        if (isHintRequest) {
          liveProgress.incrementHints();
        }

        // Track the actual question in the database
        try {
          await supabase.functions.invoke('track-student-activity', {
            body: {
              question_id: data.conversationId || activeConversationId,
              subject: mapTutorTypeToSubject(tutorType),
              topic: topic,
              hints_used: hintsForThisMessage,
              time_spent_minutes: 0,  // Time is tracked by the timer hook
              concepts: [],
              is_time_sync: false  // This IS a real question
            }
          });
        } catch (trackError) {
          console.error('Error tracking question activity:', trackError);
          // Don't throw - tracking failure shouldn't break the chat
        }
        
        // 🧬 DNA: Track question asked with cognitive preferences (only for real questions)
        dnaTracking.trackQuestionAsked({
          messageCount: messages.length + 2, // +2 for user msg and tutor response
          prefersVisual: lowerMessage.includes('diagram') || lowerMessage.includes('draw') || lowerMessage.includes('show me'),
          prefersExample: lowerMessage.includes('example') || lowerMessage.includes('for instance'),
          prefersStepByStep: lowerMessage.includes('step by step') || lowerMessage.includes('step-by-step'),
          hasImage: false
        });
      } else {
        console.log('[TutorChat] Skipping analytics for auto-teaching message');
      }

    } catch (error: any) {
      console.error('Error sending message:', {
        error: error.message,
        tutorFunction: tutorFunctionName,
        conversationId: activeConversationId,
        questionId
      });
      
      // User-friendly error messages
      if (error.message?.includes('conversation session') || error.message?.includes('not found')) {
        toast.error('Session expired. Please start a new conversation.');
      } else if (error.message?.includes('Rate limit') || error.message?.includes('429')) {
        toast.error('Too many requests. Please wait a moment.');
      } else if (error.message?.includes('Unauthorized')) {
        toast.error('Please log in again to continue.');
      } else {
        toast.error('Failed to send message. Please try again.');
      }
      
      // DON'T remove message on error - just show error toast and restore input
      // Keep the chat history intact to prevent blank screen
      toast.error('Failed to send message. Please try again.');
      if (!messageOverride) {
        setUserInput(messageToSend); // Restore user input only if not quick reply
      }
    } finally {
      setLoading(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  // Track last test generation time for rate limit pre-check
  const lastTestGenerationRef = useRef<number | null>(null);
  const [testGenerationStep, setTestGenerationStep] = useState<string>('');

  const handleStartMasteryTest = async () => {
    console.log('[MasteryTest] handleStartMasteryTest clicked');
    
    // Rate limit pre-check (60 second cooldown between test generation attempts)
    const now = Date.now();
    if (lastTestGenerationRef.current) {
      const timeSinceLastAttempt = now - lastTestGenerationRef.current;
      const cooldownMs = 60000; // 1 minute
      
      if (timeSinceLastAttempt < cooldownMs) {
        const secondsRemaining = Math.ceil((cooldownMs - timeSinceLastAttempt) / 1000);
        toast.warning(`Please wait ${secondsRemaining} seconds before generating a new test.`);
        return;
      }
    }
    
    lastTestGenerationRef.current = now;
    
    // FIXED: Only set loading state - do NOT set showMasteryTestInterface yet
    // This keeps the chat visible with a loading indicator
    setStartingMasteryTest(true);
    setTestGenerationStep('Preparing your test...');
    setShowComprehensionButtons(false);
    setWaitingForComprehension(false);
    
    // Add a loading message to chat so user sees feedback
    const loadingMsg: Message = {
      role: 'assistant',
      content: `📝 **Generating your mastery test...**\n\nPreparing 5 questions on **${masteryTestTopic || topic}**. This may take a few seconds.`,
      timestamp: new Date().toISOString()
    };
    setMessages(prev => [...prev, loadingMsg]);
    
    let attempts = 0;
    const maxAttempts = 2;
    
    while (attempts < maxAttempts) {
      try {
        attempts++;
        setTestGenerationStep(attempts === 1 ? 'Generating questions...' : 'Retrying question generation...');
        console.log(`[MasteryTest] Attempt ${attempts} - calling generate-mastery-test`);
        
        // Normalize subject - strip "tutor-" prefix for consistency
        const normalizedSubject = tutorType.startsWith('tutor-') 
          ? tutorType.replace('tutor-', '').replace(/-/g, ' ')
          : tutorType;
        
        const { data, error } = await supabase.functions.invoke('generate-mastery-test', {
          body: {
            subject: normalizedSubject,
            topic: masteryTestTopic || topic,
            // Fresh session is always created - no regenerate flag needed
          }
        });

        console.log('[MasteryTest] Response received:', { data: !!data, error: !!error });

        // IMPROVED ERROR EXTRACTION: Get detailed error from FunctionsHttpError context
        let errorMessage = error?.message || '';
        if (error?.context) {
          try {
            if (typeof error.context.body === 'string') {
              const errorBody = JSON.parse(error.context.body);
              errorMessage = errorBody.error || errorMessage;
            } else if (error.context.body?.error) {
              errorMessage = error.context.body.error;
            }
          } catch (e) {
            console.log('[MasteryTest] Could not parse error context:', e);
          }
        }

        // Check for non-retryable errors - exit immediately
        const isNonRetryable = 
          errorMessage.includes('429') || 
          errorMessage.includes('Rate limit') ||
          errorMessage.includes('401') ||
          errorMessage.includes('Unauthorized') ||
          errorMessage.includes('402') ||
          errorMessage.includes('quota') ||
          errorMessage.includes('Maximum regeneration');
          
        if (isNonRetryable) {
          console.log('[MasteryTest] Non-retryable error:', errorMessage);
          setStartingMasteryTest(false);
          setTestGenerationStep('');
          
          // Remove the loading message and add error message
          setMessages(prev => {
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

        // HARD VALIDATION: prevent blank screens due to missing payload
        const sessionId = data?.testSessionId;
        const questions = Array.isArray(data?.questions) ? data.questions : [];

        console.log('[MasteryTest] Validation:', { sessionId: !!sessionId, questionsCount: questions.length });

        if (!sessionId) {
          throw new Error('Test generation succeeded but no test session was returned. Please try again.');
        }

        if (questions.length === 0) {
          throw new Error('Test generation succeeded but no questions were returned. Please try again.');
        }

        // SUCCESS: Now we can show the test interface
        console.log('[MasteryTest] SUCCESS - showing test interface');
        
        // Remove loading message
        setMessages(prev => prev.filter(m => !m.content.includes('Generating your mastery test')));
        
        // Set test data FIRST, then show interface
        setMasteryTestSessionId(sessionId);
        setMasteryQuestions(questions);
        setShowMasteryTestInterface(true); // Only set true AFTER we have valid data
        setShowMasteryTestButton(false);
        setStartingMasteryTest(false);
        setTestGenerationStep('');
        return; // Success, exit the loop
        
      } catch (error: any) {
        console.error(`[MasteryTest] Attempt ${attempts} failed:`, error);
        
        if (attempts >= maxAttempts) {
          setStartingMasteryTest(false);
          setTestGenerationStep('');
          
          const errorMsg = error.message || 'Unknown error';
          
          // Remove loading message and add error message
          setMessages(prev => {
            const filtered = prev.filter(m => !m.content.includes('Generating your mastery test'));
            return [...filtered, {
              role: 'assistant' as const,
              content: `❌ **Test Generation Failed**\n\n${errorMsg}\n\n💡 Click "Take Mastery Test" to try again, or continue learning with more questions.`,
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
  };

  // Handle mastery test completion from MasteryTestInterface
  const handleMasteryTestComplete = async (score: number, passed: boolean) => {
    setShowMasteryTestInterface(false);
    
    if (passed) {
      setTestCompleted(true);
      const topics = [
        `Advanced ${masteryTestTopic || topic}`,
        `Applications of ${masteryTestTopic || topic}`,
        `Problem Solving in ${masteryTestTopic || topic}`
      ];
      setSuggestedTopics(topics);
      
      const completionMsg: Message = {
        role: 'assistant',
        content: `🎉 **Excellent Work!**\n\nYou've mastered **${masteryTestTopic || topic}** with a score of **${score}%**!\n\n**You're now ready for:**\n${topics.map((t, i) => `${i + 1}. ${t}`).join('\n')}\n\n✨ This conversation is now complete. Click a topic above to start a new learning session!`,
        timestamp: new Date().toISOString()
      };
      setMessages(prev => [...prev, completionMsg]);
      
      // Update database
      await supabase
        .from('teaching_sessions')
        .update({ 
          completed_at: new Date().toISOString(),
          is_active: false 
        })
        .eq('id', conversationId);
        
      toast.success(`🎉 Congratulations! You've mastered ${masteryTestTopic || topic}!`);
    } else {
      // Student failed - store score and trigger re-teaching
      setLastTestScore(score);
      
      const failedMsg: Message = {
        role: 'assistant',
        content: `📚 **Let's Review Together!**\n\nYou scored **${score}%**. You need 70% to master this topic.\n\n💡 Don't worry! I'll re-teach these concepts step-by-step. Let's strengthen your understanding...`,
        timestamp: new Date().toISOString()
      };
      setMessages(prev => [...prev, failedMsg]);
      
      toast.info('Let\'s review the concepts you missed together!');
      
      // Trigger re-teaching
      setTimeout(() => {
        startReteaching();
      }, 2000);
    }
  };

  const startReteaching = async () => {
    if (incorrectQuestions.length === 0) {
      toast.error('No incorrect questions found for review');
      return;
    }
    
    setIsReteaching(true);
    setLoading(true);
    setReteachingMessageCount(0); // Reset counter
    
    try {
      // Build detailed re-teaching request
      const reteachingContext = incorrectQuestions.map((q, index) => 
        `**Question ${index + 1}:**\n${q.questionText}\n\n**My Answer:** ${q.studentAnswer}\n\n**Feedback:** ${q.aiFeedback}\n\n---`
      ).join('\n\n');
      
      const reteachPrompt = `I just completed a mastery test on "${masteryTestTopic || topic}" and scored ${lastTestScore}%. I got ${incorrectQuestions.length} question${incorrectQuestions.length > 1 ? 's' : ''} wrong.

Here are the questions I answered incorrectly:

${reteachingContext}

Please help me understand these concepts better. For each incorrect answer:
1. Explain why my answer was wrong
2. Teach me the correct concept clearly
3. Show me an example
4. Give me tips to remember this

After you finish re-teaching, I want to try the mastery test again on this same topic: "${masteryTestTopic || topic}"`;

      // Add system message about re-teaching
      const reteachingStartMsg: Message = {
        role: 'user',
        content: '🔄 *Starting focused review on areas that need improvement...*',
        timestamp: new Date().toISOString()
      };
      setMessages(prev => [...prev, reteachingStartMsg]);
      
      // Call tutor with re-teaching context
      const { data, error } = await supabase.functions.invoke(tutorType, {
        body: {
          questionId,
          conversationId,
          userMessage: reteachPrompt,
          questionText: reteachPrompt,
          topic: masteryTestTopic || topic,
          academicLevel,
          language: currentLanguage,
          isReteaching: true,
          previousTestScore: lastTestScore,
          incorrectCount: incorrectQuestions.length
        }
      });
      
      if (error) throw error;
      
      // Display tutor's re-teaching response
      const tutorResponse: Message = {
        role: 'assistant',
        content: data.response || 'Let me help you understand these concepts better...',
        timestamp: new Date().toISOString()
      };
      setMessages(prev => [...prev, tutorResponse]);
      
      // Clear incorrect questions (they've been processed)
      setIncorrectQuestions([]);
      
      // CRITICAL: Instead of showing test button immediately, ask for comprehension
      setWaitingForComprehension(true);
      
      // Add comprehension check message
      setTimeout(() => {
        const comprehensionMsg: Message = {
          role: 'assistant',
          content: `\n\n---\n\n🤔 **Comprehension Check**\n\nBefore you retry the test, I want to make sure you truly understand these concepts.\n\n**Please tell me:**\n- Do these explanations make sense now?\n- Can you explain back to me what you learned?\n- Do you feel ready to test again, or do you need me to clarify anything?\n\n💡 *Take your time - understanding is more important than rushing!*`,
          timestamp: new Date().toISOString()
        };
        setMessages(prev => [...prev, comprehensionMsg]);
      }, 1500);
      
      toast.info('Review complete! Let me know if you understand or need more help.');
      
    } catch (error: any) {
      console.error('Error during re-teaching:', error);
      
      if (error.message?.includes('429')) {
        toast.error('Too many requests. Please wait a moment before requesting review.');
      } else if (error.message?.includes('402')) {
        toast.error('AI service quota exceeded. Please contact support to continue learning.');
      } else if (error.message?.includes('network') || error.message?.includes('fetch')) {
        toast.error('Network error during review. Please check your connection and try again.');
      } else if (error.message?.includes('session')) {
        toast.error('Session expired. Please start a new conversation to continue learning.');
      } else {
        toast.error('Failed to start review. You can ask me questions about the concepts you missed instead.');
      }
      
      setWaitingForComprehension(false);
      setIsReteaching(false);
    } finally {
      setLoading(false);
      // Don't set isReteaching to false here - keep it true until comprehension confirmed
    }
  };

  // Handle close with state cleanup - PHASE 2 FIX: Comprehensive cleanup
  const handleCloseChat = useCallback(() => {
    // Reset ALL states that could cause issues
    setShowMasteryTestInterface(false);
    setMasteryQuestions([]);
    setMasteryTestSessionId(null);
    setShowMasteryTestButton(false);
    setShowComprehensionButtons(false);
    setWaitingForComprehension(false);
    setTestCompleted(false);
    setSuggestedTopics([]);
    setLoading(false);
    setStartingMasteryTest(false);
    setIsReteaching(false);
    
    // Stop timer
    sessionTimer.stop();
    
    // Force unmount by calling onClose with slight delay
    setTimeout(() => {
      onClose();
    }, 0);
  }, [onClose, sessionTimer]);

  return createPortal(
    <div className="fixed inset-0 z-[100] flex flex-col bg-background">
      {/* Compact Header - Full Screen Chat */}
      <div className="flex-shrink-0 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="max-w-4xl mx-auto flex items-center justify-between px-4 md:px-8 py-2.5">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-primary/10 flex items-center justify-center">
              <MessageCircle className="w-4 h-4 text-primary" />
            </div>
            <div className="min-w-0">
              <h3 className="font-semibold text-sm text-foreground truncate">{tutorName}</h3>
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <span className="truncate max-w-[120px] md:max-w-none">{topic}</span>
                <span className="hidden sm:inline">•</span>
                <span className="hidden sm:inline">{sessionTimer.formattedTime}</span>
                {autoSave.lastSaveTime && (
                  <>
                    <span className="hidden md:inline">•</span>
                    <span className="hidden md:flex items-center gap-1">
                      <Save className="w-3 h-3" />
                      Saved
                    </span>
                  </>
                )}
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {/* Compact Progress Stats */}
            {sessionTimer.isActive && (
              <div className="hidden md:flex items-center gap-3 text-xs text-muted-foreground mr-2">
                <span className="flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-green-500"></span>
                  {liveProgress.progress.conceptsLearned.length} concepts
                </span>
                <span>{liveProgress.progress.questionsAsked} Q&A</span>
              </div>
            )}
            <Button variant="outline" size="sm" onClick={handleCloseChat} className="gap-1.5">
              <span className="hidden sm:inline">Close Chat</span>
              <span className="sm:hidden">Close</span>
            </Button>
          </div>
        </div>
      </div>

      {/* Show MasteryTestInterface when test is fully ready, otherwise show chat */}
      {showMasteryTestInterface && masteryTestSessionId && masteryQuestions.length > 0 ? (
        <div className="flex-1 overflow-y-auto min-h-0 p-4">
          <MasteryTestInterface
            testSessionId={masteryTestSessionId}
            questions={masteryQuestions}
            subject={tutorType.replace('tutor-', '').replace(/-/g, ' ')}
            topic={masteryTestTopic || topic}
            onComplete={handleMasteryTestComplete}
            onClose={() => setShowMasteryTestInterface(false)}
          />
        </div>
      ) : (
        /* Scrollable Messages Area - Full Width ChatGPT Style - ALWAYS visible unless test is fully ready */
        <div className="flex-1 overflow-y-auto min-h-0" ref={scrollRef}>
          <div className="max-w-4xl mx-auto px-4 md:px-8 py-6 space-y-6">
            {messages.map((msg, idx) => (
              <div key={idx}>
                <TutorMessage
                  content={msg.content}
                  role={msg.role}
                  timestamp={msg.timestamp}
                  isNew={idx === messages.length - 1 && msg.role === 'assistant'}
                />
                {msg.role === 'assistant' && msg.content !== '[Voice message]' && voiceMode && (
                  <div className="mt-2 ml-12">
                    <AudioPlayer 
                      text={msg.content} 
                      language={currentLanguage}
                      autoPlay={idx === messages.length - 1}
                    />
                  </div>
                )}
              </div>
            ))}
            
            {/* Show loading state when preparing mastery test */}
            {showMasteryTestInterface && (!masteryTestSessionId || masteryQuestions.length === 0) && (
              <div className="flex justify-center py-8">
                <div className="bg-secondary text-secondary-foreground rounded-2xl px-6 py-5 flex flex-col items-center gap-3 shadow-sm">
                  <div className="flex gap-1.5">
                    <span className="w-2.5 h-2.5 bg-primary rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></span>
                    <span className="w-2.5 h-2.5 bg-primary rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></span>
                    <span className="w-2.5 h-2.5 bg-primary rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></span>
                  </div>
                  <span className="text-sm font-medium text-foreground">
                    {testGenerationStep || 'Preparing your mastery test...'}
                  </span>
                  <span className="text-xs text-muted-foreground">This may take a few seconds</span>
                </div>
              </div>
            )}
            
            {loading && !showMasteryTestInterface && (
              <div className="flex justify-start">
                <div className="bg-secondary text-secondary-foreground rounded-2xl px-5 py-4 flex items-center gap-3 shadow-sm">
                  <div className="flex gap-1.5">
                    <span className="w-2 h-2 bg-primary rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></span>
                    <span className="w-2 h-2 bg-primary rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></span>
                    <span className="w-2 h-2 bg-primary rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></span>
                  </div>
                  <span className="text-sm text-muted-foreground">Tutor is thinking...</span>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Fixed Input Area at Bottom - ChatGPT Style - Show unless mastery test is fully active */}
      {!(showMasteryTestInterface && masteryTestSessionId && masteryQuestions.length > 0) && (
      <div className="flex-shrink-0 border-t bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 pb-safe">
        <div className="max-w-4xl mx-auto px-4 md:px-8 py-4 space-y-3">

        {/* Quick Reply Buttons - ALWAYS visible (never hidden during test generation) */}
        {!loading && messages.length > 1 && !showMasteryTestInterface && !testCompleted && (
          <div className="flex flex-wrap gap-2">
            {/* Standard quick replies - Explain again, Show example */}
            {QUICK_REPLIES.map((reply, idx) => {
              const Icon = reply.icon;
              return (
                <Button
                  key={idx}
                  variant="outline"
                  size="sm"
                  onClick={() => sendMessage(reply.message)}
                  className="flex items-center gap-1.5"
                  disabled={startingMasteryTest || loading}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {reply.text}
                </Button>
              );
            })}
            {/* Take Mastery Test - ALWAYS visible as quick reply when tutor is ready */}
            {(waitingForComprehension || showComprehensionButtons || showMasteryTestButton) && (
              <Button
                variant="default"
                size="sm"
                onClick={() => {
                  dnaTracking.trackUnderstanding(masteryTestTopic || topic, 'high');
                  handleStartMasteryTest();
                }}
                className="flex items-center gap-1.5 bg-green-600 hover:bg-green-700"
                disabled={startingMasteryTest}
              >
                {startingMasteryTest ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    Generating...
                  </>
                ) : (
                  <>
                    <Award className="w-3.5 h-3.5" />
                    Take Mastery Test
                  </>
                )}
              </Button>
            )}
          </div>
        )}
        
        {/* Loading indicator while generating test - shows alongside quick replies */}
        {startingMasteryTest && (
          <div className="flex items-center gap-3 p-3 bg-primary/10 rounded-lg border border-primary/20">
            <Loader2 className="w-5 h-5 animate-spin text-primary" />
            <span className="text-sm font-medium">{testGenerationStep || 'Generating mastery test...'}</span>
          </div>
        )}
        
        {/* "I Have Doubts" quick option - only shown when test is available */}
        {(waitingForComprehension || showComprehensionButtons) && !loading && !startingMasteryTest && !showMasteryTestInterface && (
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setShowComprehensionButtons(false);
              dnaTracking.trackConfusion(masteryTestTopic || topic, messages.length);
              sendMessage("I have doubts about this topic. Can you ask me what specific part I'm confused about so you can help me better?");
            }}
            className="gap-2 border-orange-500 text-orange-600 hover:bg-orange-50"
          >
            <HelpCircle className="w-3.5 h-3.5" />
            I Have More Doubts
          </Button>
        )}
        
        {/* Suggested Topics After Mastery */}
        {testCompleted && suggestedTopics.length > 0 && (
          <div className="space-y-2">
            <p className="text-sm font-medium text-muted-foreground">Start a new topic:</p>
            <div className="flex flex-wrap gap-2">
              {suggestedTopics.map((topic, idx) => (
                <Button
                  key={idx}
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    toast.info('Opening new chat session...');
                    onClose();
                  }}
                  className="flex items-center gap-1.5"
                >
                  <ArrowRight className="w-3.5 h-3.5" />
                  {topic}
                </Button>
              ))}
            </div>
          </div>
        )}

        {/* Real World Examples */}
        <RealWorldExamples 
          subject={tutorType}
          topic={topic}
          academicLevel={academicLevel}
        />

        {/* Note: Removed duplicate mastery test button - now using quick reply button only */}

        {/* Chat Input Area */}
        {testCompleted ? (
          <div className="p-4 border rounded-lg bg-muted/30 text-center">
            <Award className="w-8 h-8 mx-auto mb-2 text-primary" />
            <p className="text-sm font-medium">This conversation is complete!</p>
            <p className="text-xs text-muted-foreground mt-1">Start a new topic above to continue learning</p>
          </div>
        ) : (
          <div className="space-y-2">
            {/* Math Keyboard - Only shown for math-related tutors */}
            {tutorRequiresMathKeyboard(tutorType) && !voiceMode && (
              <MathKeyboard 
                onInsert={(symbol) => {
                  // Insert at cursor position in the input
                  const input = document.querySelector('input[placeholder="Ask your question or share your thoughts..."]') as HTMLInputElement;
                  if (input) {
                    const start = input.selectionStart || userInput.length;
                    const end = input.selectionEnd || userInput.length;
                    const newValue = userInput.substring(0, start) + symbol + userInput.substring(end);
                    setUserInput(newValue);
                    // Restore focus after insertion
                    requestAnimationFrame(() => {
                      input.focus();
                      const newPos = start + symbol.length;
                      input.setSelectionRange(newPos, newPos);
                    });
                  } else {
                    // Fallback: append to end
                    setUserInput(prev => prev + symbol);
                  }
                }}
                compact={true}
              />
            )}
            
            <div className="flex gap-2">
              {voiceMode ? (
                <VoiceRecorder
                  onRecordingComplete={handleVoiceRecording}
                  isProcessing={isProcessingVoice}
                  language={currentLangData.name}
                />
              ) : (
                <>
                  <Input
                    value={userInput}
                    onChange={(e) => setUserInput(e.target.value)}
                    onKeyDown={handleKeyPress}
                    placeholder="Ask your question or share your thoughts..."
                    disabled={loading || isProcessingVoice}
                    className="flex-1"
                  />
                  <Button
                    onClick={() => sendMessage()}
                    disabled={loading || !userInput.trim() || isProcessingVoice}
                    size="icon"
                  >
                    {loading ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Send className="w-4 h-4" />
                    )}
                  </Button>
                  <Button
                    variant={voiceMode ? "default" : "outline"}
                    size="icon"
                    onClick={() => setVoiceMode(!voiceMode)}
                    disabled={loading || isProcessingVoice}
                  >
                    {voiceMode ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                  </Button>
                </>
              )}
            </div>

            <div className="text-xs text-muted-foreground flex items-center justify-between">
              <span>Press Enter to send</span>
              <div className="flex items-center gap-2">
                <Globe className="w-3 h-3" />
                <span>{currentLangData.flag} {currentLangData.name}</span>
              </div>
            </div>
          </div>
        )}
        </div>
      </div>
      )}

      {/* Whisper Transcription Component */}
      {transcribingAudioBlob && (
        <WhisperTranscription
          audioBlob={transcribingAudioBlob}
          language={currentLangData.name}
          onTranscript={handleTranscriptComplete}
          onError={handleTranscriptError}
        />
      )}
    </div>,
    document.body
  );
}

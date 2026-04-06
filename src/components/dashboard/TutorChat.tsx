import { useState, useRef, useEffect, useCallback } from "react";
import { createPortal } from "react-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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
import { useMasteryTestFlow } from "@/hooks/useMasteryTestFlow";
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
  const [isInitializingTeaching, setIsInitializingTeaching] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const timerStartedRef = useRef(false);
  const autoTeachingTriggeredRef = useRef(false);

  // Language metadata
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

  // 🧬 DNA Session Tracking hook
  const dnaTracking = useDNASessionTracking({
    enabled: !!studentId,
    sessionId: conversationId,
    eventSource: 'tutor_chat',
    subject: tutorType.replace('tutor-', '').replace(/-/g, ' '),
    topic: topic,
    academicLevel: academicLevel
  });

  // Mastery test flow hook - extracts ~400 lines of state management
  const mastery = useMasteryTestFlow({
    tutorType,
    topic,
    academicLevel,
    questionId,
    conversationId,
    currentLanguage,
    onMessagesUpdate: setMessages,
    onLoadingChange: setLoading,
    dnaTracking,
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
        setMessages([{
          role: 'assistant',
          content: `👋 Preparing your lesson on **${topic}**...\n\n_Your tutor is getting ready to teach you!_`,
          timestamp: new Date().toISOString()
        }]);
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
    const init = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (session?.user) {
        setStudentId(session.user.id);
      }
      loadConversation();
    };
    init();
  }, [loadConversation]);

  // Auto-trigger teaching
  useEffect(() => {
    if (isInitializingTeaching && studentId && !loading && !autoTeachingTriggeredRef.current) {
      autoTeachingTriggeredRef.current = true;
      const autoStartTeaching = async () => {
        const teachRequest = studentName 
          ? `START_TEACHING_TOPIC: ${topic} | STUDENT_NAME: ${studentName}`
          : `START_TEACHING_TOPIC: ${topic}`;
        await sendMessage(teachRequest);
        setIsInitializingTeaching(false);
      };
      const timer = setTimeout(autoStartTeaching, 500);
      return () => clearTimeout(timer);
    }
  }, [isInitializingTeaching, studentId, loading, topic, studentName]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  useEffect(() => {
    if (conversationId && !timerStartedRef.current) {
      sessionTimer.start();
      timerStartedRef.current = true;
    }
  }, [conversationId, sessionTimer.start]);

  useEffect(() => {
    return () => { /* no-op */ };
  }, []);

  const handleVoiceRecording = async (audioBlob: Blob, mimeType: string) => {
    setIsProcessingVoice(true);
    setTranscribingAudioBlob(audioBlob);
  };

  const handleTranscriptComplete = async (transcribedText: string) => {
    setTranscribingAudioBlob(null);
    try {
      const newUserMsg: Message = {
        role: 'user',
        content: `🎤 "${transcribedText}"`,
        timestamp: new Date().toISOString()
      };
      setMessages(prev => [...prev, newUserMsg]);
      await sendMessage(transcribedText);
    } catch (error: any) {
      if (error.message?.includes('429')) {
        toast.error('Too many requests. Please wait before sending another message.');
      } else {
        toast.error('Failed to send voice message. Please try text input instead.');
      }
    } finally {
      setIsProcessingVoice(false);
    }
  };

  const handleTranscriptError = (errorMessage: string) => {
    setTranscribingAudioBlob(null);
    setIsProcessingVoice(false);
    toast.error(errorMessage);
  };

  const sendMessage = async (messageOverride?: string) => {
    const messageToSend = messageOverride || userInput.trim();
    if (!messageToSend || loading) return;

    if (!messageOverride) {
      setUserInput('');
    }
    mastery.setShowComprehensionButtons(false);
    onMessageSent?.();
    
    let activeConversationId = conversationId;
    
    // Conversation auto-continuation at 180 messages
    if (messages.length >= 180 && !loading) {
      try {
        setLoading(true);
        const messagesToArchive = messages.slice(0, 100);
        const remainingMessages = messages.slice(100);
        
        await supabase
          .from('teaching_sessions')
          .update({ archived_messages: messagesToArchive as any, is_active: false })
          .eq('id', conversationId);
        
        const { data: currentSession } = await supabase
          .from('teaching_sessions')
          .select('conversation_part')
          .eq('id', conversationId)
          .single();
        
        const nextPart = (currentSession?.conversation_part || 1) + 1;
        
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
        
        const transitionMsg: Message = {
          role: 'assistant',
          content: `📚 **Conversation Continued (Part ${nextPart})**\n\nWe've had a great discussion so far! I've saved our earlier conversation and we're starting a fresh thread to keep things running smoothly.\n\nI remember everything we discussed, so let's continue where we left off! What would you like to explore next?`,
          timestamp: new Date().toISOString()
        };
        
        setConversationId(newSession.id);
        activeConversationId = newSession.id;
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
    
    if (messages.length >= 150 && messages.length < 180) {
      toast.info("This conversation will automatically continue soon to maintain optimal performance.", { duration: 4000 });
    }
    
    // Comprehension check via mastery hook
    if (mastery.waitingForComprehension) {
      const result = mastery.handleComprehensionResponse(messageToSend, messages.length);
      if (result === 'show_test_button' || result === 'ask_clarity') return;
      if (result === 'continue_teaching') {
        mastery.setReteachingMessageCount(prev => prev);
        // Fall through to normal message handling
      }
    }
    
    setLoading(true);
    const tutorFunctionName = tutorType;

    try {
      if (!mastery.waitingForComprehension) {
        const newUserMsg: Message = {
          role: 'user',
          content: messageToSend,
          timestamp: new Date().toISOString()
        };
        setMessages(prev => [...prev, newUserMsg]);
      } else {
        mastery.setReteachingMessageCount(prev => prev + 1);
      }
      
      const { data, error } = await supabase.functions.invoke(tutorFunctionName, {
        body: {
          questionId,
          conversationId: activeConversationId,
          userMessage: messageToSend,
          questionText: messageToSend,
          topic,
          academicLevel,
          language: currentLanguage,
          imageUrl: null
        }
      });

      if (error) {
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

      // Check for mastery test trigger in response
      data.tutorResponse = mastery.handleMasteryTrigger(data.tutorResponse);

      const tutorMsg: Message = {
        role: 'assistant',
        content: data.tutorResponse,
        timestamp: new Date().toISOString()
      };
      setMessages(prev => [...prev, tutorMsg]);

      if (!activeConversationId) {
        setConversationId(data.conversationId);
      }

      // Analytics tracking
      const isAutoTeachingMessage = messageToSend.startsWith('START_TEACHING_TOPIC:');
      const lowerMessage = messageToSend.toLowerCase();
      
      if (!isAutoTeachingMessage) {
        liveProgress.incrementQuestions();
        const isHintRequest = lowerMessage.includes('hint') || 
                              lowerMessage.includes('help me understand') ||
                              lowerMessage.includes('give me a clue') ||
                              lowerMessage.includes('i don\'t understand') ||
                              lowerMessage.includes('explain again');
        
        if (isHintRequest) {
          liveProgress.incrementHints();
        }

        try {
          await supabase.functions.invoke('track-student-activity', {
            body: {
              question_id: data.conversationId || activeConversationId,
              subject: mapTutorTypeToSubject(tutorType),
              topic: topic,
              hints_used: isHintRequest ? 1 : 0,
              time_spent_minutes: 0,
              concepts: [],
              is_time_sync: false
            }
          });
        } catch (trackError) {
          console.error('Error tracking question activity:', trackError);
        }
        
        dnaTracking.trackQuestionAsked({
          messageCount: messages.length + 2,
          prefersVisual: lowerMessage.includes('diagram') || lowerMessage.includes('draw') || lowerMessage.includes('show me'),
          prefersExample: lowerMessage.includes('example') || lowerMessage.includes('for instance'),
          prefersStepByStep: lowerMessage.includes('step by step') || lowerMessage.includes('step-by-step'),
          hasImage: false
        });
      }

    } catch (error: any) {
      console.error('Error sending message:', error);
      if (error.message?.includes('conversation session') || error.message?.includes('not found')) {
        toast.error('Session expired. Please start a new conversation.');
      } else if (error.message?.includes('Rate limit') || error.message?.includes('429')) {
        toast.error('Too many requests. Please wait a moment.');
      } else if (error.message?.includes('Unauthorized')) {
        toast.error('Please log in again to continue.');
      } else {
        toast.error('Failed to send message. Please try again.');
      }
      if (!messageOverride) {
        setUserInput(messageToSend);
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

  const handleCloseChat = useCallback(() => {
    mastery.resetAll();
    setLoading(false);
    sessionTimer.stop();
    setTimeout(() => onClose(), 0);
  }, [onClose, sessionTimer, mastery]);

  return createPortal(
    <div className="fixed inset-0 z-[100] flex flex-col bg-background">
      {/* Header */}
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

      {/* Main Content */}
      {mastery.showMasteryTestInterface && mastery.masteryTestSessionId && mastery.masteryQuestions.length > 0 ? (
        <div className="flex-1 overflow-y-auto min-h-0 p-4">
          <MasteryTestInterface
            testSessionId={mastery.masteryTestSessionId}
            questions={mastery.masteryQuestions}
            subject={tutorType.replace('tutor-', '').replace(/-/g, ' ')}
            topic={mastery.masteryTestTopic}
            onComplete={mastery.handleMasteryTestComplete}
            onClose={() => mastery.setShowMasteryTestInterface(false)}
          />
        </div>
      ) : (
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
            
            {mastery.showMasteryTestInterface && (!mastery.masteryTestSessionId || mastery.masteryQuestions.length === 0) && (
              <div className="flex justify-center py-8">
                <div className="bg-secondary text-secondary-foreground rounded-2xl px-6 py-5 flex flex-col items-center gap-3 shadow-sm">
                  <div className="flex gap-1.5">
                    <span className="w-2.5 h-2.5 bg-primary rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></span>
                    <span className="w-2.5 h-2.5 bg-primary rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></span>
                    <span className="w-2.5 h-2.5 bg-primary rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></span>
                  </div>
                  <span className="text-sm font-medium text-foreground">
                    {mastery.testGenerationStep || 'Preparing your mastery test...'}
                  </span>
                  <span className="text-xs text-muted-foreground">This may take a few seconds</span>
                </div>
              </div>
            )}
            
            {loading && !mastery.showMasteryTestInterface && (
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

      {/* Input Area */}
      {!(mastery.showMasteryTestInterface && mastery.masteryTestSessionId && mastery.masteryQuestions.length > 0) && (
      <div className="flex-shrink-0 border-t bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 pb-safe">
        <div className="max-w-4xl mx-auto px-4 md:px-8 py-4 space-y-3">

        {!loading && messages.length > 1 && !mastery.showMasteryTestInterface && !mastery.testCompleted && (
          <div className="flex flex-wrap gap-2">
            {QUICK_REPLIES.map((reply, idx) => {
              const Icon = reply.icon;
              return (
                <Button
                  key={idx}
                  variant="outline"
                  size="sm"
                  onClick={() => sendMessage(reply.message)}
                  className="flex items-center gap-1.5"
                  disabled={mastery.startingMasteryTest || loading}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {reply.text}
                </Button>
              );
            })}
            {(mastery.waitingForComprehension || mastery.showComprehensionButtons || mastery.showMasteryTestButton) && (
              <Button
                variant="default"
                size="sm"
                onClick={() => {
                  dnaTracking.trackUnderstanding(mastery.masteryTestTopic, 'high');
                  mastery.handleStartMasteryTest();
                }}
                className="flex items-center gap-1.5 bg-green-600 hover:bg-green-700"
                disabled={mastery.startingMasteryTest}
              >
                {mastery.startingMasteryTest ? (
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
        
        {mastery.startingMasteryTest && (
          <div className="flex items-center gap-3 p-3 bg-primary/10 rounded-lg border border-primary/20">
            <Loader2 className="w-5 h-5 animate-spin text-primary" />
            <span className="text-sm font-medium">{mastery.testGenerationStep || 'Generating mastery test...'}</span>
          </div>
        )}
        
        {(mastery.waitingForComprehension || mastery.showComprehensionButtons) && !loading && !mastery.startingMasteryTest && !mastery.showMasteryTestInterface && (
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              mastery.setShowComprehensionButtons(false);
              dnaTracking.trackConfusion(mastery.masteryTestTopic, messages.length);
              sendMessage("I have doubts about this topic. Can you ask me what specific part I'm confused about so you can help me better?");
            }}
            className="gap-2 border-orange-500 text-orange-600 hover:bg-orange-50"
          >
            <HelpCircle className="w-3.5 h-3.5" />
            I Have More Doubts
          </Button>
        )}
        
        {mastery.testCompleted && mastery.suggestedTopics.length > 0 && (
          <div className="space-y-2">
            <p className="text-sm font-medium text-muted-foreground">Start a new topic:</p>
            <div className="flex flex-wrap gap-2">
              {mastery.suggestedTopics.map((suggestedTopic, idx) => (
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
                  {suggestedTopic}
                </Button>
              ))}
            </div>
          </div>
        )}

        <RealWorldExamples 
          subject={tutorType}
          topic={topic}
          academicLevel={academicLevel}
        />

        {mastery.testCompleted ? (
          <div className="p-4 border rounded-lg bg-muted/30 text-center">
            <Award className="w-8 h-8 mx-auto mb-2 text-primary" />
            <p className="text-sm font-medium">This conversation is complete!</p>
            <p className="text-xs text-muted-foreground mt-1">Start a new topic above to continue learning</p>
          </div>
        ) : (
          <div className="space-y-2">
            {tutorRequiresMathKeyboard(tutorType) && !voiceMode && (
              <MathKeyboard 
                onInsert={(symbol) => {
                  const input = document.querySelector('input[placeholder="Ask your question or share your thoughts..."]') as HTMLInputElement;
                  if (input) {
                    const start = input.selectionStart || userInput.length;
                    const end = input.selectionEnd || userInput.length;
                    const newValue = userInput.substring(0, start) + symbol + userInput.substring(end);
                    setUserInput(newValue);
                    requestAnimationFrame(() => {
                      input.focus();
                      const newPos = start + symbol.length;
                      input.setSelectionRange(newPos, newPos);
                    });
                  } else {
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

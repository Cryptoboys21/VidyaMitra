import { useState, useRef, useEffect, useCallback } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Send, Loader2, MessageCircle, ThumbsUp, HelpCircle, Lightbulb, Save, Globe, Mic, MicOff, CheckSquare } from "lucide-react";
import { VoiceRecorder } from "./VoiceRecorder";
import { AudioPlayer } from "./AudioPlayer";
import { WhisperTranscription } from "./WhisperTranscription";
import { Badge } from "@/components/ui/badge";
import RealWorldExamples from "./RealWorldExamples";
import AnswerVerification from "./AnswerVerification";
import TutorMessage from "./TutorMessage";
import LiveProgressIndicator from "./LiveProgressIndicator";
import MasteryTestInterface from "./MasteryTestInterface";
import { useSessionTimer } from "@/hooks/useSessionTimer";
import { useLiveProgress } from "@/hooks/useLiveProgress";
import { useSessionAutoSave } from "@/hooks/useSessionAutoSave";
import { useAchievements } from "./AchievementToast";
import { useLanguage } from "@/contexts/LanguageContext";
import { useTranslation } from "@/hooks/useTranslation";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import 'katex/dist/katex.min.css';

interface TutorChatProps {
  questionId: string;
  tutorType: string;
  tutorName: string;
  topic: string;
  academicLevel: string;
  onClose: () => void;
}

interface Message {
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
}

const QUICK_REPLIES = [
  { icon: ThumbsUp, text: "Got it! 👍", message: "Yes, I understand! Can we move forward?" },
  { icon: HelpCircle, text: "Explain again", message: "Can you explain that differently? I'm still confused." },
  { icon: Lightbulb, text: "Show example", message: "Can you show me a practical example?" },
];

export default function TutorChat({ questionId, tutorType, tutorName, topic, academicLevel, onClose }: TutorChatProps) {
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
  const [showAnswerVerification, setShowAnswerVerification] = useState(false);
  const [questionText, setQuestionText] = useState('');
  const [showMasteryTestButton, setShowMasteryTestButton] = useState(false);
  const [masteryTestTopic, setMasteryTestTopic] = useState('');
  const [showMasteryTest, setShowMasteryTest] = useState(false);
  const [masteryTestData, setMasteryTestData] = useState<{
    testSessionId: string;
    questions: any[];
  } | null>(null);
  const [startingMasteryTest, setStartingMasteryTest] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const timerStartedRef = useRef(false);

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
          content: "Starting a new learning session with your tutor...",
          timestamp: new Date().toISOString()
        }]);
      }

      // Load original question text
      const { data: questionData } = await supabase
        .from('questions')
        .select('question_text')
        .eq('id', questionId)
        .maybeSingle();
      
      if (questionData?.question_text) {
        setQuestionText(questionData.question_text);
      }
    } catch (error) {
      console.error('Error loading conversation:', error);
    }
  }, [questionId]);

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

  // Track session end on component unmount
  useEffect(() => {
    const currentConversationId = conversationId;
    const stopTimer = sessionTimer.stop;
    
    return () => {
      if (currentConversationId) {
        console.log('[TutorChat] Cleaning up session');
        stopTimer();
        
        // Mark session as completed
        supabase
          .from('teaching_sessions')
          .update({ 
            completed_at: new Date().toISOString(),
            is_active: false 
          })
          .eq('id', currentConversationId)
          .then(() => {
            console.log('Session completed');
          });
      }
    };
  }, [conversationId, sessionTimer.stop]);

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
      toast.error('Failed to send message. Please try again.');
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

    // Clear input only if it's not a quick reply
    if (!messageOverride) {
      setUserInput('');
    }
    setLoading(true);

    // Call the subject-specific tutor function directly
    const tutorFunctionName = tutorType; // Already has correct format like "tutor-chemistry"

    try {
      // Optimistically add user message to UI
      const newUserMsg: Message = {
        role: 'user',
        content: messageToSend,
        timestamp: new Date().toISOString()
      };
      setMessages(prev => [...prev, newUserMsg]);
      
      const { data, error } = await supabase.functions.invoke(tutorFunctionName, {
        body: {
          questionId,
          conversationId,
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
          conversationId,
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
        setShowMasteryTestButton(true);
        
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

      if (!conversationId) {
        setConversationId(data.conversationId);
      }

      // Update live progress
      liveProgress.incrementQuestions();

    } catch (error: any) {
      console.error('Error sending message:', {
        error: error.message,
        tutorFunction: tutorFunctionName,
        conversationId,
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
      
      // Remove optimistically added message on error
      setMessages(prev => prev.slice(0, -1));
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

  const handleStartMasteryTest = async () => {
    setStartingMasteryTest(true);
    try {
      const { data, error } = await supabase.functions.invoke('generate-mastery-test', {
        body: {
          subject: tutorType,
          topic: masteryTestTopic || topic,
        }
      });

      if (error) throw error;

      setMasteryTestData({
        testSessionId: data.testSessionId,
        questions: data.questions,
      });
      setShowMasteryTest(true);
      setShowMasteryTestButton(false);
    } catch (error: any) {
      console.error('Error starting mastery test:', error);
      toast.error(error.message || 'Failed to generate mastery test');
    } finally {
      setStartingMasteryTest(false);
    }
  };

  const handleMasteryTestComplete = (score: number, passed: boolean) => {
    if (passed) {
      toast.success(`🎉 Congratulations! You scored ${score.toFixed(0)}% and mastered ${masteryTestTopic || topic}!`);
      
      // Add achievement message
      const achievementMsg: Message = {
        role: 'assistant',
        content: `🎉 Excellent work! You've mastered **${masteryTestTopic || topic}** with a score of ${score.toFixed(0)}%! You're now ready to explore more advanced topics. What would you like to learn next?`,
        timestamp: new Date().toISOString()
      };
      setMessages(prev => [...prev, achievementMsg]);
    } else {
      toast.info(`You scored ${score.toFixed(0)}%. Review the feedback and try again when ready!`);
    }
    
    setShowMasteryTest(false);
    setMasteryTestData(null);
  };

  return (
    <Card className="h-[600px] md:h-[650px] flex flex-col">
      <CardHeader className="border-b space-y-3">
        <div className="flex items-start justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <MessageCircle className="w-5 h-5" />
              Chat with {tutorName}
            </CardTitle>
            <CardDescription>Socratic dialogue to deepen understanding</CardDescription>
            <div className="flex gap-2 mt-2">
              <Badge variant="secondary">{topic}</Badge>
              <Badge variant="outline">{academicLevel}</Badge>
              {autoSave.lastSaveTime && (
                <Badge variant="outline" className="text-xs">
                  <Save className="w-3 h-3 mr-1" />
                  Auto-saved
                </Badge>
              )}
            </div>
          </div>
          <Button variant="ghost" size="sm" onClick={onClose}>
            Close
          </Button>
        </div>
        
        {/* Live Progress Indicator */}
        {sessionTimer.isActive && (
          <LiveProgressIndicator
            conceptsLearned={liveProgress.progress.conceptsLearned}
            questionsAsked={liveProgress.progress.questionsAsked}
            hintsUsed={liveProgress.progress.hintsUsed}
            timeSpentMinutes={sessionTimer.elapsedMinutes}
            sessionActive={sessionTimer.isActive && !sessionTimer.isPaused}
            formattedTime={sessionTimer.formattedTime}
          />
        )}
      </CardHeader>

      <CardContent className="flex-1 flex flex-col p-4 gap-4 overflow-hidden">
        <ScrollArea className="flex-1 pr-4" ref={scrollRef}>
          <div className="space-y-4">
            {messages.map((msg, idx) => (
              <div key={idx}>
                <TutorMessage
                  content={msg.content}
                  role={msg.role}
                  timestamp={msg.timestamp}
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
            {loading && (
              <div className="flex justify-start">
                <div className="bg-secondary text-secondary-foreground rounded-lg p-3 flex items-center gap-2">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span className="text-sm">Tutor is thinking...</span>
                </div>
              </div>
            )}
          </div>
        </ScrollArea>

        {/* Quick Reply Buttons */}
        {messages.length > 0 && messages[messages.length - 1]?.role === 'assistant' && !loading && (
          <div className="flex gap-2 flex-wrap pb-3 border-b">
            {QUICK_REPLIES.map((reply, idx) => (
              <Button
                key={idx}
                variant="outline"
                size="sm"
                onClick={(e) => {
                  e.preventDefault();
                  sendMessage(reply.message);
                }}
                disabled={loading}
                className="text-xs h-8 gap-1.5"
              >
                <reply.icon className="w-3 h-3" />
                {reply.text}
              </Button>
            ))}
          </div>
        )}

        {/* Real World Examples */}
        <RealWorldExamples 
          subject={tutorType}
          topic={topic}
          academicLevel={academicLevel}
        />

        {/* Mastery Test Button */}
        {showMasteryTestButton && (
          <div className="border-t pt-3">
            <Button
              onClick={handleStartMasteryTest}
              disabled={startingMasteryTest}
              className="w-full gap-2 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700"
              size="lg"
            >
              {startingMasteryTest ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  Generating Test...
                </>
              ) : (
                <>
                  <CheckSquare className="w-5 h-5" />
                  Start Mastery Test for {masteryTestTopic || topic}
                </>
              )}
            </Button>
            <p className="text-xs text-center text-muted-foreground mt-2">
              Score 70% or higher to demonstrate mastery and progress to new topics
            </p>
          </div>
        )}

        {/* Answer Verification Section */}
        {questionText && (
          <div className="border-t pt-3">
            {!showAnswerVerification ? (
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowAnswerVerification(true)}
                className="w-full gap-2"
              >
                <CheckSquare className="w-4 h-4" />
                Submit Your Answer for Verification
              </Button>
            ) : (
              <div className="space-y-2">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setShowAnswerVerification(false)}
                  className="text-xs"
                >
                  Hide Answer Verification
                </Button>
                <AnswerVerification
                  questionId={questionId}
                  questionText={questionText}
                  subject={tutorType}
                  topic={topic}
                  onVerified={(isCorrect) => {
                    if (isCorrect) {
                      toast.success('Great work! Keep learning!');
                    }
                    liveProgress.incrementQuestions();
                  }}
                />
              </div>
            )}
          </div>
        )}

        <div className="space-y-3 pt-3">
          <div className="flex items-center justify-between">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setVoiceMode(!voiceMode)}
              className="gap-2"
            >
              {voiceMode ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
              {voiceMode ? 'Switch to Text' : 'Voice Mode'}
            </Button>
            <Badge variant="outline" className="gap-1.5">
              <Globe className="w-3 h-3" />
              {currentLangData.flag} {currentLangData.name}
            </Badge>
          </div>

          {voiceMode ? (
            <VoiceRecorder
              onRecordingComplete={handleVoiceRecording}
              isProcessing={isProcessingVoice}
              language={currentLangData.name}
            />
          ) : (
            <div className="flex gap-2 items-end">
              <Input
                placeholder="Ask a question or share your thoughts..."
                value={userInput}
                onChange={(e) => setUserInput(e.target.value)}
                onKeyPress={handleKeyPress}
                disabled={loading}
                className="flex-1 text-base md:text-sm"
              />
              <Button
                onClick={() => sendMessage()}
                disabled={!userInput.trim() || loading}
                size="icon"
                className="shrink-0"
              >
                {loading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Send className="w-4 h-4" />
                )}
              </Button>
            </div>
          )}
        </div>

        <p className="text-xs text-muted-foreground text-center">
          💡 Tip: Your tutor will ask guiding questions to help you think through the problem
        </p>
      </CardContent>

      {/* Whisper Transcription Component */}
      {transcribingAudioBlob && (
        <WhisperTranscription
          audioBlob={transcribingAudioBlob}
          language={currentLangData.name}
          onTranscript={handleTranscriptComplete}
          onError={handleTranscriptError}
        />
      )}

      {/* Mastery Test Dialog */}
      <Dialog open={showMasteryTest} onOpenChange={setShowMasteryTest}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          {masteryTestData && (
            <MasteryTestInterface
              testSessionId={masteryTestData.testSessionId}
              questions={masteryTestData.questions}
              subject={tutorType}
              topic={masteryTestTopic || topic}
              onComplete={handleMasteryTestComplete}
              onClose={() => setShowMasteryTest(false)}
            />
          )}
        </DialogContent>
      </Dialog>
    </Card>
  );
}

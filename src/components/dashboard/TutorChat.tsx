import { useState, useRef, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Send, Loader2, MessageCircle, ThumbsUp, HelpCircle, Lightbulb } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import RealWorldExamples from "./RealWorldExamples";
import TutorMessage from "./TutorMessage";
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
  const [messages, setMessages] = useState<Message[]>([]);
  const [userInput, setUserInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const sessionStartTime = useRef<Date>(new Date());
  const lastActivityTime = useRef<Date>(new Date());

  // Track activity
  const trackActivity = async (hintsUsed: number = 0) => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session || !questionId) return;

      const now = new Date();
      const timeSpentMinutes = Math.round((now.getTime() - lastActivityTime.current.getTime()) / 60000);
      lastActivityTime.current = now;

      await supabase.functions.invoke('track-student-activity', {
        body: {
          question_id: questionId,
          subject: tutorType,
          topic: topic,
          hints_used: hintsUsed,
          time_spent_minutes: Math.max(1, timeSpentMinutes),
          concepts: []
        }
      });
    } catch (error) {
      console.error("Error tracking activity:", error);
    }
  };

  useEffect(() => {
    // Load existing conversation if any
    loadConversation();
  }, [questionId]);

  useEffect(() => {
    // Auto-scroll to bottom when new messages arrive
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  // Track session end on component unmount
  useEffect(() => {
    return () => {
      if (conversationId) {
        const sessionDuration = Math.round((new Date().getTime() - sessionStartTime.current.getTime()) / 60000);
        
        // Mark session as completed
        supabase
          .from('teaching_sessions')
          .update({ 
            completed_at: new Date().toISOString(),
            is_active: false 
          })
          .eq('id', conversationId)
          .then(() => {
            console.log('Session completed, duration:', sessionDuration, 'minutes');
          });

        // Final activity track
        trackActivity(0);
      }
    };
  }, [conversationId]);

  const loadConversation = async () => {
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
        // No existing session - this shouldn't happen as session is created when question is asked
        setMessages([{
          role: 'assistant',
          content: "Starting a new learning session with your tutor...",
          timestamp: new Date().toISOString()
        }]);
      }
    } catch (error) {
      console.error('Error loading conversation:', error);
    }
  };

  const sendMessage = async (messageOverride?: string) => {
    const messageToSend = messageOverride || userInput.trim();
    if (!messageToSend || loading) return;

    // Clear input only if it's not a quick reply
    if (!messageOverride) {
      setUserInput('');
    }
    setLoading(true);

    try {
      // Optimistically add user message to UI
      const newUserMsg: Message = {
        role: 'user',
        content: messageToSend,
        timestamp: new Date().toISOString()
      };
      setMessages(prev => [...prev, newUserMsg]);

      // Call the subject-specific tutor function directly
      const tutorFunctionName = `tutor-${tutorType.toLowerCase().replace(/\s+/g, '-')}`;
      
      const { data, error } = await supabase.functions.invoke(tutorFunctionName, {
        body: {
          questionId,
          conversationId,
          userMessage: messageToSend,
          topic,
          academicLevel
        }
      });

      if (error) throw error;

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

      // Track activity after successful message
      await trackActivity(0);

    } catch (error: any) {
      console.error('Error sending message:', error);
      toast.error(error.message || 'Failed to send message');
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

  return (
    <Card className="h-[600px] md:h-[650px] flex flex-col">
      <CardHeader className="border-b">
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
            </div>
          </div>
          <Button variant="ghost" size="sm" onClick={onClose}>
            Close
          </Button>
        </div>
      </CardHeader>

      <CardContent className="flex-1 flex flex-col p-4 gap-4 overflow-hidden">
        <ScrollArea className="flex-1 pr-4" ref={scrollRef}>
          <div className="space-y-4">
            {messages.map((msg, idx) => (
              <TutorMessage
                key={idx}
                content={msg.content}
                role={msg.role}
                timestamp={msg.timestamp}
              />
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

        {/* Real World Examples - Below messages */}
        <RealWorldExamples 
          subject={tutorType}
          topic={topic}
          academicLevel={academicLevel}
        />

        <div className="flex gap-2 items-end pt-3">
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

        <p className="text-xs text-muted-foreground text-center">
          💡 Tip: Your tutor will ask guiding questions to help you think through the problem
        </p>
      </CardContent>
    </Card>
  );
}

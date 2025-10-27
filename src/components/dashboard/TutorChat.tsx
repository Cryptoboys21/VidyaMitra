import { useState, useRef, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Send, Loader2, MessageCircle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import RealWorldExamples from "./RealWorldExamples";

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

export default function TutorChat({ questionId, tutorType, tutorName, topic, academicLevel, onClose }: TutorChatProps) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [userInput, setUserInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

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

  const sendMessage = async () => {
    if (!userInput.trim() || loading) return;

    const userMessage = userInput.trim();
    setUserInput('');
    setLoading(true);

    // Optimistically add user message to UI
    const newUserMsg: Message = {
      role: 'user',
      content: userMessage,
      timestamp: new Date().toISOString()
    };
    setMessages(prev => [...prev, newUserMsg]);

    try {
      // Call the subject-specific tutor function directly
      const tutorFunctionName = `tutor-${tutorType.toLowerCase().replace(/\s+/g, '-')}`;
      
      const { data, error } = await supabase.functions.invoke(tutorFunctionName, {
        body: {
          questionId,
          conversationId,
          userMessage,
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

    } catch (error: any) {
      toast.error(error.message || 'Failed to send message');
      // Remove optimistically added message on error
      setMessages(prev => prev.slice(0, -1));
      setUserInput(userMessage); // Restore user input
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
    <Card className="h-[600px] flex flex-col">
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
        <RealWorldExamples 
          subject={tutorType}
          topic={topic}
          academicLevel={academicLevel}
        />
        
        <ScrollArea className="flex-1 pr-4" ref={scrollRef}>
          <div className="space-y-4">
            {messages.map((msg, idx) => (
              <div
                key={idx}
                className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[80%] rounded-lg p-3 ${
                    msg.role === 'user'
                      ? 'bg-primary text-primary-foreground'
                      : 'bg-secondary text-secondary-foreground'
                  }`}
                >
                  <p className="text-sm leading-relaxed whitespace-pre-wrap">{msg.content}</p>
                  <span className="text-xs opacity-70 mt-1 block">
                    {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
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

        <div className="flex gap-2 items-end border-t pt-4">
          <Input
            placeholder="Ask a question or share your thoughts..."
            value={userInput}
            onChange={(e) => setUserInput(e.target.value)}
            onKeyPress={handleKeyPress}
            disabled={loading}
            className="flex-1"
          />
          <Button
            onClick={sendMessage}
            disabled={!userInput.trim() || loading}
            size="icon"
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

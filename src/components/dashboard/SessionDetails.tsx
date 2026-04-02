import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Clock, Calendar, BookOpen, MessageCircle, ArrowLeft, Brain, CheckCircle } from "lucide-react";
import { format } from "date-fns";
import TutorMessage from "./TutorMessage";

interface SessionDetailsProps {
  sessionId: string;
  onBack: () => void;
  onResume?: () => void;
}

interface Session {
  id: string;
  subject: string;
  topic: string;
  started_at: string;
  completed_at: string | null;
  session_duration_minutes: number;
  concepts_covered: string[];
  messages: any[];
  is_active: boolean;
  academic_level: string;
  tutor_type: string;
}

export default function SessionDetails({ sessionId, onBack, onResume }: SessionDetailsProps) {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadSession();
  }, [sessionId]);

  const loadSession = async () => {
    try {
      const { data, error } = await supabase
        .from('teaching_sessions')
        .select('*')
        .eq('id', sessionId)
        .single();

      if (error) throw error;
      setSession(data as any);
    } catch (error: any) {
      console.error('Error loading session:', error);
      toast.error('Failed to load session details');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <Card>
        <CardHeader><Skeleton className="h-6 w-40" /></CardHeader>
        <CardContent className="space-y-3">
          {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-10 w-full" />)}
        </CardContent>
      </Card>
    );
  }

  if (!session) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Session not found</CardTitle>
        </CardHeader>
        <CardContent>
          <Button onClick={onBack} variant="outline">
            <ArrowLeft className="w-4 h-4 mr-2" />
            Go Back
          </Button>
        </CardContent>
      </Card>
    );
  }

  const messages = session.messages || [];
  const totalMessages = messages.length;
  const userMessages = messages.filter(m => m.role === 'user').length;
  const assistantMessages = messages.filter(m => m.role === 'assistant').length;

  return (
    <Card>
      <CardHeader>
        <div className="flex items-start justify-between">
          <div className="space-y-2">
            <Button onClick={onBack} variant="ghost" size="sm" className="mb-2">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to History
            </Button>
            <CardTitle className="flex items-center gap-2">
              <BookOpen className="w-5 h-5" />
              {session.topic || 'Learning Session'}
            </CardTitle>
            <CardDescription>
              Detailed view of your learning session
            </CardDescription>
            <div className="flex flex-wrap gap-2">
              <Badge variant="secondary">{session.subject}</Badge>
              <Badge variant="outline">{session.academic_level}</Badge>
              {session.is_active ? (
                <Badge variant="secondary" className="bg-green-500/10 text-green-500 border-green-500/20">
                  Active
                </Badge>
              ) : session.completed_at ? (
                <Badge variant="outline" className="bg-blue-500/10 text-blue-500 border-blue-500/20">
                  <CheckCircle className="w-3 h-3 mr-1" />
                  Completed
                </Badge>
              ) : (
                <Badge variant="secondary">Incomplete</Badge>
              )}
            </div>
          </div>
          {session.is_active && onResume && (
            <Button onClick={onResume}>
              Resume Session
            </Button>
          )}
        </div>
      </CardHeader>

      <CardContent className="space-y-6">
        {/* Session Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="space-y-1">
            <p className="text-sm text-muted-foreground">Duration</p>
            <p className="text-2xl font-bold">
              {session.session_duration_minutes > 0 
                ? `${session.session_duration_minutes} min`
                : 'In progress'}
            </p>
          </div>
          <div className="space-y-1">
            <p className="text-sm text-muted-foreground">Messages</p>
            <p className="text-2xl font-bold">{totalMessages}</p>
          </div>
          <div className="space-y-1">
            <p className="text-sm text-muted-foreground">Started</p>
            <p className="text-sm font-medium">
              {format(new Date(session.started_at), 'PPp')}
            </p>
          </div>
          {session.completed_at && (
            <div className="space-y-1">
              <p className="text-sm text-muted-foreground">Completed</p>
              <p className="text-sm font-medium">
                {format(new Date(session.completed_at), 'PPp')}
              </p>
            </div>
          )}
        </div>

        <Separator />

        {/* Concepts Learned */}
        {session.concepts_covered && session.concepts_covered.length > 0 && (
          <div className="space-y-3">
            <h3 className="font-semibold flex items-center gap-2">
              <Brain className="w-4 h-4" />
              Concepts Covered ({session.concepts_covered.length})
            </h3>
            <div className="flex flex-wrap gap-2">
              {session.concepts_covered.map((concept, idx) => (
                <Badge key={idx} variant="secondary" className="text-sm">
                  {concept}
                </Badge>
              ))}
            </div>
          </div>
        )}

        <Separator />

        {/* Conversation Replay */}
        <div className="space-y-3">
          <h3 className="font-semibold flex items-center gap-2">
            <MessageCircle className="w-4 h-4" />
            Conversation ({userMessages} questions, {assistantMessages} explanations)
          </h3>
          <ScrollArea className="h-[400px] pr-4">
            <div className="space-y-4">
              {messages.length === 0 ? (
                <p className="text-center text-muted-foreground py-8">
                  No messages in this session yet
                </p>
              ) : (
                messages.map((msg, idx) => (
                  <TutorMessage
                    key={idx}
                    content={msg.content}
                    role={msg.role}
                    timestamp={msg.timestamp}
                  />
                ))
              )}
            </div>
          </ScrollArea>
        </div>

        {/* Action Buttons */}
        {session.is_active && onResume && (
          <div className="flex justify-end pt-4">
            <Button onClick={onResume} size="lg">
              Resume This Lesson
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

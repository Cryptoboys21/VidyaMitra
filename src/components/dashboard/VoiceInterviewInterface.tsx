import { useState, useEffect, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Loader2, Mic, MicOff, Users, Volume2 } from "lucide-react";
import { toast } from "sonner";
import { RealtimeInterview } from "@/utils/RealtimeAudio";

interface Transcript {
  speaker: 'user' | 'assistant';
  text: string;
  timestamp: Date;
}

export default function VoiceInterviewInterface() {
  const [isConnected, setIsConnected] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const [status, setStatus] = useState("Not connected");
  const [transcripts, setTranscripts] = useState<Transcript[]>([]);
  const [currentAssistantText, setCurrentAssistantText] = useState("");
  const [currentUserText, setCurrentUserText] = useState("");
  const [hasDafProfile, setHasDafProfile] = useState(false);
  
  const realtimeRef = useRef<RealtimeInterview | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [transcripts, currentAssistantText, currentUserText]);

  useEffect(() => {
    checkDafProfile();
    return () => {
      realtimeRef.current?.disconnect();
    };
  }, []);

  const checkDafProfile = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data } = await supabase
        .from('upsc_daf_profile')
        .select('id')
        .eq('student_id', user.id)
        .single();

      setHasDafProfile(!!data);
    } catch (error) {
      console.error('Error checking DAF profile:', error);
    }
  };

  const handleTranscriptUpdate = (speaker: 'user' | 'assistant', text: string) => {
    if (speaker === 'assistant') {
      setCurrentAssistantText(prev => prev + text);
    } else {
      setCurrentUserText(prev => prev + text);
    }
  };

  const handleStatusUpdate = (newStatus: string) => {
    setStatus(newStatus);

    // When assistant finishes speaking, commit the transcript
    if (newStatus === 'Listening...' && currentAssistantText) {
      setTranscripts(prev => [...prev, {
        speaker: 'assistant',
        text: currentAssistantText,
        timestamp: new Date()
      }]);
      setCurrentAssistantText("");
    }

    // When user finishes speaking, commit the transcript
    if (newStatus === 'Processing...' && currentUserText) {
      setTranscripts(prev => [...prev, {
        speaker: 'user',
        text: currentUserText,
        timestamp: new Date()
      }]);
      setCurrentUserText("");
    }
  };

  const startInterview = async () => {
    setIsConnecting(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        throw new Error('Not authenticated');
      }

      realtimeRef.current = new RealtimeInterview(
        handleTranscriptUpdate,
        handleStatusUpdate
      );

      await realtimeRef.current.connect(session.access_token);
      setIsConnected(true);
      toast.success("Voice interview started! Speak naturally.");
    } catch (error: any) {
      console.error('Error starting interview:', error);
      toast.error(error.message || "Failed to start voice interview");
    } finally {
      setIsConnecting(false);
    }
  };

  const endInterview = () => {
    realtimeRef.current?.disconnect();
    realtimeRef.current = null;
    setIsConnected(false);
    setTranscripts([]);
    setCurrentAssistantText("");
    setCurrentUserText("");
    setStatus("Not connected");
    toast.info("Interview ended");
  };

  const getStatusIcon = () => {
    if (status.includes('speaking')) return <Mic className="h-4 w-4 animate-pulse text-red-500" />;
    if (status.includes('Listening')) return <Volume2 className="h-4 w-4 text-green-500" />;
    if (status.includes('Processing')) return <Loader2 className="h-4 w-4 animate-spin text-blue-500" />;
    return <MicOff className="h-4 w-4 text-muted-foreground" />;
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Users className="h-6 w-6 text-primary" />
            Voice-Enabled Mock Interview
          </CardTitle>
          <CardDescription>
            Practice UPSC personality test with real-time voice interaction powered by AI
          </CardDescription>
        </CardHeader>
        <CardContent>
          {!isConnected ? (
            <div className="space-y-4">
              {!hasDafProfile && (
                <Card className="bg-yellow-50 dark:bg-yellow-950/20 border-yellow-200">
                  <CardContent className="pt-6">
                    <p className="text-sm text-yellow-800 dark:text-yellow-200">
                      <strong>Tip:</strong> Create your DAF profile for more personalized interview questions based on your background and optional subject.
                    </p>
                  </CardContent>
                </Card>
              )}

              <Card className="bg-gradient-to-br from-primary/10 to-primary/5">
                <CardHeader>
                  <CardTitle className="text-lg">About Voice Interview</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <p className="text-sm">
                    This voice-enabled interview simulates the actual UPSC personality test experience:
                  </p>
                  <ul className="text-sm space-y-2 ml-4">
                    <li className="flex gap-2">• <span>Natural conversation flow with AI interview board member</span></li>
                    <li className="flex gap-2">• <span>Real-time speech recognition and response</span></li>
                    <li className="flex gap-2">• <span>Practice speaking clearly and confidently</span></li>
                    <li className="flex gap-2">• <span>Get comfortable with voice-based evaluation</span></li>
                  </ul>
                  <p className="text-xs text-muted-foreground mt-4">
                    <strong>Requirements:</strong> Microphone access will be requested. Ensure you're in a quiet environment for best results.
                  </p>
                </CardContent>
              </Card>

              <Button
                onClick={startInterview}
                disabled={isConnecting}
                className="w-full"
                size="lg"
              >
                {isConnecting ? (
                  <>
                    <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                    Connecting to Interview...
                  </>
                ) : (
                  <>
                    <Mic className="mr-2 h-5 w-5" />
                    Start Voice Interview
                  </>
                )}
              </Button>
            </div>
          ) : (
            <div className="space-y-4">
              <Card className="bg-gradient-to-r from-green-50 to-blue-50 dark:from-green-950/20 dark:to-blue-950/20">
                <CardContent className="pt-6">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      {getStatusIcon()}
                      <div>
                        <p className="font-medium">{status}</p>
                        <p className="text-xs text-muted-foreground">
                          Speak naturally when prompted
                        </p>
                      </div>
                    </div>
                    <Badge variant="secondary" className="animate-pulse">
                      Live
                    </Badge>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="text-base flex items-center gap-2">
                    <Volume2 className="h-5 w-5" />
                    Interview Conversation
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <ScrollArea className="h-[400px] pr-4" ref={scrollRef}>
                    <div className="space-y-4">
                      {transcripts.map((transcript, idx) => (
                        <div
                          key={idx}
                          className={`flex ${transcript.speaker === 'user' ? 'justify-end' : 'justify-start'}`}
                        >
                          <div
                            className={`max-w-[80%] rounded-lg p-4 ${
                              transcript.speaker === 'user'
                                ? 'bg-primary text-primary-foreground'
                                : 'bg-muted'
                            }`}
                          >
                            <p className="text-xs font-semibold mb-1 flex items-center gap-2">
                              {transcript.speaker === 'user' ? (
                                <>
                                  <Mic className="h-3 w-3" />
                                  You
                                </>
                              ) : (
                                <>
                                  <Users className="h-3 w-3" />
                                  Interview Board
                                </>
                              )}
                            </p>
                            <p className="text-sm whitespace-pre-wrap">{transcript.text}</p>
                            <p className="text-xs opacity-70 mt-2">
                              {transcript.timestamp.toLocaleTimeString()}
                            </p>
                          </div>
                        </div>
                      ))}

                      {currentAssistantText && (
                        <div className="flex justify-start">
                          <div className="max-w-[80%] rounded-lg p-4 bg-muted">
                            <p className="text-xs font-semibold mb-1 flex items-center gap-2">
                              <Users className="h-3 w-3" />
                              Interview Board
                            </p>
                            <p className="text-sm whitespace-pre-wrap">{currentAssistantText}</p>
                            <Loader2 className="h-3 w-3 animate-spin mt-2" />
                          </div>
                        </div>
                      )}

                      {currentUserText && (
                        <div className="flex justify-end">
                          <div className="max-w-[80%] rounded-lg p-4 bg-primary text-primary-foreground">
                            <p className="text-xs font-semibold mb-1 flex items-center gap-2">
                              <Mic className="h-3 w-3" />
                              You
                            </p>
                            <p className="text-sm whitespace-pre-wrap">{currentUserText}</p>
                            <Loader2 className="h-3 w-3 animate-spin mt-2" />
                          </div>
                        </div>
                      )}
                    </div>
                  </ScrollArea>
                </CardContent>
              </Card>

              <div className="flex gap-2">
                <Button
                  onClick={endInterview}
                  variant="destructive"
                  className="flex-1"
                >
                  <MicOff className="mr-2 h-4 w-4" />
                  End Interview
                </Button>
              </div>

              <p className="text-xs text-center text-muted-foreground">
                The interview will automatically transcribe your speech. Speak clearly and naturally.
              </p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
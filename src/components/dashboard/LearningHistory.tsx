import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Clock, Calendar, BookOpen, MessageCircle, Search, Filter, Play } from "lucide-react";
import { format } from "date-fns";

interface LearningHistoryProps {
  studentId: string;
  onSessionSelect?: (sessionId: string) => void;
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
}

export default function LearningHistory({ studentId, onSessionSelect }: LearningHistoryProps) {
  const [sessions, setSessions] = useState<Session[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterSubject, setFilterSubject] = useState<string>("all");
  const [filterStatus, setFilterStatus] = useState<string>("all");

  useEffect(() => {
    loadSessions();
  }, [studentId]);

  const loadSessions = async () => {
    try {
      const { data, error } = await supabase
        .from('teaching_sessions')
        .select('*')
        .eq('student_id', studentId)
        .order('started_at', { ascending: false });

      if (error) throw error;
      setSessions((data as any[]) || []);
    } catch (error: any) {
      console.error('Error loading sessions:', error);
      toast.error('Failed to load learning history');
    } finally {
      setLoading(false);
    }
  };

  const filteredSessions = sessions.filter(session => {
    const matchesSearch = session.topic?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         session.subject?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesSubject = filterSubject === "all" || session.subject === filterSubject;
    const matchesStatus = filterStatus === "all" || 
                         (filterStatus === "completed" && session.completed_at) ||
                         (filterStatus === "active" && session.is_active);
    return matchesSearch && matchesSubject && matchesStatus;
  });

  const subjects = Array.from(new Set(sessions.map(s => s.subject)));

  const getStatusBadge = (session: Session) => {
    if (session.is_active) {
      return <Badge variant="secondary" className="bg-green-500/10 text-green-500 border-green-500/20">Active</Badge>;
    }
    if (session.completed_at) {
      return <Badge variant="outline">Completed</Badge>;
    }
    return <Badge variant="secondary">Incomplete</Badge>;
  };

  if (loading) {
    return (
      <Card>
        <CardHeader><Skeleton className="h-6 w-40" /></CardHeader>
        <CardContent className="space-y-3">
          {Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-12 w-full" />)}
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Calendar className="w-5 h-5" />
          Learning History
        </CardTitle>
        <CardDescription>
          All your learning sessions - {sessions.length} total sessions
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Filters */}
        <div className="flex flex-col md:flex-row gap-3">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Search by topic or subject..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>
          <Select value={filterSubject} onValueChange={setFilterSubject}>
            <SelectTrigger className="w-full md:w-[180px]">
              <Filter className="w-4 h-4 mr-2" />
              <SelectValue placeholder="All Subjects" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Subjects</SelectItem>
              {subjects.map(subject => (
                <SelectItem key={subject} value={subject}>{subject}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={filterStatus} onValueChange={setFilterStatus}>
            <SelectTrigger className="w-full md:w-[180px]">
              <SelectValue placeholder="All Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Status</SelectItem>
              <SelectItem value="completed">Completed</SelectItem>
              <SelectItem value="active">Active</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Sessions Timeline */}
        <ScrollArea className="h-[500px] pr-4">
          <div className="space-y-3">
            {filteredSessions.length === 0 ? (
              <div className="text-center py-12 text-muted-foreground">
                <BookOpen className="w-12 h-12 mx-auto mb-3 opacity-50" />
                <p>No sessions found</p>
              </div>
            ) : (
              filteredSessions.map((session) => (
                <Card key={session.id} className="hover:bg-accent/50 transition-colors cursor-pointer" onClick={() => onSessionSelect?.(session.id)}>
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1 space-y-2">
                        <div className="flex items-center gap-2 flex-wrap">
                          <Badge variant="secondary">{session.subject}</Badge>
                          {getStatusBadge(session)}
                          <span className="text-xs text-muted-foreground">
                            {format(new Date(session.started_at), 'PPp')}
                          </span>
                        </div>
                        
                        <h4 className="font-medium">{session.topic || 'General Session'}</h4>
                        
                        <div className="flex items-center gap-4 text-sm text-muted-foreground">
                          <div className="flex items-center gap-1">
                            <Clock className="w-4 h-4" />
                            {session.session_duration_minutes > 0 
                              ? `${session.session_duration_minutes} min`
                              : 'In progress'}
                          </div>
                          <div className="flex items-center gap-1">
                            <MessageCircle className="w-4 h-4" />
                            {session.messages?.length || 0} messages
                          </div>
                        </div>

                        {session.concepts_covered && session.concepts_covered.length > 0 && (
                          <div className="flex flex-wrap gap-1">
                            {session.concepts_covered.slice(0, 5).map((concept, idx) => (
                              <Badge key={idx} variant="outline" className="text-xs">
                                {concept}
                              </Badge>
                            ))}
                            {session.concepts_covered.length > 5 && (
                              <Badge variant="outline" className="text-xs">
                                +{session.concepts_covered.length - 5} more
                              </Badge>
                            )}
                          </div>
                        )}
                      </div>

                      {session.is_active && (
                        <Button size="sm" variant="outline" onClick={() => onSessionSelect?.(session.id)}>
                          <Play className="w-4 h-4 mr-1" />
                          Resume
                        </Button>
                      )}
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </div>
        </ScrollArea>
      </CardContent>
    </Card>
  );
}

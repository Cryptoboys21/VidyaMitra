import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Brain, CheckCircle2, AlertCircle, Clock, BookOpen, TrendingUp, Coins, Sparkles } from "lucide-react";
import { motion } from "framer-motion";

interface ConceptMasteryProps {
  studentId: string;
}

interface ConceptData {
  name: string;
  subject: string;
  timesEncountered: number;
  sessionsWithConcept: number;
  lastSeen: string;
  status: 'mastered' | 'in-progress' | 'struggling';
}

export default function ConceptMastery({ studentId }: ConceptMasteryProps) {
  const [concepts, setConcepts] = useState<ConceptData[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedSubject, setSelectedSubject] = useState<string>('all');

  useEffect(() => {
    loadConcepts();
  }, [studentId]);

  const loadConcepts = async () => {
    try {
      // Load learning paths to get concepts
      const { data: learningPaths, error: pathError } = await supabase
        .from('learning_paths')
        .select('*')
        .eq('student_id', studentId);

      if (pathError) throw pathError;

      // Load teaching sessions to get concept frequency
      const { data: sessions, error: sessionError } = await supabase
        .from('teaching_sessions')
        .select('*')
        .eq('student_id', studentId);

      if (sessionError) throw sessionError;

      // Process concepts
      const conceptMap = new Map<string, ConceptData>();

      // From learning paths (mastered concepts)
      learningPaths?.forEach(path => {
        const mastered = path.concepts_mastered || [];
        mastered.forEach((concept: string) => {
          const key = `${path.subject}-${concept}`;
          if (!conceptMap.has(key)) {
            conceptMap.set(key, {
              name: concept,
              subject: path.subject,
              timesEncountered: 1,
              sessionsWithConcept: 1,
              lastSeen: path.last_activity_at,
              status: 'mastered'
            });
          }
        });

        // In progress concepts
        const struggling = path.concepts_struggling || [];
        struggling.forEach((concept: string) => {
          const key = `${path.subject}-${concept}`;
          if (!conceptMap.has(key)) {
            conceptMap.set(key, {
              name: concept,
              subject: path.subject,
              timesEncountered: 1,
              sessionsWithConcept: 1,
              lastSeen: path.last_activity_at,
              status: 'struggling'
            });
          }
        });
      });

      // From teaching sessions (all concepts covered)
      sessions?.forEach(session => {
        const covered = session.concepts_covered || [];
        covered.forEach((concept: string) => {
          const key = `${session.subject}-${concept}`;
          if (conceptMap.has(key)) {
            const existing = conceptMap.get(key)!;
            existing.timesEncountered += 1;
            existing.sessionsWithConcept += 1;
            existing.lastSeen = session.last_interaction_at;
          } else {
            conceptMap.set(key, {
              name: concept,
              subject: session.subject,
              timesEncountered: 1,
              sessionsWithConcept: 1,
              lastSeen: session.last_interaction_at,
              status: 'in-progress'
            });
          }
        });
      });

      const conceptList = Array.from(conceptMap.values())
        .sort((a, b) => new Date(b.lastSeen).getTime() - new Date(a.lastSeen).getTime());

      setConcepts(conceptList);
    } catch (error: any) {
      console.error('Error loading concepts:', error);
      toast.error('Failed to load concept mastery');
    } finally {
      setLoading(false);
    }
  };

  const subjects = Array.from(new Set(concepts.map(c => c.subject)));
  const filteredConcepts = selectedSubject === 'all' 
    ? concepts 
    : concepts.filter(c => c.subject === selectedSubject);

  const masteredCount = filteredConcepts.filter(c => c.status === 'mastered').length;
  const inProgressCount = filteredConcepts.filter(c => c.status === 'in-progress').length;
  const strugglingCount = filteredConcepts.filter(c => c.status === 'struggling').length;

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'mastered':
        return <CheckCircle2 className="w-4 h-4 text-green-500" />;
      case 'struggling':
        return <AlertCircle className="w-4 h-4 text-red-500" />;
      default:
        return <Clock className="w-4 h-4 text-yellow-500" />;
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'mastered':
        return <Badge className="bg-green-500/10 text-green-500 border-green-500/20">Mastered</Badge>;
      case 'struggling':
        return <Badge className="bg-red-500/10 text-red-500 border-red-500/20">Needs Review</Badge>;
      default:
        return <Badge className="bg-yellow-500/10 text-yellow-500 border-yellow-500/20">In Progress</Badge>;
    }
  };

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Loading...</CardTitle>
        </CardHeader>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Brain className="w-5 h-5" />
          Concept Mastery Tracker
        </CardTitle>
        <CardDescription>
          Track your understanding of {concepts.length} concepts across all subjects
        </CardDescription>
        <div className="flex items-center gap-2 text-sm bg-gradient-to-r from-yellow-500/10 to-amber-500/10 p-3 rounded-lg border border-yellow-500/20 mt-2">
          <Coins className="h-4 w-4 text-yellow-500" />
          <span className="text-yellow-700 dark:text-yellow-300">
            <strong>Mastered {masteredCount} concepts!</strong> Each mastery earns you EduCoins.
          </span>
          <Sparkles className="h-4 w-4 text-yellow-500" />
        </div>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Overall Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card className="bg-green-500/5 border-green-500/20">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Mastered</p>
                  <p className="text-3xl font-bold text-green-500">{masteredCount}</p>
                </div>
                <CheckCircle2 className="w-8 h-8 text-green-500" />
              </div>
            </CardContent>
          </Card>

          <Card className="bg-yellow-500/5 border-yellow-500/20">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">In Progress</p>
                  <p className="text-3xl font-bold text-yellow-500">{inProgressCount}</p>
                </div>
                <Clock className="w-8 h-8 text-yellow-500" />
              </div>
            </CardContent>
          </Card>

          <Card className="bg-red-500/5 border-red-500/20">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Needs Review</p>
                  <p className="text-3xl font-bold text-red-500">{strugglingCount}</p>
                </div>
                <AlertCircle className="w-8 h-8 text-red-500" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Subject Tabs */}
        <Tabs value={selectedSubject} onValueChange={setSelectedSubject}>
          <TabsList className="w-full flex-wrap h-auto">
            <TabsTrigger value="all">All Subjects ({concepts.length})</TabsTrigger>
            {subjects.map(subject => (
              <TabsTrigger key={subject} value={subject}>
                {subject} ({concepts.filter(c => c.subject === subject).length})
              </TabsTrigger>
            ))}
          </TabsList>

          <TabsContent value={selectedSubject} className="space-y-3 mt-4">
            {filteredConcepts.length === 0 ? (
              <div className="text-center py-12 text-muted-foreground">
                <BookOpen className="w-12 h-12 mx-auto mb-3 opacity-50" />
                <p>No concepts tracked yet</p>
                <p className="text-sm mt-2">Start learning to see your progress!</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {filteredConcepts.map((concept, idx) => (
                  <Card key={idx} className="hover:bg-accent/50 transition-colors">
                    <CardContent className="p-4 space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2">
                          {getStatusIcon(concept.status)}
                          <h4 className="font-medium capitalize">{concept.name}</h4>
                        </div>
                        {getStatusBadge(concept.status)}
                      </div>

                      <div className="space-y-2">
                        <div className="flex items-center justify-between text-sm text-muted-foreground">
                          <span>Mastery Level</span>
                          <span>{Math.min(100, concept.timesEncountered * 20)}%</span>
                        </div>
                        <Progress value={Math.min(100, concept.timesEncountered * 20)} />
                      </div>

                      <div className="flex items-center justify-between text-xs text-muted-foreground">
                        <span>{concept.sessionsWithConcept} sessions</span>
                        <span>Last seen: {new Date(concept.lastSeen).toLocaleDateString()}</span>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}

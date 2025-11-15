import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  Calendar, 
  CheckCircle2, 
  Clock, 
  Target, 
  TrendingUp,
  BookOpen,
  AlertCircle
} from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { format, differenceInDays } from 'date-fns';

interface StudyRoadmap {
  id: string;
  student_id: string;
  target_exam_year: number;
  preparation_start_date: string;
  daily_study_hours: number;
  current_phase: string | null;
  phase_wise_plan: any;
  roadmap_data: any;
  daily_timetable: any;
  revision_cycles: any;
  mock_test_schedule: any;
  syllabus_completion_percentage: any;
  current_knowledge_level: string | null;
  optional_subject: string | null;
  is_working_professional: boolean | null;
}

export const StudyRoadmapViewer = () => {
  const [roadmap, setRoadmap] = useState<StudyRoadmap | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedPhase, setSelectedPhase] = useState(0);
  const { toast } = useToast();

  useEffect(() => {
    fetchRoadmap();
  }, []);

  const fetchRoadmap = async () => {
    setLoading(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      const { data, error } = await supabase
        .from('upsc_study_roadmap')
        .select('*')
        .eq('student_id', user.id)
        .order('created_at', { ascending: false })
        .limit(1)
        .single();

      if (error && error.code !== 'PGRST116') throw error;
      setRoadmap(data);
    } catch (error) {
      console.error('Error fetching roadmap:', error);
      toast({
        title: 'Error',
        description: 'Failed to load study roadmap',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center p-12">
        <div className="text-center">
          <Clock className="h-12 w-12 animate-spin mx-auto mb-4 text-muted-foreground" />
          <p className="text-muted-foreground">Loading your study roadmap...</p>
        </div>
      </div>
    );
  }

  if (!roadmap) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>No Study Roadmap Found</CardTitle>
          <CardDescription>Create a personalized study roadmap to start your preparation</CardDescription>
        </CardHeader>
        <CardContent>
          <Button onClick={() => window.location.href = '/dashboard'}>
            Create Roadmap
          </Button>
        </CardContent>
      </Card>
    );
  }

  const examDate = new Date(roadmap.target_exam_year, 11, 31); // Dec 31 of exam year
  const daysRemaining = differenceInDays(examDate, new Date());
  const phases = roadmap.phase_wise_plan?.phases || [];
  const completionPercentage = roadmap.syllabus_completion_percentage?.overall || 0;

  return (
    <div className="space-y-6">
      {/* Header Stats */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="pb-3">
            <CardDescription>Target Exam Year</CardDescription>
            <CardTitle className="text-lg flex items-center gap-2">
              <Calendar className="h-5 w-5" />
              {roadmap.target_exam_year}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">{daysRemaining} days remaining</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardDescription>Overall Progress</CardDescription>
            <CardTitle className="text-lg flex items-center gap-2">
              <TrendingUp className="h-5 w-5" />
              {completionPercentage}%
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Progress value={completionPercentage} className="h-2" />
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardDescription>Current Phase</CardDescription>
            <CardTitle className="text-lg flex items-center gap-2">
              <Target className="h-5 w-5" />
              {roadmap.current_phase || 'Foundation'}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">Daily: {roadmap.daily_study_hours}h</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardDescription>Knowledge Level</CardDescription>
            <CardTitle className="text-lg flex items-center gap-2">
              <BookOpen className="h-5 w-5" />
              {roadmap.current_knowledge_level || 'Beginner'}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">
              {roadmap.is_working_professional ? 'Working Professional' : 'Full-time Student'}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Study Phases */}
      {phases.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Study Phases</CardTitle>
            <CardDescription>Your preparation is divided into focused phases</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 md:grid-cols-2">
              {phases.map((phase: any, idx: number) => (
                <Card key={idx}>
                  <CardHeader>
                    <CardTitle className="text-base">{phase.phase_name || `Phase ${idx + 1}`}</CardTitle>
                    <CardDescription>{phase.duration || phase.weeks} weeks</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <p className="text-sm text-muted-foreground">{phase.focus || phase.description}</p>
                    {phase.subjects_covered && (
                      <div className="flex flex-wrap gap-2">
                        {phase.subjects_covered.map((subject: string, i: number) => (
                          <Badge key={i} variant="secondary">{subject}</Badge>
                        ))}
                      </div>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Daily Timetable */}
      {roadmap.daily_timetable && (
        <Card>
          <CardHeader>
            <CardTitle>Daily Timetable</CardTitle>
            <CardDescription>Recommended daily study schedule</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {Object.entries(roadmap.daily_timetable).map(([timeSlot, activity]: [string, any]) => (
                <div key={timeSlot} className="flex items-center justify-between p-3 rounded-lg border">
                  <div className="flex items-center gap-3">
                    <Clock className="h-4 w-4 text-muted-foreground" />
                    <span className="font-medium">{timeSlot}</span>
                  </div>
                  <span className="text-sm text-muted-foreground">{activity}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Mock Test Schedule */}
      {roadmap.mock_test_schedule && (
        <Card>
          <CardHeader>
            <CardTitle>Mock Test Schedule</CardTitle>
            <CardDescription>Plan your practice tests strategically</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {Object.entries(roadmap.mock_test_schedule).map(([month, tests]: [string, any]) => (
                <div key={month} className="p-3 rounded-lg border">
                  <h3 className="font-semibold mb-2">{month}</h3>
                  <div className="space-y-1 ml-4">
                    {Array.isArray(tests) ? tests.map((test: string, idx: number) => (
                      <p key={idx} className="text-sm text-muted-foreground">• {test}</p>
                    )) : <p className="text-sm text-muted-foreground">{tests}</p>}
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Revision Cycles */}
      {roadmap.revision_cycles && (
        <Card>
          <CardHeader>
            <CardTitle>Revision Cycles</CardTitle>
            <CardDescription>Systematic revision schedule</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid gap-3 md:grid-cols-3">
              {Object.entries(roadmap.revision_cycles).map(([cycle, details]: [string, any]) => (
                <div key={cycle} className="p-4 rounded-lg bg-primary/5 border border-primary/20">
                  <h3 className="font-semibold mb-2 capitalize">{cycle.replace('_', ' ')}</h3>
                  <p className="text-sm text-muted-foreground">{details}</p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Roadmap Data - General Information */}
      {roadmap.roadmap_data && (
        <Card>
          <CardHeader>
            <CardTitle>Additional Information</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="prose prose-sm max-w-none">
              <pre className="text-xs bg-muted p-4 rounded-lg overflow-auto">
                {JSON.stringify(roadmap.roadmap_data, null, 2)}
              </pre>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};
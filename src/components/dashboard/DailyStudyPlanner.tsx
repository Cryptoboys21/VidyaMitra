import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Calendar, BookOpen, TrendingUp, CheckCircle2, Clock, Newspaper } from 'lucide-react';
import { useToast } from '@/components/ui/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';

interface DailyStudyPlannerProps {
  userId: string;
}

interface CurrentAffair {
  id: string;
  date: string;
  category: string;
  content: any;
}

interface Roadmap {
  phases: Array<{
    name: string;
    durationWeeks: number;
    focus: string[];
    weeklySchedule: any;
  }>;
  milestones: Array<{
    week: number;
    target: string;
  }>;
  mockTestSchedule: Array<{
    week: number;
    type: string;
    papers: string[];
  }>;
}

const DailyStudyPlanner: React.FC<DailyStudyPlannerProps> = ({ userId }) => {
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [currentAffairs, setCurrentAffairs] = useState<CurrentAffair[]>([]);
  const [roadmap, setRoadmap] = useState<Roadmap | null>(null);
  const [examDate, setExamDate] = useState<string>('');
  const [todaysTasks, setTodaysTasks] = useState<any[]>([]);

  useEffect(() => {
    loadData();
  }, [userId]);

  const loadData = async () => {
    try {
      // Load current affairs
      const { data: affairs } = await supabase
        .from('upsc_current_affairs')
        .select('*')
        .eq('user_id', userId)
        .order('date', { ascending: false })
        .limit(7);

      if (affairs) setCurrentAffairs(affairs);

      // Load study roadmap
      const { data: roadmapData } = await supabase
        .from('upsc_study_roadmaps')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(1)
        .single();

      if (roadmapData) {
        const roadmapObj = typeof roadmapData.roadmap_data === 'string' 
          ? JSON.parse(roadmapData.roadmap_data) 
          : roadmapData.roadmap_data;
        setRoadmap(roadmapObj as Roadmap);
        setExamDate(roadmapData.exam_date as string);
        generateTodaysTasks(roadmapObj as Roadmap);
      }
    } catch (error) {
      console.error('Error loading data:', error);
    }
  };

  const generateTodaysTasks = (roadmapData: Roadmap) => {
    const today = new Date().toLocaleDateString('en-US', { weekday: 'long' }).toLowerCase();
    const currentPhase = roadmapData.phases[0]; // Simplified: use first phase
    const todaySchedule = currentPhase?.weeklySchedule?.[today];

    if (todaySchedule) {
      const tasks = [
        ...(todaySchedule.subjects || []).map((s: string) => ({
          type: 'study',
          subject: s,
          duration: '2 hours',
          completed: false
        })),
        ...(todaySchedule.tasks || []).map((t: string) => ({
          type: 'task',
          description: t,
          completed: false
        }))
      ];
      setTodaysTasks(tasks);
    }
  };

  const fetchCurrentAffairs = async (category: string = 'General') => {
    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke('fetch-current-affairs', {
        body: { category, date: new Date().toISOString().split('T')[0] }
      });

      if (error) throw error;

      toast({
        title: "Current Affairs Updated",
        description: "Latest updates have been fetched successfully",
      });

      loadData();
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const generateRoadmap = async () => {
    if (!examDate) {
      toast({
        title: "Exam Date Required",
        description: "Please set your exam date first",
        variant: "destructive",
      });
      return;
    }

    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke('generate-study-roadmap', {
        body: { 
          examDate,
          subjects: ['History', 'Polity', 'Economy', 'Geography', 'Environment', 'Science & Tech'],
          currentProgress: {}
        }
      });

      if (error) throw error;

      toast({
        title: "Roadmap Generated",
        description: `${data.daysRemaining} days study plan created`,
      });

      loadData();
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const toggleTaskCompletion = (index: number) => {
    setTodaysTasks(prev => 
      prev.map((task, i) => 
        i === index ? { ...task, completed: !task.completed } : task
      )
    );
  };

  const completedTasks = todaysTasks.filter(t => t.completed).length;
  const progressPercentage = todaysTasks.length > 0 
    ? (completedTasks / todaysTasks.length) * 100 
    : 0;

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Calendar className="w-5 h-5" />
            Daily Study Planner
          </CardTitle>
          <CardDescription>
            Personalized study schedule with current affairs integration
          </CardDescription>
        </CardHeader>
      </Card>

      <Tabs defaultValue="today" className="w-full">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="today">Today's Plan</TabsTrigger>
          <TabsTrigger value="roadmap">Study Roadmap</TabsTrigger>
          <TabsTrigger value="current-affairs">Current Affairs</TabsTrigger>
        </TabsList>

        <TabsContent value="today" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Today's Tasks</CardTitle>
              <Progress value={progressPercentage} className="mt-2" />
              <p className="text-sm text-muted-foreground mt-2">
                {completedTasks} of {todaysTasks.length} tasks completed
              </p>
            </CardHeader>
            <CardContent className="space-y-3">
              {todaysTasks.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <BookOpen className="w-12 h-12 mx-auto mb-3 opacity-50" />
                  <p>No study plan yet. Generate a roadmap to get started!</p>
                  <div className="mt-4">
                    <input
                      type="date"
                      value={examDate}
                      onChange={(e) => setExamDate(e.target.value)}
                      className="px-3 py-2 border rounded mr-2"
                      min={new Date().toISOString().split('T')[0]}
                    />
                    <Button onClick={generateRoadmap} disabled={loading}>
                      {loading ? 'Generating...' : 'Generate Roadmap'}
                    </Button>
                  </div>
                </div>
              ) : (
                todaysTasks.map((task, index) => (
                  <div
                    key={index}
                    className="flex items-start gap-3 p-3 border rounded-lg hover:bg-accent/50 transition-colors cursor-pointer"
                    onClick={() => toggleTaskCompletion(index)}
                  >
                    <CheckCircle2 
                      className={`w-5 h-5 mt-0.5 ${
                        task.completed 
                          ? 'text-green-500 fill-green-500' 
                          : 'text-muted-foreground'
                      }`}
                    />
                    <div className="flex-1">
                      <p className={task.completed ? 'line-through text-muted-foreground' : ''}>
                        {task.type === 'study' ? (
                          <>
                            <Badge variant="secondary" className="mr-2">{task.subject}</Badge>
                            {task.duration}
                          </>
                        ) : (
                          task.description
                        )}
                      </p>
                    </div>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="roadmap" className="space-y-4">
          {roadmap ? (
            <>
              {roadmap.phases.map((phase, idx) => (
                <Card key={idx}>
                  <CardHeader>
                    <CardTitle className="text-lg">{phase.name}</CardTitle>
                    <CardDescription>
                      {phase.durationWeeks} weeks • Focus: {phase.focus.join(', ')}
                    </CardDescription>
                  </CardHeader>
                </Card>
              ))}

              <Card>
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <TrendingUp className="w-5 h-5" />
                    Milestones
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  {roadmap.milestones.map((milestone, idx) => (
                    <div key={idx} className="flex items-center gap-3 p-2 border-l-2 border-primary pl-3">
                      <Badge variant="outline">Week {milestone.week}</Badge>
                      <span>{milestone.target}</span>
                    </div>
                  ))}
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <Clock className="w-5 h-5" />
                    Mock Test Schedule
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  {roadmap.mockTestSchedule.map((test, idx) => (
                    <div key={idx} className="flex items-center gap-3 p-2 border rounded">
                      <Badge>Week {test.week}</Badge>
                      <Badge variant="secondary">{test.type}</Badge>
                      <span className="text-sm text-muted-foreground">
                        {test.papers.join(', ')}
                      </span>
                    </div>
                  ))}
                </CardContent>
              </Card>
            </>
          ) : (
            <Card>
              <CardContent className="text-center py-8">
                <BookOpen className="w-12 h-12 mx-auto mb-3 opacity-50" />
                <p className="text-muted-foreground mb-4">No roadmap generated yet</p>
                <div>
                  <input
                    type="date"
                    value={examDate}
                    onChange={(e) => setExamDate(e.target.value)}
                    className="px-3 py-2 border rounded mr-2"
                    min={new Date().toISOString().split('T')[0]}
                  />
                  <Button onClick={generateRoadmap} disabled={loading}>
                    {loading ? 'Generating...' : 'Generate Roadmap'}
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="current-affairs" className="space-y-4">
          <div className="flex gap-2 mb-4">
            <Button onClick={() => fetchCurrentAffairs('General')} disabled={loading}>
              <Newspaper className="w-4 h-4 mr-2" />
              Fetch Today's Affairs
            </Button>
            <Button onClick={() => fetchCurrentAffairs('Economy')} variant="outline" disabled={loading}>
              Economy
            </Button>
            <Button onClick={() => fetchCurrentAffairs('Polity')} variant="outline" disabled={loading}>
              Polity
            </Button>
            <Button onClick={() => fetchCurrentAffairs('International')} variant="outline" disabled={loading}>
              International
            </Button>
          </div>

          {currentAffairs.length === 0 ? (
            <Card>
              <CardContent className="text-center py-8">
                <Newspaper className="w-12 h-12 mx-auto mb-3 opacity-50" />
                <p className="text-muted-foreground">No current affairs loaded yet</p>
              </CardContent>
            </Card>
          ) : (
            currentAffairs.map((affair) => (
              <Card key={affair.id}>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-lg">
                      {new Date(affair.date).toLocaleDateString('en-US', {
                        weekday: 'long',
                        year: 'numeric',
                        month: 'long',
                        day: 'numeric'
                      })}
                    </CardTitle>
                    <Badge>{affair.category}</Badge>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  {affair.content?.items?.map((item: any, idx: number) => (
                    <div key={idx} className="border-l-2 border-primary pl-4">
                      <h4 className="font-semibold mb-2">{item.title}</h4>
                      <p className="text-sm text-muted-foreground mb-2">{item.summary}</p>
                      {item.keyPoints && item.keyPoints.length > 0 && (
                        <div className="mt-2">
                          <p className="text-xs font-semibold mb-1">Key Points:</p>
                          <ul className="text-xs text-muted-foreground list-disc list-inside">
                            {item.keyPoints.map((point: string, i: number) => (
                              <li key={i}>{point}</li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  ))}
                </CardContent>
              </Card>
            ))
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default DailyStudyPlanner;

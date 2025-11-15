import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  BookOpen, 
  FileText, 
  Newspaper, 
  Map, 
  Target,
  TrendingUp,
  Calendar,
  Award,
  Clock,
  PenTool,
  CheckCircle2,
  Brain,
  Zap,
  Users
} from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import AnswerWritingInterface from './AnswerWritingInterface';
import { CurrentAffairsViewer } from './CurrentAffairsViewer';
import { StudyRoadmapViewer } from './StudyRoadmapViewer';
import { PrelimsTestInterface } from './PrelimsTestInterface';
import EssayWritingInterface from './EssayWritingInterface';
import MockInterviewInterface from './MockInterviewInterface';
import VoiceInterviewInterface from './VoiceInterviewInterface';
import DailyStudyPlanner from './DailyStudyPlanner';
import TutorCard from './TutorCard';
import { Mic } from 'lucide-react';

export const UPSCDashboard = () => {
  const [activeTab, setActiveTab] = useState('overview');
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [selectedTest, setSelectedTest] = useState<string | null>(null);
  const [userId, setUserId] = useState<string>('');
  const { toast } = useToast();

  useEffect(() => {
    loadDashboardStats();
    loadUserId();
  }, []);

  const loadUserId = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (user) setUserId(user.id);
  };

  const loadDashboardStats = async () => {
    setLoading(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      // Load recent tests
      const { data: tests } = await supabase
        .from('upsc_prelims_tests')
        .select('*')
        .eq('student_id', user.id)
        .order('created_at', { ascending: false })
        .limit(5);

      // Load answer practices
      const { data: answers } = await supabase
        .from('upsc_answer_practice')
        .select('*')
        .eq('student_id', user.id)
        .order('created_at', { ascending: false })
        .limit(5);

      // Load roadmap
      const { data: roadmap } = await supabase
        .from('upsc_study_roadmap')
        .select('*')
        .eq('student_id', user.id)
        .order('created_at', { ascending: false })
        .limit(1)
        .single();

      // Load current affairs count
      const { count: affairsCount } = await supabase
        .from('upsc_current_affairs')
        .select('*', { count: 'exact', head: true })
        .gte('date', new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]);

      setStats({
        tests: tests || [],
        answers: answers || [],
        roadmap: roadmap || null,
        affairsCount: affairsCount || 0,
        testsCompleted: tests?.filter(t => t.status === 'completed').length || 0,
        avgScore: tests?.length > 0 
          ? tests.filter(t => t.status === 'completed').reduce((acc, t) => acc + ((t.score || 0) / 2), 0) / tests.filter(t => t.status === 'completed').length 
          : 0,
        answersWritten: answers?.length || 0,
        roadmapProgress: (roadmap?.syllabus_completion_percentage as any)?.overall || 0,
      });
    } catch (error) {
      console.error('Error loading stats:', error);
      toast({
        title: 'Error',
        description: 'Failed to load dashboard statistics',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const startNewTest = async (examType: string, subjects: string[]) => {
    try {
      const { data, error } = await supabase.functions.invoke('generate-prelims-test', {
        body: {
          exam_type: examType,
          subjects,
          num_questions: 100,
          difficulty: 'mixed',
          test_type: 'full',
        },
      });

      if (error) throw error;
      setSelectedTest(data.test.id);
      setActiveTab('tests');
    } catch (error) {
      console.error('Error generating test:', error);
      toast({
        title: 'Error',
        description: 'Failed to generate test',
        variant: 'destructive',
      });
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center p-12">
        <div className="text-center">
          <Clock className="h-12 w-12 animate-spin mx-auto mb-4 text-muted-foreground" />
          <p className="text-muted-foreground">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  const upscSubjects = [
    { id: 'history', name: 'History', icon: BookOpen },
    { id: 'geography', name: 'Geography', icon: Map },
    { id: 'polity', name: 'Polity & Governance', icon: Target },
    { id: 'economy', name: 'Economy', icon: TrendingUp },
    { id: 'environment', name: 'Environment & Ecology', icon: Brain },
    { id: 'science-tech', name: 'Science & Technology', icon: Zap },
    { id: 'ethics', name: 'Ethics & Integrity', icon: Award },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">UPSC/MPSC Preparation Dashboard</h1>
          <p className="text-muted-foreground">Your comprehensive civil services preparation platform</p>
        </div>
        <Badge variant="secondary" className="text-lg px-4 py-2">
          <Calendar className="h-4 w-4 mr-2" />
          {new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}
        </Badge>
      </div>

      {/* Quick Stats */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="pb-3">
            <CardDescription>Tests Completed</CardDescription>
            <CardTitle className="text-3xl flex items-center gap-2">
              <CheckCircle2 className="h-6 w-6 text-green-500" />
              {stats.testsCompleted}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">
              Avg Score: {stats.avgScore.toFixed(1)}%
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardDescription>Answers Written</CardDescription>
            <CardTitle className="text-3xl flex items-center gap-2">
              <PenTool className="h-6 w-6 text-blue-500" />
              {stats.answersWritten}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">
              Keep practicing daily
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardDescription>Study Progress</CardDescription>
            <CardTitle className="text-3xl flex items-center gap-2">
              <Target className="h-6 w-6 text-purple-500" />
              {stats.roadmapProgress}%
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">
              {stats.roadmap ? 'On track' : 'Create roadmap'}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardDescription>Current Affairs</CardDescription>
            <CardTitle className="text-3xl flex items-center gap-2">
              <Newspaper className="h-6 w-6 text-orange-500" />
              {stats.affairsCount}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">
              New this month
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Main Content Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="grid w-full grid-cols-8">
          <TabsTrigger value="overview">
            <BookOpen className="h-4 w-4 mr-2" />
            Overview
          </TabsTrigger>
          <TabsTrigger value="planner">
            <Calendar className="h-4 w-4 mr-2" />
            Planner
          </TabsTrigger>
          <TabsTrigger value="tutors">
            <Brain className="h-4 w-4 mr-2" />
            AI Tutors
          </TabsTrigger>
          <TabsTrigger value="tests">
            <FileText className="h-4 w-4 mr-2" />
            Prelims Tests
          </TabsTrigger>
          <TabsTrigger value="answers">
            <PenTool className="h-4 w-4 mr-2" />
            Answer Writing
          </TabsTrigger>
          <TabsTrigger value="essays">
            <FileText className="h-4 w-4 mr-2" />
            Essay Writing
          </TabsTrigger>
          <TabsTrigger value="interview">
            <Users className="h-4 w-4 mr-2" />
            Interview
          </TabsTrigger>
          <TabsTrigger value="roadmap">
            <Map className="h-4 w-4 mr-2" />
            Study Roadmap
          </TabsTrigger>
        </TabsList>

        {/* Overview Tab */}
        <TabsContent value="overview" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Quick Start</CardTitle>
              <CardDescription>Jump into your preparation journey</CardDescription>
            </CardHeader>
            <CardContent className="grid gap-4 md:grid-cols-2">
              <Button 
                size="lg" 
                className="h-auto py-4"
                onClick={() => startNewTest('UPSC', ['History', 'Geography', 'Polity', 'Economy'])}
              >
                <FileText className="h-5 w-5 mr-2" />
                <div className="text-left">
                  <div className="font-bold">Start Prelims Mock Test</div>
                  <div className="text-xs opacity-80">Full length 100 questions</div>
                </div>
              </Button>

              <Button 
                size="lg" 
                variant="outline"
                className="h-auto py-4"
                onClick={() => setActiveTab('answers')}
              >
                <PenTool className="h-5 w-5 mr-2" />
                <div className="text-left">
                  <div className="font-bold">Practice Answer Writing</div>
                  <div className="text-xs opacity-80">Mains preparation</div>
                </div>
              </Button>
            </CardContent>
          </Card>

          {/* Recent Activity */}
          <div className="grid gap-6 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Recent Tests</CardTitle>
              </CardHeader>
              <CardContent>
                {stats.tests.length > 0 ? (
                  <div className="space-y-3">
                    {stats.tests.slice(0, 3).map((test: any) => (
                      <div key={test.id} className="flex items-center justify-between p-3 rounded-lg border">
                        <div>
                          <p className="font-medium">{test.exam_type} - {test.test_type}</p>
                          <p className="text-sm text-muted-foreground">
                            {new Date(test.created_at).toLocaleDateString()}
                          </p>
                        </div>
                        {test.status === 'completed' && (
                          <Badge variant={test.percentage >= 60 ? 'default' : 'secondary'}>
                            {test.percentage.toFixed(1)}%
                          </Badge>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground text-center py-4">
                    No tests taken yet. Start your first test!
                  </p>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Recent Answers</CardTitle>
              </CardHeader>
              <CardContent>
                {stats.answers.length > 0 ? (
                  <div className="space-y-3">
                    {stats.answers.slice(0, 3).map((answer: any) => (
                      <div key={answer.id} className="flex items-center justify-between p-3 rounded-lg border">
                        <div>
                          <p className="font-medium">{answer.question_text.substring(0, 50)}...</p>
                          <p className="text-sm text-muted-foreground">
                            {new Date(answer.created_at).toLocaleDateString()}
                          </p>
                        </div>
                        {answer.score && (
                          <Badge>{answer.score}/20</Badge>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground text-center py-4">
                    No answers written yet. Start practicing!
                  </p>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* AI Tutors Tab */}
        <TabsContent value="tutors" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>AI Subject Tutors</CardTitle>
              <CardDescription>Get personalized guidance from specialized AI tutors for each subject</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {upscSubjects.map((subject) => (
                  <Card key={subject.id} className="cursor-pointer hover:shadow-lg transition-shadow">
                    <CardHeader>
                      <div className="flex items-center gap-3">
                        <subject.icon className="h-8 w-8 text-primary" />
                        <CardTitle className="text-lg">{subject.name}</CardTitle>
                      </div>
                    </CardHeader>
                    <CardContent>
                      <Button 
                        className="w-full"
                        onClick={() => {
                          // Navigate to tutor - you can implement this based on your routing
                          toast({
                            title: `${subject.name} Tutor`,
                            description: 'Starting tutor session...',
                          });
                        }}
                      >
                        <Brain className="h-4 w-4 mr-2" />
                        Start Learning
                      </Button>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Daily Study Planner Tab */}
        <TabsContent value="planner">
          {userId && <DailyStudyPlanner userId={userId} />}
        </TabsContent>

        {/* Tests Tab */}
        <TabsContent value="tests" className="space-y-6">
          {selectedTest ? (
            <PrelimsTestInterface 
              testId={selectedTest} 
              onComplete={() => {
                setSelectedTest(null);
                loadDashboardStats();
              }}
            />
          ) : (
            <Card>
              <CardHeader>
                <CardTitle>Prelims Mock Tests</CardTitle>
                <CardDescription>Practice with full-length mock tests following official exam pattern</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="grid gap-4 md:grid-cols-2">
                  <Button
                    size="lg"
                    className="h-auto py-6"
                    onClick={() => startNewTest('UPSC', ['History', 'Geography', 'Polity', 'Economy', 'Environment', 'Science & Technology'])}
                  >
                    <div className="text-left">
                      <div className="font-bold text-lg">UPSC Full Test</div>
                      <div className="text-sm opacity-80">100 Questions • 120 Minutes</div>
                    </div>
                  </Button>

                  <Button
                    size="lg"
                    variant="outline"
                    className="h-auto py-6"
                    onClick={() => startNewTest('MPSC', ['History', 'Geography', 'Polity', 'Economy', 'Marathi'])}
                  >
                    <div className="text-left">
                      <div className="font-bold text-lg">MPSC Full Test</div>
                      <div className="text-sm opacity-80">100 Questions • 120 Minutes</div>
                    </div>
                  </Button>
                </div>

                {/* Previous Tests */}
                {stats.tests.length > 0 && (
                  <div className="space-y-3">
                    <h3 className="font-semibold">Previous Tests</h3>
                    {stats.tests.map((test: any) => (
                      <div key={test.id} className="flex items-center justify-between p-4 rounded-lg border">
                        <div>
                          <p className="font-medium">{test.exam_type} - {test.test_type}</p>
                          <p className="text-sm text-muted-foreground">
                            {new Date(test.created_at).toLocaleDateString()} • {test.subjects.join(', ')}
                          </p>
                        </div>
                        <div className="flex items-center gap-3">
                          {test.status === 'completed' ? (
                            <>
                              <div className="text-right">
                                <p className="font-bold">{test.score.toFixed(1)}/200</p>
                                <p className="text-sm text-muted-foreground">{test.percentage.toFixed(1)}%</p>
                              </div>
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => setSelectedTest(test.id)}
                              >
                                View Results
                              </Button>
                            </>
                          ) : (
                            <Button
                              size="sm"
                              onClick={() => setSelectedTest(test.id)}
                            >
                              Resume
                            </Button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          )}
        </TabsContent>

        {/* Answer Writing Tab */}
        <TabsContent value="answers">
          <AnswerWritingInterface subject="General" />
        </TabsContent>

        {/* Essay Writing Tab */}
        <TabsContent value="essays">
          <EssayWritingInterface />
        </TabsContent>

        {/* Mock Interview Tab */}
        <TabsContent value="interview">
          <Tabs defaultValue="text" className="space-y-4">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="text">Text Interview</TabsTrigger>
              <TabsTrigger value="voice">Voice Interview</TabsTrigger>
            </TabsList>
            <TabsContent value="text">
              <MockInterviewInterface />
            </TabsContent>
            <TabsContent value="voice">
              <VoiceInterviewInterface />
            </TabsContent>
          </Tabs>
        </TabsContent>

        {/* Roadmap Tab */}
        <TabsContent value="roadmap">
          <StudyRoadmapViewer />
        </TabsContent>
      </Tabs>
    </div>
  );
};
import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { 
  Calendar, 
  Target, 
  TrendingUp,
  BookOpen,
  AlertCircle,
  CheckCircle2,
  Clock,
  Brain,
  Zap,
  RefreshCw,
  Loader2,
  Dna,
  Sparkles
} from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { format, differenceInDays, addDays } from 'date-fns';

interface StudentContext {
  learningPace: string;
  avgVelocity: number;
  consistencyScore: number;
  difficultyLevel: number;
  weakAreas: { topic: string; score: number }[];
  masteredTopics: string[];
  totalMastered: number;
  totalWeak: number;
  daysUntilExam: number;
  weeksUntilExam: number;
  // DNA insights
  dnaInsights?: {
    preferredLearningStyle: string;
    optimalSessionLength: string;
    recommendedTimeOfDay: string;
    paceAdjustment: string;
    revisionFrequency: string;
    specialConsiderations: string[];
  };
  top5Patterns?: { name: string; confidence: number }[];
}

interface WeekPlan {
  week_number: number;
  theme: string;
  primary_topics: string[];
  activities: { day: string; focus: string; hours: number; type: string }[];
  milestone: string;
  is_revision_week: boolean;
}

interface RoadmapData {
  summary: {
    total_weeks: number;
    daily_hours: number;
    focus_areas: string[];
    strategy: string;
  };
  weeks: WeekPlan[];
  daily_schedule: {
    morning: { activity: string; duration_hours: number };
    afternoon: { activity: string; duration_hours: number };
    evening: { activity: string; duration_hours: number };
  };
  practice_tests: { week: number; test_type: string; topics_covered: string[] }[];
  dna_adaptations?: string[];
  recommendations: string[];
}

interface AdaptiveRoadmapDashboardProps {
  studentId: string;
  defaultSubject?: string;
}

export const AdaptiveRoadmapDashboard = ({ studentId, defaultSubject }: AdaptiveRoadmapDashboardProps) => {
  const [roadmap, setRoadmap] = useState<RoadmapData | null>(null);
  const [studentContext, setStudentContext] = useState<StudentContext | null>(null);
  const [loading, setLoading] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [selectedWeek, setSelectedWeek] = useState(1);
  
  // Form state
  const [subject, setSubject] = useState(defaultSubject || '');
  const [examDate, setExamDate] = useState('');
  const [targetGrade, setTargetGrade] = useState('A');

  useEffect(() => {
    if (subject) {
      loadExistingRoadmap();
    }
  }, [subject, studentId]);

  const loadExistingRoadmap = async () => {
    setLoading(true);
    try {
      // Direct REST API call to avoid type issues with newly created table
      const { data: session } = await supabase.auth.getSession();
      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/rest/v1/adaptive_study_roadmaps?student_id=eq.${studentId}&subject=eq.${encodeURIComponent(subject)}&is_active=eq.true&limit=1`,
        {
          headers: {
            'apikey': import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
            'Authorization': `Bearer ${session?.session?.access_token}`,
          }
        }
      );
      
      const records = await response.json();
      if (records && records.length > 0) {
        const roadmapRecord = records[0];
        setRoadmap(roadmapRecord.roadmap_data as RoadmapData);
        setStudentContext(roadmapRecord.student_context as StudentContext);
        setExamDate(roadmapRecord.exam_date);
        setTargetGrade(roadmapRecord.target_grade || 'A');
      }
    } catch (error) {
      console.log('No existing roadmap found');
    } finally {
      setLoading(false);
    }
  };

  const generateRoadmap = async () => {
    if (!subject || !examDate) {
      toast.error('Please select a subject and exam date');
      return;
    }

    setGenerating(true);
    try {
      const { data, error } = await supabase.functions.invoke('generate-adaptive-roadmap', {
        body: { subject, examDate, targetGrade }
      });

      if (error) throw error;

      setRoadmap(data.roadmap);
      setStudentContext(data.studentContext);
      toast.success('Adaptive roadmap generated!');
    } catch (error: any) {
      console.error('Error generating roadmap:', error);
      toast.error(error.message || 'Failed to generate roadmap');
    } finally {
      setGenerating(false);
    }
  };

  const getActivityColor = (type: string) => {
    switch (type) {
      case 'learn': return 'bg-blue-500/10 text-blue-600 border-blue-200';
      case 'practice': return 'bg-green-500/10 text-green-600 border-green-200';
      case 'revise': return 'bg-purple-500/10 text-purple-600 border-purple-200';
      case 'test': return 'bg-orange-500/10 text-orange-600 border-orange-200';
      default: return 'bg-muted text-muted-foreground';
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center p-12">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header & Generator */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Brain className="h-5 w-5" />
            AI-Powered Adaptive Roadmap
          </CardTitle>
          <CardDescription>
            Personalized study plan based on your learning velocity and weak areas
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 md:grid-cols-4">
            <div className="space-y-2">
              <Label>Subject</Label>
              <Select value={subject} onValueChange={setSubject}>
                <SelectTrigger>
                  <SelectValue placeholder="Select subject" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Mathematics">Mathematics</SelectItem>
                  <SelectItem value="Physics">Physics</SelectItem>
                  <SelectItem value="Chemistry">Chemistry</SelectItem>
                  <SelectItem value="Biology">Biology</SelectItem>
                  <SelectItem value="History">History</SelectItem>
                  <SelectItem value="Geography">Geography</SelectItem>
                  <SelectItem value="Economics">Economics</SelectItem>
                  <SelectItem value="Polity">Polity</SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            <div className="space-y-2">
              <Label>Exam Date</Label>
              <Input 
                type="date" 
                value={examDate}
                onChange={(e) => setExamDate(e.target.value)}
                min={format(addDays(new Date(), 7), 'yyyy-MM-dd')}
              />
            </div>
            
            <div className="space-y-2">
              <Label>Target Grade</Label>
              <Select value={targetGrade} onValueChange={setTargetGrade}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="A+">A+ (90%+)</SelectItem>
                  <SelectItem value="A">A (80-90%)</SelectItem>
                  <SelectItem value="B">B (70-80%)</SelectItem>
                  <SelectItem value="C">C (60-70%)</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="flex items-end">
              <Button 
                onClick={generateRoadmap} 
                disabled={generating || !subject || !examDate}
                className="w-full"
              >
                {generating ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Generating...
                  </>
                ) : roadmap ? (
                  <>
                    <RefreshCw className="mr-2 h-4 w-4" />
                    Regenerate
                  </>
                ) : (
                  <>
                    <Zap className="mr-2 h-4 w-4" />
                    Generate Roadmap
                  </>
                )}
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Student Context Summary */}
      {studentContext && (
        <div className="space-y-4">
          <div className="grid gap-4 md:grid-cols-5">
            <Card>
              <CardContent className="pt-4">
                <div className="flex items-center gap-2 text-sm text-muted-foreground mb-1">
                  <TrendingUp className="h-4 w-4" />
                  Learning Velocity
                </div>
                <div className="text-2xl font-bold">{studentContext.avgVelocity}%</div>
              </CardContent>
            </Card>
            
            <Card>
              <CardContent className="pt-4">
                <div className="flex items-center gap-2 text-sm text-muted-foreground mb-1">
                  <Target className="h-4 w-4" />
                  Consistency
                </div>
                <div className="text-2xl font-bold">{studentContext.consistencyScore}%</div>
              </CardContent>
            </Card>
            
            <Card>
              <CardContent className="pt-4">
                <div className="flex items-center gap-2 text-sm text-muted-foreground mb-1">
                  <CheckCircle2 className="h-4 w-4 text-green-500" />
                  Topics Mastered
                </div>
                <div className="text-2xl font-bold text-green-600">{studentContext.totalMastered}</div>
              </CardContent>
            </Card>
            
            <Card>
              <CardContent className="pt-4">
                <div className="flex items-center gap-2 text-sm text-muted-foreground mb-1">
                  <AlertCircle className="h-4 w-4 text-orange-500" />
                  Weak Areas
                </div>
                <div className="text-2xl font-bold text-orange-600">{studentContext.totalWeak}</div>
              </CardContent>
            </Card>
            
            <Card>
              <CardContent className="pt-4">
                <div className="flex items-center gap-2 text-sm text-muted-foreground mb-1">
                  <Calendar className="h-4 w-4" />
                  Days Left
                </div>
                <div className="text-2xl font-bold">{studentContext.daysUntilExam}</div>
              </CardContent>
            </Card>
          </div>

          {/* DNA Insights Panel */}
          {studentContext.dnaInsights && (
            <Card className="border-primary/30 bg-gradient-to-r from-primary/5 to-primary/10">
              <CardHeader className="pb-2">
                <CardTitle className="text-base flex items-center gap-2">
                  <Dna className="h-5 w-5 text-primary" />
                  Learning DNA Insights
                  <Badge variant="secondary" className="ml-auto">Personalized</Badge>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
                  <div className="space-y-1">
                    <div className="text-xs text-muted-foreground">Learning Style</div>
                    <div className="font-medium text-sm capitalize">
                      {studentContext.dnaInsights.preferredLearningStyle}
                    </div>
                  </div>
                  <div className="space-y-1">
                    <div className="text-xs text-muted-foreground">Optimal Session</div>
                    <div className="font-medium text-sm">
                      {studentContext.dnaInsights.optimalSessionLength}
                    </div>
                  </div>
                  <div className="space-y-1">
                    <div className="text-xs text-muted-foreground">Best Time</div>
                    <div className="font-medium text-sm capitalize">
                      {studentContext.dnaInsights.recommendedTimeOfDay}
                    </div>
                  </div>
                  <div className="space-y-1">
                    <div className="text-xs text-muted-foreground">Pace</div>
                    <div className="font-medium text-sm capitalize">
                      {studentContext.dnaInsights.paceAdjustment}
                    </div>
                  </div>
                  <div className="space-y-1">
                    <div className="text-xs text-muted-foreground">Revision</div>
                    <div className="font-medium text-sm capitalize">
                      {studentContext.dnaInsights.revisionFrequency}
                    </div>
                  </div>
                  {studentContext.top5Patterns && studentContext.top5Patterns.length > 0 && (
                    <div className="space-y-1">
                      <div className="text-xs text-muted-foreground">Top Patterns</div>
                      <div className="flex flex-wrap gap-1">
                        {studentContext.top5Patterns.slice(0, 2).map((p, i) => (
                          <Badge key={i} variant="outline" className="text-xs capitalize">
                            {p.name?.replace(/_/g, ' ')} ({p.confidence}%)
                          </Badge>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
                
                {studentContext.dnaInsights.specialConsiderations && 
                 studentContext.dnaInsights.specialConsiderations.length > 0 && (
                  <div className="mt-3 pt-3 border-t">
                    <div className="text-xs text-muted-foreground mb-2 flex items-center gap-1">
                      <Sparkles className="h-3 w-3" />
                      AI Recommendations Based on Your DNA
                    </div>
                    <ul className="text-xs space-y-1">
                      {studentContext.dnaInsights.specialConsiderations.slice(0, 3).map((c, i) => (
                        <li key={i} className="flex items-start gap-2">
                          <CheckCircle2 className="h-3 w-3 text-primary mt-0.5 flex-shrink-0" />
                          <span>{c}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </CardContent>
            </Card>
          )}
        </div>
      )}

      {/* Roadmap Content */}
      {roadmap && (
        <Tabs defaultValue="overview" className="space-y-4">
          <TabsList>
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="weekly">Weekly Plan</TabsTrigger>
            <TabsTrigger value="daily">Daily Schedule</TabsTrigger>
            <TabsTrigger value="tests">Practice Tests</TabsTrigger>
          </TabsList>

          {/* Overview Tab */}
          <TabsContent value="overview" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Strategy Summary</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="text-muted-foreground">{roadmap.summary.strategy}</p>
                
                <div className="grid gap-4 md:grid-cols-3">
                  <div className="p-4 rounded-lg bg-primary/5 border">
                    <div className="text-sm text-muted-foreground">Total Duration</div>
                    <div className="text-xl font-bold">{roadmap.summary.total_weeks} weeks</div>
                  </div>
                  <div className="p-4 rounded-lg bg-primary/5 border">
                    <div className="text-sm text-muted-foreground">Daily Study Hours</div>
                    <div className="text-xl font-bold">{roadmap.summary.daily_hours}h/day</div>
                  </div>
                  <div className="p-4 rounded-lg bg-primary/5 border">
                    <div className="text-sm text-muted-foreground">Focus Areas</div>
                    <div className="flex flex-wrap gap-1 mt-1">
                      {roadmap.summary.focus_areas.slice(0, 3).map((area, i) => (
                        <Badge key={i} variant="secondary" className="text-xs">{area}</Badge>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Recommendations */}
                {roadmap.recommendations && roadmap.recommendations.length > 0 && (
                  <div className="mt-4">
                    <h4 className="font-semibold mb-2 flex items-center gap-2">
                      <Brain className="h-4 w-4" />
                      Personalized Recommendations
                    </h4>
                    <ul className="space-y-2">
                      {roadmap.recommendations.map((rec, i) => (
                        <li key={i} className="flex items-start gap-2 text-sm text-muted-foreground">
                          <CheckCircle2 className="h-4 w-4 text-green-500 mt-0.5 flex-shrink-0" />
                          {rec}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Weak Areas Priority */}
            {studentContext && studentContext.weakAreas.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-orange-600 flex items-center gap-2">
                    <AlertCircle className="h-5 w-5" />
                    Priority Weak Areas
                  </CardTitle>
                  <CardDescription>These topics need focused attention</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {studentContext.weakAreas.map((area, i) => (
                      <div key={i} className="flex items-center justify-between p-3 rounded-lg border">
                        <span className="font-medium">{area.topic}</span>
                        <div className="flex items-center gap-3">
                          <Progress value={area.score} className="w-24 h-2" />
                          <Badge variant="destructive">{area.score}%</Badge>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          {/* Weekly Plan Tab */}
          <TabsContent value="weekly" className="space-y-4">
            <div className="flex gap-2 flex-wrap mb-4">
              {roadmap.weeks.map((week) => (
                <Button
                  key={week.week_number}
                  variant={selectedWeek === week.week_number ? "default" : "outline"}
                  size="sm"
                  onClick={() => setSelectedWeek(week.week_number)}
                  className={week.is_revision_week ? "border-purple-500" : ""}
                >
                  Week {week.week_number}
                  {week.is_revision_week && <span className="ml-1 text-xs">(R)</span>}
                </Button>
              ))}
            </div>

            {roadmap.weeks.filter(w => w.week_number === selectedWeek).map((week) => (
              <Card key={week.week_number}>
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div>
                      <CardTitle className="flex items-center gap-2">
                        Week {week.week_number}: {week.theme}
                        {week.is_revision_week && (
                          <Badge variant="secondary" className="bg-purple-100 text-purple-700">
                            Revision Week
                          </Badge>
                        )}
                      </CardTitle>
                      <CardDescription>
                        Milestone: {week.milestone}
                      </CardDescription>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <h4 className="font-semibold mb-2">Primary Topics</h4>
                    <div className="flex flex-wrap gap-2">
                      {week.primary_topics.map((topic, i) => (
                        <Badge key={i} variant="outline">{topic}</Badge>
                      ))}
                    </div>
                  </div>

                  {week.activities && week.activities.length > 0 && (
                    <div>
                      <h4 className="font-semibold mb-2">Daily Activities</h4>
                      <div className="grid gap-2">
                        {week.activities.map((activity, i) => (
                          <div 
                            key={i} 
                            className={`flex items-center justify-between p-3 rounded-lg border ${getActivityColor(activity.type)}`}
                          >
                            <div className="flex items-center gap-3">
                              <span className="font-medium w-12">{activity.day}</span>
                              <span>{activity.focus}</span>
                            </div>
                            <div className="flex items-center gap-2">
                              <Badge variant="outline">{activity.type}</Badge>
                              <span className="text-sm text-muted-foreground">{activity.hours}h</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}
          </TabsContent>

          {/* Daily Schedule Tab */}
          <TabsContent value="daily">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Clock className="h-5 w-5" />
                  Recommended Daily Schedule
                </CardTitle>
                <CardDescription>
                  Based on your learning velocity of {studentContext?.avgVelocity}%
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {roadmap.daily_schedule && Object.entries(roadmap.daily_schedule).map(([time, slot]) => (
                    <div key={time} className="flex items-center justify-between p-4 rounded-lg border bg-muted/30">
                      <div className="flex items-center gap-4">
                        <div className="w-24 font-semibold capitalize">{time}</div>
                        <div className="text-muted-foreground">{slot.activity}</div>
                      </div>
                      <Badge variant="outline">{slot.duration_hours}h</Badge>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Practice Tests Tab */}
          <TabsContent value="tests">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <BookOpen className="h-5 w-5" />
                  Practice Test Schedule
                </CardTitle>
                <CardDescription>
                  Regular assessments to track your progress
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {roadmap.practice_tests && roadmap.practice_tests.map((test, i) => (
                    <div key={i} className="flex items-center justify-between p-4 rounded-lg border">
                      <div className="flex items-center gap-4">
                        <Badge variant="outline">Week {test.week}</Badge>
                        <div>
                          <div className="font-medium">{test.test_type} Test</div>
                          <div className="text-sm text-muted-foreground">
                            {test.topics_covered.join(', ')}
                          </div>
                        </div>
                      </div>
                      <Button variant="outline" size="sm">
                        Schedule
                      </Button>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      )}

      {/* Empty State */}
      {!roadmap && !loading && (
        <Card className="border-dashed">
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Brain className="h-12 w-12 text-muted-foreground mb-4" />
            <h3 className="text-lg font-semibold mb-2">No Roadmap Generated Yet</h3>
            <p className="text-muted-foreground text-center mb-4 max-w-md">
              Select a subject and exam date above to generate a personalized study plan 
              based on your learning profile and weak areas.
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

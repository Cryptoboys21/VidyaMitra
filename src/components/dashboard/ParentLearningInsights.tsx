import { useEffect, useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { supabase } from "@/integrations/supabase/client";
import { 
  Brain, 
  TrendingUp, 
  TrendingDown, 
  Target, 
  AlertTriangle, 
  CheckCircle2, 
  Clock,
  Zap,
  BookOpen
} from "lucide-react";

interface ParentLearningInsightsProps {
  studentId: string;
  studentName: string;
}

interface LearningInsights {
  learningPace: string;
  difficultyLevel: number;
  masteredTopics: { subject: string; topic: string; score: number }[];
  strugglingTopics: { subject: string; topic: string; failCount: number }[];
  recentActivity: {
    questionsAsked: number;
    testsCompleted: number;
    testsPassed: number;
    avgScore: number;
  };
  velocityTrend: 'improving' | 'stable' | 'declining';
  recommendations: string[];
}

export function ParentLearningInsights({ studentId, studentName }: ParentLearningInsightsProps) {
  const [insights, setInsights] = useState<LearningInsights | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadInsights();
  }, [studentId]);

  const loadInsights = async () => {
    try {
      setLoading(true);

      // Fetch learning profile
      const { data: profile } = await supabase
        .from('student_learning_profiles')
        .select('*')
        .eq('student_id', studentId)
        .single();

      // Fetch recent mastery tests
      const { data: recentTests } = await supabase
        .from('mastery_test_sessions')
        .select('score, status, subject, topic, completed_at')
        .eq('student_id', studentId)
        .eq('status', 'completed')
        .order('completed_at', { ascending: false })
        .limit(20);

      // Fetch topic mastery
      const { data: topicMastery } = await supabase
        .from('topic_mastery')
        .select('subject, topic, mastery_status, mastery_score')
        .eq('student_id', studentId);

      // Fetch learning velocity for trend
      const { data: velocityData } = await supabase
        .from('learning_velocity')
        .select('velocity_score, week_start_date')
        .eq('student_id', studentId)
        .order('week_start_date', { ascending: false })
        .limit(4);

      // Fetch recent questions count
      const { count: questionsCount } = await supabase
        .from('teaching_sessions')
        .select('*', { count: 'exact', head: true })
        .eq('student_id', studentId)
        .gte('created_at', new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString());

      // Process mastered topics
      const masteredTopics = (topicMastery || [])
        .filter(t => t.mastery_status === 'mastered' && t.mastery_score)
        .map(t => ({
          subject: t.subject,
          topic: t.topic,
          score: t.mastery_score!
        }))
        .sort((a, b) => b.score - a.score)
        .slice(0, 5);

      // Process struggling topics from profile
      const strugglingTopics: { subject: string; topic: string; failCount: number }[] = [];
      if (profile?.weak_concepts && Array.isArray(profile.weak_concepts)) {
        profile.weak_concepts.forEach((w: any) => {
          strugglingTopics.push({
            subject: w.subject || 'Unknown',
            topic: w.topic || 'Unknown',
            failCount: w.fail_count || 1
          });
        });
      }

      // Calculate recent activity stats
      const testsCompleted = recentTests?.length || 0;
      const testsPassed = recentTests?.filter(t => (t.score || 0) >= 70).length || 0;
      const avgScore = testsCompleted > 0 
        ? Math.round(recentTests!.reduce((sum, t) => sum + (t.score || 0), 0) / testsCompleted)
        : 0;

      // Determine velocity trend
      let velocityTrend: 'improving' | 'stable' | 'declining' = 'stable';
      if (velocityData && velocityData.length >= 2) {
        const recent = velocityData[0]?.velocity_score || 0;
        const previous = velocityData[1]?.velocity_score || 0;
        if (recent > previous * 1.1) velocityTrend = 'improving';
        else if (recent < previous * 0.9) velocityTrend = 'declining';
      }

      // Generate recommendations
      const recommendations: string[] = [];
      
      if (strugglingTopics.length > 0) {
        recommendations.push(`Focus on ${strugglingTopics[0].topic} in ${strugglingTopics[0].subject} - this needs more practice.`);
      }
      
      if (profile?.learning_pace === 'slow') {
        recommendations.push('Consider shorter, more frequent study sessions for better retention.');
      }
      
      if (testsPassed < testsCompleted * 0.5 && testsCompleted > 2) {
        recommendations.push('Review concepts before taking mastery tests. Understanding > speed.');
      }
      
      if (velocityTrend === 'declining') {
        recommendations.push('Learning momentum has slowed. Check in about any challenges.');
      }
      
      if (masteredTopics.length > 3) {
        recommendations.push(`Great progress! ${masteredTopics.length} topics mastered. Keep the momentum going!`);
      }

      if (recommendations.length === 0) {
        recommendations.push('Keep up the consistent learning! Regular practice leads to success.');
      }

      setInsights({
        learningPace: profile?.learning_pace || 'moderate',
        difficultyLevel: profile?.current_difficulty_level || 0.5,
        masteredTopics,
        strugglingTopics: strugglingTopics.slice(0, 3),
        recentActivity: {
          questionsAsked: questionsCount || 0,
          testsCompleted,
          testsPassed,
          avgScore
        },
        velocityTrend,
        recommendations
      });

    } catch (error) {
      console.error('Error loading insights:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Brain className="w-5 h-5" />
            Learning Insights
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="animate-pulse space-y-4">
            <div className="h-4 bg-muted rounded w-3/4"></div>
            <div className="h-4 bg-muted rounded w-1/2"></div>
            <div className="h-4 bg-muted rounded w-2/3"></div>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!insights) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Brain className="w-5 h-5" />
            Learning Insights
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground text-center py-4">
            No learning data available yet. Insights will appear after {studentName} starts learning.
          </p>
        </CardContent>
      </Card>
    );
  }

  const getPaceColor = (pace: string) => {
    switch (pace) {
      case 'fast': return 'text-green-600 bg-green-100';
      case 'slow': return 'text-orange-600 bg-orange-100';
      default: return 'text-blue-600 bg-blue-100';
    }
  };

  const getTrendIcon = (trend: string) => {
    switch (trend) {
      case 'improving': return <TrendingUp className="w-4 h-4 text-green-600" />;
      case 'declining': return <TrendingDown className="w-4 h-4 text-red-600" />;
      default: return <Target className="w-4 h-4 text-blue-600" />;
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Brain className="w-5 h-5 text-primary" />
          Learning Insights for {studentName}
        </CardTitle>
        <CardDescription>
          AI-powered analysis of learning patterns and progress
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Learning Profile Overview */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="text-center p-3 bg-muted/50 rounded-lg">
            <Zap className="w-5 h-5 mx-auto mb-1 text-primary" />
            <div className="text-sm text-muted-foreground">Learning Pace</div>
            <Badge className={getPaceColor(insights.learningPace)}>
              {insights.learningPace.charAt(0).toUpperCase() + insights.learningPace.slice(1)}
            </Badge>
          </div>
          
          <div className="text-center p-3 bg-muted/50 rounded-lg">
            <Target className="w-5 h-5 mx-auto mb-1 text-primary" />
            <div className="text-sm text-muted-foreground">Difficulty Level</div>
            <div className="text-lg font-semibold">{Math.round(insights.difficultyLevel * 100)}%</div>
          </div>
          
          <div className="text-center p-3 bg-muted/50 rounded-lg">
            <BookOpen className="w-5 h-5 mx-auto mb-1 text-primary" />
            <div className="text-sm text-muted-foreground">This Week</div>
            <div className="text-lg font-semibold">{insights.recentActivity.questionsAsked} Q&A</div>
          </div>
          
          <div className="text-center p-3 bg-muted/50 rounded-lg">
            <Clock className="w-5 h-5 mx-auto mb-1 text-primary" />
            <div className="text-sm text-muted-foreground">Trend</div>
            <div className="flex items-center justify-center gap-1">
              {getTrendIcon(insights.velocityTrend)}
              <span className="text-sm capitalize">{insights.velocityTrend}</span>
            </div>
          </div>
        </div>

        {/* Test Performance */}
        {insights.recentActivity.testsCompleted > 0 && (
          <div className="space-y-2">
            <h4 className="font-medium flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4" />
              Mastery Test Performance
            </h4>
            <div className="flex items-center gap-4 text-sm">
              <span>
                <strong>{insights.recentActivity.testsPassed}</strong> of {insights.recentActivity.testsCompleted} tests passed
              </span>
              <span className="text-muted-foreground">|</span>
              <span>Avg Score: <strong>{insights.recentActivity.avgScore}%</strong></span>
            </div>
            <Progress 
              value={(insights.recentActivity.testsPassed / insights.recentActivity.testsCompleted) * 100} 
              className="h-2"
            />
          </div>
        )}

        {/* Mastered Topics */}
        {insights.masteredTopics.length > 0 && (
          <div className="space-y-2">
            <h4 className="font-medium flex items-center gap-2 text-green-700">
              <CheckCircle2 className="w-4 h-4" />
              Topics Mastered
            </h4>
            <div className="flex flex-wrap gap-2">
              {insights.masteredTopics.map((topic, idx) => (
                <Badge key={idx} variant="outline" className="bg-green-50 border-green-200">
                  {topic.topic} ({topic.subject}) - {topic.score}%
                </Badge>
              ))}
            </div>
          </div>
        )}

        {/* Struggling Topics */}
        {insights.strugglingTopics.length > 0 && (
          <div className="space-y-2">
            <h4 className="font-medium flex items-center gap-2 text-orange-700">
              <AlertTriangle className="w-4 h-4" />
              Needs More Practice
            </h4>
            <div className="flex flex-wrap gap-2">
              {insights.strugglingTopics.map((topic, idx) => (
                <Badge key={idx} variant="outline" className="bg-orange-50 border-orange-200">
                  {topic.topic} ({topic.subject})
                </Badge>
              ))}
            </div>
          </div>
        )}

        {/* Recommendations */}
        <div className="space-y-2 pt-2 border-t">
          <h4 className="font-medium">💡 Recommendations</h4>
          <ul className="space-y-1 text-sm text-muted-foreground">
            {insights.recommendations.map((rec, idx) => (
              <li key={idx} className="flex items-start gap-2">
                <span className="text-primary">•</span>
                {rec}
              </li>
            ))}
          </ul>
        </div>
      </CardContent>
    </Card>
  );
}

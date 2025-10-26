import { useEffect, useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { Lock, CheckCircle2, Circle, TrendingUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";

interface CurriculumRoadmapProps {
  profile: any;
  subject: string;
}

interface CurriculumTopic {
  id: string;
  subject: string;
  topic: string;
  grade: number;
  difficulty: string;
  order_index: number;
  prerequisites: string[];
}

interface UnlockedTopic {
  curriculum_id: string;
  mastery_level: number;
  questions_attempted: number;
  questions_correct: number;
}

export default function CurriculumRoadmap({ profile, subject }: CurriculumRoadmapProps) {
  const [topics, setTopics] = useState<CurriculumTopic[]>([]);
  const [unlockedTopics, setUnlockedTopics] = useState<UnlockedTopic[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadCurriculumData();
  }, [subject, profile.grade]);

  const loadCurriculumData = async () => {
    try {
      setLoading(true);

      // Load curriculum topics for subject and grade
      const { data: curriculumData, error: curriculumError } = await supabase
        .from('curriculum')
        .select('*')
        .eq('subject', subject)
        .lte('grade', profile.grade)
        .order('grade', { ascending: true })
        .order('order_index', { ascending: true });

      if (curriculumError) throw curriculumError;

      // Load student's unlocked topics
      const { data: unlockedData, error: unlockedError } = await supabase
        .from('unlocked_topics')
        .select('*')
        .eq('student_id', profile.id);

      if (unlockedError) throw unlockedError;

      setTopics(curriculumData || []);
      setUnlockedTopics(unlockedData || []);

    } catch (error) {
      console.error('Error loading curriculum:', error);
    } finally {
      setLoading(false);
    }
  };

  const isTopicUnlocked = (topicId: string, prerequisites: string[]) => {
    // First topic is always unlocked
    if (prerequisites.length === 0) return true;

    // Check if all prerequisites are mastered (mastery_level >= 70)
    return prerequisites.every(prereqId => {
      const unlockedPrereq = unlockedTopics.find(ut => ut.curriculum_id === prereqId);
      return unlockedPrereq && unlockedPrereq.mastery_level >= 70;
    });
  };

  const getTopicStatus = (topicId: string, prerequisites: string[]) => {
    const unlocked = unlockedTopics.find(ut => ut.curriculum_id === topicId);
    
    if (!unlocked) {
      return isTopicUnlocked(topicId, prerequisites) ? 'available' : 'locked';
    }

    if (unlocked.mastery_level >= 80) return 'mastered';
    if (unlocked.mastery_level >= 50) return 'in-progress';
    return 'started';
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'mastered':
        return <CheckCircle2 className="w-5 h-5 text-green-600" />;
      case 'in-progress':
        return <Circle className="w-5 h-5 text-blue-600 fill-blue-200" />;
      case 'started':
        return <Circle className="w-5 h-5 text-yellow-600 fill-yellow-200" />;
      case 'available':
        return <Circle className="w-5 h-5 text-gray-400" />;
      default:
        return <Lock className="w-5 h-5 text-gray-300" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'mastered': return 'border-green-500 bg-green-50';
      case 'in-progress': return 'border-blue-500 bg-blue-50';
      case 'started': return 'border-yellow-500 bg-yellow-50';
      case 'available': return 'border-gray-300 bg-white hover:bg-gray-50';
      default: return 'border-gray-200 bg-gray-50 opacity-60';
    }
  };

  const getNextSuggestedTopic = () => {
    return topics.find(topic => {
      const status = getTopicStatus(topic.id, topic.prerequisites);
      return status === 'available' || status === 'started';
    });
  };

  const suggestedTopic = getNextSuggestedTopic();
  const totalTopics = topics.length;
  const masteredTopics = topics.filter(t => getTopicStatus(t.id, t.prerequisites) === 'mastered').length;
  const progressPercentage = totalTopics > 0 ? (masteredTopics / totalTopics) * 100 : 0;

  if (loading) {
    return (
      <Card>
        <CardContent className="p-6">
          <p className="text-center text-muted-foreground">Loading curriculum...</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <div className="flex items-start justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <TrendingUp className="w-5 h-5" />
                {subject} Learning Journey
              </CardTitle>
              <CardDescription>Master topics progressively to unlock advanced concepts</CardDescription>
            </div>
            <Badge variant="secondary" className="text-sm">
              Grade {profile.grade}
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span className="font-medium">Overall Progress</span>
              <span className="text-muted-foreground">{masteredTopics} / {totalTopics} topics mastered</span>
            </div>
            <Progress value={progressPercentage} className="h-2" />
          </div>

          {suggestedTopic && (
            <div className="p-4 bg-primary/10 border border-primary rounded-lg">
              <p className="text-sm font-semibold text-primary mb-1">🎯 Suggested Next Topic:</p>
              <p className="text-sm">{suggestedTopic.topic}</p>
              <Badge variant="outline" className="mt-2">{suggestedTopic.difficulty}</Badge>
            </div>
          )}

          <div className="space-y-2">
            <div className="flex gap-4 text-xs text-muted-foreground">
              <div className="flex items-center gap-1">
                <CheckCircle2 className="w-3 h-3 text-green-600" />
                Mastered (80%+)
              </div>
              <div className="flex items-center gap-1">
                <Circle className="w-3 h-3 text-blue-600 fill-blue-200" />
                In Progress (50-79%)
              </div>
              <div className="flex items-center gap-1">
                <Circle className="w-3 h-3 text-yellow-600 fill-yellow-200" />
                Started
              </div>
              <div className="flex items-center gap-1">
                <Lock className="w-3 h-3 text-gray-300" />
                Locked
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-3">
        {topics.map((topic, index) => {
          const status = getTopicStatus(topic.id, topic.prerequisites);
          const unlockedData = unlockedTopics.find(ut => ut.curriculum_id === topic.id);
          const masteryLevel = unlockedData?.mastery_level || 0;

          return (
            <Card
              key={topic.id}
              className={`transition-all cursor-pointer ${getStatusColor(status)}`}
            >
              <CardContent className="p-4">
                <div className="flex items-start gap-3">
                  <div className="flex-shrink-0 mt-1">
                    {getStatusIcon(status)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex-1">
                        <h4 className="font-semibold text-sm leading-tight">{topic.topic}</h4>
                        <div className="flex gap-2 mt-1">
                          <Badge variant="outline" className="text-xs">
                            {topic.difficulty}
                          </Badge>
                          {unlockedData && (
                            <Badge variant="secondary" className="text-xs">
                              {unlockedData.questions_attempted} questions
                            </Badge>
                          )}
                        </div>
                      </div>
                      {masteryLevel > 0 && (
                        <div className="text-right">
                          <p className="text-lg font-bold text-primary">{masteryLevel}%</p>
                          <p className="text-xs text-muted-foreground">mastery</p>
                        </div>
                      )}
                    </div>

                    {unlockedData && masteryLevel < 80 && (
                      <Progress value={masteryLevel} className="h-1 mt-2" />
                    )}

                    {status === 'locked' && topic.prerequisites.length > 0 && (
                      <p className="text-xs text-muted-foreground mt-2">
                        Complete prerequisite topics to unlock
                      </p>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}

import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Lock, Unlock, Trophy, Target, CheckCircle2, Coins, Sparkles } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import PracticeTest from "./PracticeTest";

interface Topic {
  id: string;
  topic: string;
  subject: string;
  difficulty: string;
  order_index: number;
  prerequisites: string[];
  isUnlocked: boolean;
  masteryLevel: number;
  questionsAttempted: number;
  questionsCorrect: number;
}

interface TopicUnlockingProps {
  profile: any;
}

export default function TopicUnlocking({ profile }: TopicUnlockingProps) {
  const [topics, setTopics] = useState<Topic[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedTopic, setSelectedTopic] = useState<Topic | null>(null);
  const [showTest, setShowTest] = useState(false);

  useEffect(() => {
    loadTopics();
  }, [profile.grade]);

  const loadTopics = async () => {
    try {
      // Load curriculum for grade
      const { data: curriculumData, error: curriculumError } = await supabase
        .from("curriculum")
        .select("*")
        .eq("grade", profile.grade)
        .order("order_index");

      if (curriculumError) throw curriculumError;

      // Load unlocked topics
      const { data: unlockedData, error: unlockedError } = await supabase
        .from("unlocked_topics")
        .select("*")
        .eq("student_id", profile.id);

      if (unlockedError) throw unlockedError;

      // Merge data
      const unlockedMap = new Map(
        unlockedData?.map((u) => [
          u.curriculum_id,
          {
            masteryLevel: u.mastery_level,
            questionsAttempted: u.questions_attempted,
            questionsCorrect: u.questions_correct,
          },
        ])
      );

      const enrichedTopics: Topic[] = (curriculumData || []).map((curr) => {
        const unlocked = unlockedMap.get(curr.id);
        return {
          id: curr.id,
          topic: curr.topic,
          subject: curr.subject,
          difficulty: curr.difficulty,
          order_index: curr.order_index,
          prerequisites: curr.prerequisites || [],
          isUnlocked: !!unlocked || curr.order_index === 0, // First topic is always unlocked
          masteryLevel: unlocked?.masteryLevel || 0,
          questionsAttempted: unlocked?.questionsAttempted || 0,
          questionsCorrect: unlocked?.questionsCorrect || 0,
        };
      });

      setTopics(enrichedTopics);
    } catch (error: any) {
      console.error("Error loading topics:", error);
      toast.error("Failed to load topics");
    } finally {
      setLoading(false);
    }
  };

  const handleUnlockAttempt = (topic: Topic) => {
    if (topic.isUnlocked) {
      toast.info("This topic is already unlocked!");
      return;
    }

    setSelectedTopic(topic);
    setShowTest(true);
  };

  const handleTestComplete = async (sessionId: string, score: number, totalQuestions: number) => {
    if (!selectedTopic) return;

    const percentage = (score / totalQuestions) * 100;
    const passed = percentage >= 60;

    if (passed) {
      try {
        // Unlock the topic
        const { error } = await supabase.from("unlocked_topics").upsert({
          student_id: profile.id,
          curriculum_id: selectedTopic.id,
          mastery_level: Math.min(100, Math.round(percentage)),
          questions_attempted: totalQuestions,
          questions_correct: score,
          unlocked_at: new Date().toISOString(),
        });

        if (error) throw error;

        toast.success(`🎉 Topic unlocked: ${selectedTopic.topic}!`);

        // Award EduCoins for module mastery
        try {
          const masteryLevel = Math.min(100, Math.round(percentage));
          const { data: awardData, error: awardError } = await supabase.functions.invoke('award-educoins', {
            body: {
              source_type: 'module_mastery',
              source_id: selectedTopic.id,
              metadata: {
                subject: selectedTopic.subject,
                topic: selectedTopic.topic,
                mastery_level: masteryLevel
              }
            }
          });

          if (!awardError && awardData?.coins_awarded) {
            toast.success(
              <div className="flex items-center gap-2">
                <Coins className="h-5 w-5 text-yellow-500" />
                <span>+{awardData.coins_awarded} EduCoins for mastering {selectedTopic.topic}!</span>
              </div>
            );
          }
        } catch (eduCoinError) {
          console.error('EduCoin award error:', eduCoinError);
        }
        
        // Reload topics
        await loadTopics();
      } catch (error: any) {
        console.error("Error unlocking topic:", error);
        toast.error("Failed to unlock topic");
      }
    } else {
      toast.error(
        `You need 60% to unlock this topic. You scored ${percentage.toFixed(0)}%. Try again!`
      );
    }

    setShowTest(false);
    setSelectedTopic(null);
  };

  const canAttemptUnlock = (topic: Topic) => {
    if (topic.isUnlocked) return false;
    if (topic.prerequisites.length === 0) return true;

    // Check if all prerequisites are unlocked
    return topic.prerequisites.every((prereqId) => {
      const prereq = topics.find((t) => t.id === prereqId);
      return prereq?.isUnlocked;
    });
  };

  if (showTest && selectedTopic) {
    return (
      <div>
        <Button
          variant="outline"
          onClick={() => {
            setShowTest(false);
            setSelectedTopic(null);
          }}
          className="mb-4"
        >
          ← Back to Topics
        </Button>
        <PracticeTest profile={profile} onComplete={handleTestComplete} />
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <p>Loading topics...</p>
      </div>
    );
  }

  // Group by subject
  const groupedTopics = topics.reduce((acc, topic) => {
    if (!acc[topic.subject]) {
      acc[topic.subject] = [];
    }
    acc[topic.subject].push(topic);
    return acc;
  }, {} as Record<string, Topic[]>);

  return (
    <div className="space-y-8">
      <div className="space-y-2">
        <h2 className="text-3xl font-bold">Progressive Topic Unlocking</h2>
        <p className="text-muted-foreground">
          Complete tests to unlock new topics and advance your learning journey
        </p>
        <div className="flex items-center gap-2 text-sm bg-gradient-to-r from-yellow-500/10 to-amber-500/10 p-3 rounded-lg border border-yellow-500/20">
          <Coins className="h-4 w-4 text-yellow-500" />
          <span className="text-yellow-700 dark:text-yellow-300">
            <strong>Earn EduCoins:</strong> 75 coins for 90%+ mastery, 50 for 80%+, 30 for 60%+ on each topic!
          </span>
          <Sparkles className="h-4 w-4 text-yellow-500" />
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <Unlock className="h-8 w-8 text-green-500" />
              <div>
                <div className="text-2xl font-bold">
                  {topics.filter((t) => t.isUnlocked).length}
                </div>
                <div className="text-sm text-muted-foreground">Unlocked Topics</div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <Lock className="h-8 w-8 text-orange-500" />
              <div>
                <div className="text-2xl font-bold">
                  {topics.filter((t) => !t.isUnlocked).length}
                </div>
                <div className="text-sm text-muted-foreground">Locked Topics</div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <Trophy className="h-8 w-8 text-yellow-500" />
              <div>
                <div className="text-2xl font-bold">
                  {Math.round(
                    topics.reduce((sum, t) => sum + t.masteryLevel, 0) / topics.length || 0
                  )}
                  %
                </div>
                <div className="text-sm text-muted-foreground">Avg Mastery</div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {Object.entries(groupedTopics).map(([subject, subjectTopics]) => (
        <div key={subject} className="space-y-4">
          <h3 className="text-2xl font-semibold flex items-center gap-2">
            {subject}
            <Badge variant="outline">{subjectTopics.length} topics</Badge>
          </h3>

          <div className="grid gap-4 md:grid-cols-2">
            {subjectTopics.map((topic) => {
              const canUnlock = canAttemptUnlock(topic);

              return (
                <Card
                  key={topic.id}
                  className={`relative overflow-hidden ${
                    topic.isUnlocked
                      ? "border-green-500 bg-green-50/50"
                      : canUnlock
                      ? "border-orange-500"
                      : "opacity-60"
                  }`}
                >
                  <CardHeader>
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <CardTitle className="flex items-center gap-2">
                          {topic.isUnlocked ? (
                            <CheckCircle2 className="h-5 w-5 text-green-600" />
                          ) : canUnlock ? (
                            <Target className="h-5 w-5 text-orange-600" />
                          ) : (
                            <Lock className="h-5 w-5 text-gray-400" />
                          )}
                          {topic.topic}
                        </CardTitle>
                        <CardDescription className="mt-1">
                          {topic.difficulty} difficulty
                        </CardDescription>
                      </div>
                      <Badge variant={topic.isUnlocked ? "default" : "secondary"}>
                        {topic.isUnlocked ? "Unlocked" : "Locked"}
                      </Badge>
                    </div>
                  </CardHeader>

                  <CardContent className="space-y-4">
                    {topic.isUnlocked && (
                      <div className="space-y-2">
                        <div className="flex items-center justify-between text-sm">
                          <span className="text-muted-foreground">Mastery Level</span>
                          <span className="font-semibold">{topic.masteryLevel}%</span>
                        </div>
                        <Progress value={topic.masteryLevel} />
                        <div className="text-xs text-muted-foreground">
                          {topic.questionsCorrect}/{topic.questionsAttempted} questions correct
                        </div>
                      </div>
                    )}

                    {!topic.isUnlocked && (
                      <div className="space-y-2">
                        {topic.prerequisites.length > 0 && (
                          <div className="text-sm text-muted-foreground">
                            Prerequisites:{" "}
                            {topic.prerequisites
                              .map((prereqId) => {
                                const prereq = topics.find((t) => t.id === prereqId);
                                return prereq?.topic || "Unknown";
                              })
                              .join(", ")}
                          </div>
                        )}
                      </div>
                    )}

                    {canUnlock && !topic.isUnlocked && (
                      <Button
                        onClick={() => handleUnlockAttempt(topic)}
                        className="w-full"
                        variant="default"
                      >
                        <Target className="mr-2 h-4 w-4" />
                        Take Test to Unlock
                      </Button>
                    )}

                    {topic.isUnlocked && (
                      <Button
                        onClick={() => handleUnlockAttempt(topic)}
                        className="w-full"
                        variant="outline"
                      >
                        Practice Again
                      </Button>
                    )}
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}

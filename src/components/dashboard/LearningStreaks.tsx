import { useState, useEffect, useCallback } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { supabase } from "@/integrations/supabase/client";
import { Flame, Trophy, Target, Calendar, Star, Coins, TrendingUp } from "lucide-react";
import { toast } from "sonner";
import { motion } from "framer-motion";

interface LearningStreaksProps {
  profile: any;
}

export default function LearningStreaks({ profile }: LearningStreaksProps) {
  const [currentStreak, setCurrentStreak] = useState(0);
  const [longestStreak, setLongestStreak] = useState(0);
  const [dailyGoal, setDailyGoal] = useState(5);
  const [todayProgress, setTodayProgress] = useState(0);
  const [weeklyGoal, setWeeklyGoal] = useState(25);
  const [weeklyProgress, setWeeklyProgress] = useState(0);
  const [achievements, setAchievements] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadStreakData();
  }, [profile.id]);

  const loadStreakData = async () => {
    try {
      // PRIMARY SOURCE: Read all questions for this student
      const { data: questionDays, error: questionsError } = await supabase
        .from('questions')
        .select('created_at')
        .eq('student_id', profile.id)
        .order('created_at', { ascending: false });

      if (questionsError) {
        console.error('Error loading questions:', questionsError);
        throw questionsError;
      }

      // Get unique dates from questions
      const uniqueDatesSet = new Set<string>();
      questionDays?.forEach(q => {
        uniqueDatesSet.add(q.created_at.split('T')[0]);
      });
      const uniqueDates = Array.from(uniqueDatesSet).sort().reverse();

      // Today's count
      const today = new Date().toISOString().split('T')[0];
      const todayCount = questionDays?.filter(q => q.created_at.startsWith(today)).length || 0;
      setTodayProgress(todayCount);

      // This week's count
      const startOfWeek = new Date();
      startOfWeek.setDate(startOfWeek.getDate() - startOfWeek.getDay());
      startOfWeek.setHours(0, 0, 0, 0);
      const weekCount = questionDays?.filter(q => new Date(q.created_at) >= startOfWeek).length || 0;
      setWeeklyProgress(weekCount);

      if (uniqueDates.length > 0) {
        // Calculate current streak from consecutive days
        const yesterday = new Date(Date.now() - 86400000).toISOString().split('T')[0];
        
        let streak = 0;
        // Streak must start from today or yesterday
        if (uniqueDates[0] === today || uniqueDates[0] === yesterday) {
          streak = 1;
          for (let i = 1; i < uniqueDates.length; i++) {
            const prevDate = new Date(uniqueDates[i - 1]);
            const currDate = new Date(uniqueDates[i]);
            const diffDays = Math.round((prevDate.getTime() - currDate.getTime()) / 86400000);
            
            if (diffDays === 1) {
              streak++;
            } else {
              break;
            }
          }
        }

        // Calculate longest streak
        let maxStreak = 1;
        let tempStreak = 1;
        for (let i = 1; i < uniqueDates.length; i++) {
          const prevDate = new Date(uniqueDates[i - 1]);
          const currDate = new Date(uniqueDates[i]);
          const diffDays = Math.round((prevDate.getTime() - currDate.getTime()) / 86400000);
          
          if (diffDays === 1) {
            tempStreak++;
            maxStreak = Math.max(maxStreak, tempStreak);
          } else {
            tempStreak = 1;
          }
        }

        setCurrentStreak(streak);
        setLongestStreak(Math.max(maxStreak, streak, uniqueDates.length > 0 ? 1 : 0));

        // Check for achievements
        const newAchievements = [];
        if (streak >= 7) newAchievements.push("🔥 Week Warrior");
        if (streak >= 30) newAchievements.push("🏆 Month Master");
        if (maxStreak >= 50) newAchievements.push("⭐ Legendary Learner");
        if (weekCount >= weeklyGoal) newAchievements.push("🎯 Weekly Goal Champion");

        setAchievements(newAchievements);

        // Check and award streak bonuses
        await checkAndAwardStreakBonus(streak);
      } else {
        // No activity
        setCurrentStreak(0);
        setLongestStreak(0);
        setAchievements([]);
      }

    } catch (error) {
      console.error('Error loading streak data:', error);
      toast.error('Failed to load streak data');
    } finally {
      setLoading(false);
    }
  };

  // Check and award streak bonuses with EduCoins
  const checkAndAwardStreakBonus = async (streak: number) => {
    if (streak < 3) return;

    const streakMilestones = [
      { days: 30, type: '30_day' as const, coins: 500 },
      { days: 7, type: '7_day' as const, coins: 105 },
      { days: 3, type: '3_day' as const, coins: 45 },
    ];

    for (const milestone of streakMilestones) {
      if (streak >= milestone.days) {
        // Check if we already awarded this milestone for the current streak cycle
        const storageKey = `streak_bonus_${profile.id}_${milestone.type}_cycle`;
        const lastAwardedStreak = parseInt(localStorage.getItem(storageKey) || '0', 10);
        
        // Only award if streak wasn't already awarded at this level or higher
        if (lastAwardedStreak >= milestone.days) {
          continue; // Already awarded for this streak cycle
        }

        try {
          const { data, error } = await supabase.functions.invoke('award-educoins', {
            body: {
              source_type: 'streak',
              metadata: {
                streak_type: milestone.type,
                streak_days: streak,
              },
            },
          });

          if (!error && data?.success) {
            localStorage.setItem(storageKey, String(milestone.days));
            toast.success(
              `🔥 ${milestone.days}-Day Streak Bonus! +${data.coins_awarded} EduCoins!`,
              { duration: 5000 }
            );
          }
        } catch (e) {
          console.error('Failed to award streak bonus:', e);
        }
        break; // Only award highest applicable milestone
      }
    }
  };

  if (loading) {
    return (
      <Card>
        <CardContent className="p-6">
          <p className="text-center text-muted-foreground">Loading streak data...</p>
        </CardContent>
      </Card>
    );
  }

  const todayPercentage = Math.min((todayProgress / dailyGoal) * 100, 100);
  const weeklyPercentage = Math.min((weeklyProgress / weeklyGoal) * 100, 100);

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Flame className="h-5 w-5 text-orange-500" />
            Learning Streaks
          </CardTitle>
          <CardDescription>Keep your momentum going!</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Current Streak */}
          <div className="flex items-center justify-between p-4 bg-gradient-to-r from-orange-50 to-red-50 rounded-lg border border-orange-200">
            <div>
              <p className="text-sm text-muted-foreground">Current Streak</p>
              <p className="text-3xl font-bold text-orange-600">{currentStreak} days</p>
            </div>
            <Flame className="h-12 w-12 text-orange-500" />
          </div>

          {/* Longest Streak */}
          <div className="flex items-center justify-between p-4 bg-gradient-to-r from-yellow-50 to-amber-50 rounded-lg border border-yellow-200">
            <div>
              <p className="text-sm text-muted-foreground">Longest Streak</p>
              <p className="text-3xl font-bold text-yellow-600">{longestStreak} days</p>
            </div>
            <Trophy className="h-12 w-12 text-yellow-500" />
          </div>

          {/* Daily Goal */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Target className="h-5 w-5 text-primary" />
                <span className="font-semibold">Today's Goal</span>
              </div>
              <span className="text-sm text-muted-foreground">
                {todayProgress} / {dailyGoal} questions
              </span>
            </div>
            <Progress value={todayPercentage} className="h-3" />
            {todayProgress >= dailyGoal && (
              <Badge className="bg-green-500">✓ Goal Achieved!</Badge>
            )}
          </div>

          {/* Weekly Goal */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Calendar className="h-5 w-5 text-primary" />
                <span className="font-semibold">Weekly Goal</span>
              </div>
              <span className="text-sm text-muted-foreground">
                {weeklyProgress} / {weeklyGoal} questions
              </span>
            </div>
            <Progress value={weeklyPercentage} className="h-3" />
            {weeklyProgress >= weeklyGoal && (
              <Badge className="bg-green-500">✓ Weekly Goal Achieved!</Badge>
            )}
          </div>

          {/* EduCoins Streak Rewards */}
          <div className="p-4 bg-gradient-to-r from-amber-500/10 to-orange-500/10 rounded-lg border border-amber-500/20">
            <div className="flex items-center gap-2 mb-3">
              <Coins className="h-5 w-5 text-amber-500" />
              <span className="font-semibold">Streak Rewards</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {[
                { days: 3, coins: 45, label: '3 Days' },
                { days: 7, coins: 105, label: '7 Days' },
                { days: 30, coins: 500, label: '30 Days' },
              ].map((milestone) => (
                <motion.div
                  key={milestone.days}
                  className={`p-2 rounded-lg text-center ${
                    currentStreak >= milestone.days
                      ? 'bg-amber-500/20 border border-amber-500/40'
                      : 'bg-muted/50'
                  }`}
                  animate={currentStreak >= milestone.days ? { scale: [1, 1.02, 1] } : {}}
                  transition={{ repeat: Infinity, duration: 2 }}
                >
                  <p className={`text-xs font-medium ${
                    currentStreak >= milestone.days ? 'text-amber-600 dark:text-amber-400' : 'text-muted-foreground'
                  }`}>
                    {milestone.label}
                  </p>
                  <div className="flex items-center justify-center gap-1">
                    <Coins className={`w-3 h-3 ${
                      currentStreak >= milestone.days ? 'text-amber-500' : 'text-muted-foreground'
                    }`} />
                    <span className={`text-sm font-bold ${
                      currentStreak >= milestone.days ? 'text-amber-600 dark:text-amber-400' : 'text-muted-foreground'
                    }`}>
                      +{milestone.coins}
                    </span>
                  </div>
                  {currentStreak >= milestone.days && (
                    <Badge variant="secondary" className="mt-1 text-xs bg-green-500/20 text-green-600">
                      ✓
                    </Badge>
                  )}
                </motion.div>
              ))}
            </div>
            {currentStreak > 0 && currentStreak < 30 && (
              <p className="text-xs text-muted-foreground mt-2 text-center">
                {currentStreak < 3 
                  ? `${3 - currentStreak} more days to earn 45 EduCoins!`
                  : currentStreak < 7
                  ? `${7 - currentStreak} more days to earn 105 EduCoins!`
                  : `${30 - currentStreak} more days to earn 500 EduCoins!`
                }
              </p>
            )}
          </div>

          {/* Achievements */}
          {achievements.length > 0 && (
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <Star className="h-5 w-5 text-yellow-500" />
                <span className="font-semibold">Achievements</span>
              </div>
              <div className="flex flex-wrap gap-2">
                {achievements.map((achievement, idx) => (
                  <Badge key={idx} variant="secondary" className="text-sm">
                    {achievement}
                  </Badge>
                ))}
              </div>
            </div>
          )}

          {/* Motivation */}
          <div className="p-4 bg-primary/5 rounded-lg border border-primary/20">
            <p className="text-sm text-center">
              {currentStreak === 0 ? (
                "🚀 Start your learning streak today!"
              ) : currentStreak < 7 ? (
                `💪 You're doing great! Keep going to reach a 7-day streak!`
              ) : currentStreak < 30 ? (
                `🔥 Amazing! You're on fire! Can you reach 30 days?`
              ) : (
                `🏆 Legendary! You're a true learning champion!`
              )}
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
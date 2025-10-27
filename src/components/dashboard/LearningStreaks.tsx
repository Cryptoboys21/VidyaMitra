import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { supabase } from "@/integrations/supabase/client";
import { Flame, Trophy, Target, Calendar, Star } from "lucide-react";
import { toast } from "sonner";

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
      // Get today's activity
      const today = new Date().toISOString().split('T')[0];
      const { data: todayData } = await supabase
        .from('student_progress')
        .select('questions_asked')
        .eq('student_id', profile.id)
        .eq('date', today)
        .maybeSingle();

      setTodayProgress(todayData?.questions_asked || 0);

      // Get this week's activity
      const startOfWeek = new Date();
      startOfWeek.setDate(startOfWeek.getDate() - startOfWeek.getDay());
      const { data: weekData } = await supabase
        .from('student_progress')
        .select('questions_asked')
        .eq('student_id', profile.id)
        .gte('date', startOfWeek.toISOString().split('T')[0]);

      const weekTotal = weekData?.reduce((sum, d) => sum + d.questions_asked, 0) || 0;
      setWeeklyProgress(weekTotal);

      // Calculate streak
      const { data: allProgress } = await supabase
        .from('student_progress')
        .select('date, questions_asked')
        .eq('student_id', profile.id)
        .order('date', { ascending: false });

      if (allProgress && allProgress.length > 0) {
        let streak = 0;
        let maxStreak = 0;
        let tempStreak = 0;
        const dates = allProgress.map(p => new Date(p.date));
        
        // Current streak
        let currentDate = new Date();
        currentDate.setHours(0, 0, 0, 0);
        
        for (let i = 0; i < dates.length; i++) {
          const date = new Date(dates[i]);
          date.setHours(0, 0, 0, 0);
          
          const daysDiff = Math.floor((currentDate.getTime() - date.getTime()) / (1000 * 60 * 60 * 24));
          
          if (daysDiff === i) {
            streak++;
          } else {
            break;
          }
        }
        
        // Longest streak
        for (let i = 0; i < dates.length - 1; i++) {
          const date1 = new Date(dates[i]);
          const date2 = new Date(dates[i + 1]);
          date1.setHours(0, 0, 0, 0);
          date2.setHours(0, 0, 0, 0);
          
          const daysDiff = Math.floor((date1.getTime() - date2.getTime()) / (1000 * 60 * 60 * 24));
          
          if (daysDiff === 1) {
            tempStreak++;
          } else {
            maxStreak = Math.max(maxStreak, tempStreak + 1);
            tempStreak = 0;
          }
        }
        maxStreak = Math.max(maxStreak, tempStreak + 1);
        
        setCurrentStreak(streak);
        setLongestStreak(Math.max(maxStreak, streak));
        
        // Check for achievements
        const newAchievements = [];
        if (streak >= 7) newAchievements.push("🔥 Week Warrior");
        if (streak >= 30) newAchievements.push("🏆 Month Master");
        if (maxStreak >= 50) newAchievements.push("⭐ Legendary Learner");
        if (weekTotal >= weeklyGoal) newAchievements.push("🎯 Weekly Goal Champion");
        
        setAchievements(newAchievements);
      }

    } catch (error) {
      console.error('Error loading streak data:', error);
      toast.error('Failed to load streak data');
    } finally {
      setLoading(false);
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
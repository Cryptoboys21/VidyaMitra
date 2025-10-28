import { useEffect, useRef } from 'react';
import { toast } from 'sonner';
import { Award, Brain, Clock, TrendingUp, Star } from 'lucide-react';

interface Achievement {
  type: 'questions' | 'concepts' | 'time' | 'streak' | 'efficiency';
  milestone: number;
  title: string;
  description: string;
}

const achievements: Achievement[] = [
  { type: 'questions', milestone: 5, title: 'Curious Mind', description: 'Asked 5 questions!' },
  { type: 'questions', milestone: 10, title: 'Persistent Learner', description: 'Asked 10 questions!' },
  { type: 'questions', milestone: 25, title: 'Question Master', description: 'Asked 25 questions!' },
  { type: 'questions', milestone: 50, title: 'Knowledge Seeker', description: 'Asked 50 questions!' },
  
  { type: 'concepts', milestone: 5, title: 'Concept Explorer', description: 'Learned 5 concepts!' },
  { type: 'concepts', milestone: 10, title: 'Concept Master', description: 'Mastered 10 concepts!' },
  { type: 'concepts', milestone: 25, title: 'Concept Expert', description: 'Mastered 25 concepts!' },
  
  { type: 'time', milestone: 30, title: 'Half Hour Hero', description: 'Studied for 30 minutes!' },
  { type: 'time', milestone: 60, title: '1 Hour Champion', description: 'Studied for 1 hour!' },
  { type: 'time', milestone: 120, title: '2 Hour Legend', description: 'Studied for 2 hours!' },
  
  { type: 'efficiency', milestone: 80, title: 'Efficient Learner', description: '80% efficiency!' },
  { type: 'efficiency', milestone: 90, title: 'Super Efficient', description: '90% efficiency!' },
];

const getIcon = (type: string) => {
  switch (type) {
    case 'questions':
      return Brain;
    case 'concepts':
      return Star;
    case 'time':
      return Clock;
    case 'efficiency':
      return TrendingUp;
    default:
      return Award;
  }
};

interface AchievementToastProps {
  questionsAsked: number;
  conceptsLearned: number;
  timeSpentMinutes: number;
  efficiency: number;
}

export function useAchievements({ questionsAsked, conceptsLearned, timeSpentMinutes, efficiency }: AchievementToastProps) {
  const shownAchievements = useRef<Set<string>>(new Set());

  useEffect(() => {
    // Check for question milestones
    const questionAchievement = achievements.find(
      a => a.type === 'questions' && a.milestone === questionsAsked
    );
    if (questionAchievement) {
      const key = `${questionAchievement.type}-${questionAchievement.milestone}`;
      if (!shownAchievements.current.has(key)) {
        shownAchievements.current.add(key);
        showAchievement(questionAchievement);
      }
    }
  }, [questionsAsked]);

  useEffect(() => {
    // Check for concept milestones
    const conceptAchievement = achievements.find(
      a => a.type === 'concepts' && a.milestone === conceptsLearned
    );
    if (conceptAchievement) {
      const key = `${conceptAchievement.type}-${conceptAchievement.milestone}`;
      if (!shownAchievements.current.has(key)) {
        shownAchievements.current.add(key);
        showAchievement(conceptAchievement);
      }
    }
  }, [conceptsLearned]);

  useEffect(() => {
    // Check for time milestones
    const timeAchievement = achievements.find(
      a => a.type === 'time' && a.milestone === timeSpentMinutes
    );
    if (timeAchievement) {
      const key = `${timeAchievement.type}-${timeAchievement.milestone}`;
      if (!shownAchievements.current.has(key)) {
        shownAchievements.current.add(key);
        showAchievement(timeAchievement);
      }
    }
  }, [timeSpentMinutes]);

  useEffect(() => {
    // Check for efficiency milestones
    const efficiencyAchievement = achievements.find(
      a => a.type === 'efficiency' && a.milestone <= Math.round(efficiency)
    );
    if (efficiencyAchievement) {
      const key = `${efficiencyAchievement.type}-${efficiencyAchievement.milestone}`;
      if (!shownAchievements.current.has(key)) {
        shownAchievements.current.add(key);
        showAchievement(efficiencyAchievement);
      }
    }
  }, [efficiency]);
}

function showAchievement(achievement: Achievement) {
  const Icon = getIcon(achievement.type);
  
  toast.success(
    <div className="flex items-start gap-3">
      <div className="p-2 bg-yellow-100 rounded-full">
        <Icon className="w-5 h-5 text-yellow-600" />
      </div>
      <div>
        <p className="font-bold">🎉 Achievement Unlocked!</p>
        <p className="font-semibold text-sm">{achievement.title}</p>
        <p className="text-xs text-muted-foreground">{achievement.description}</p>
      </div>
    </div>,
    {
      duration: 5000,
      position: 'top-center',
      className: 'border-2 border-yellow-400',
    }
  );
}

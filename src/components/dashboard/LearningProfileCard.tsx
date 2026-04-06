import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Skeleton } from '@/components/ui/skeleton';
import { 
  TrendingUp, 
  TrendingDown, 
  Minus, 
  Brain, 
  Target, 
  Clock, 
  Zap,
  AlertTriangle,
  CheckCircle2,
  BarChart3
} from 'lucide-react';
import { useLearningProfile, getLearningPaceColor, getDifficultyLevelColor } from '@/hooks/useLearningProfile';
import { useTranslation } from '@/hooks/useTranslation';

interface LearningProfileCardProps {
  className?: string;
}

export function LearningProfileCard({ className }: LearningProfileCardProps) {
  const { profile, computed, loading, error } = useLearningProfile();
  const { t } = useTranslation();

  if (loading) {
    return (
      <Card className={className}>
        <CardHeader>
          <Skeleton className="h-6 w-48" />
        </CardHeader>
        <CardContent className="space-y-4">
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-3/4" />
          <Skeleton className="h-20 w-full" />
        </CardContent>
      </Card>
    );
  }

  if (error || !profile || !computed) {
    return (
      <Card className={className}>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Brain className="h-5 w-5" />
            Learning Profile
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground text-sm">
            Complete a mastery test to build your learning profile!
          </p>
        </CardContent>
      </Card>
    );
  }

  const getPaceIcon = () => {
    switch (profile.learning_pace) {
      case 'fast':
        return <TrendingUp className="h-4 w-4" />;
      case 'slow':
        return <TrendingDown className="h-4 w-4" />;
      default:
        return <Minus className="h-4 w-4" />;
    }
  };

  return (
    <Card className={className}>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Brain className="h-5 w-5 text-primary" />
            Your Learning Profile
          </div>
          <Badge 
            variant="secondary" 
            className={getLearningPaceColor(profile.learning_pace)}
          >
            {getPaceIcon()}
            <span className="ml-1 capitalize">{profile.learning_pace} Learner</span>
          </Badge>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Difficulty Level */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-sm">
            <span className="flex items-center gap-1.5">
              <Target className="h-4 w-4 text-muted-foreground" />
              Difficulty Level
            </span>
            <span className={`font-medium ${getDifficultyLevelColor(profile.current_difficulty_level)}`}>
              {computed.difficultyLabel}
            </span>
          </div>
          <Progress 
            value={profile.current_difficulty_level * 100} 
            className="h-2"
          />
          <p className="text-xs text-muted-foreground">
            Questions are adapted to your skill level
          </p>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {/* Accuracy */}
          <div className="bg-muted/50 rounded-lg p-3">
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground mb-1">
              <BarChart3 className="h-3.5 w-3.5" />
              Overall Accuracy
            </div>
            <div className="text-lg font-semibold">
              {computed.overallAccuracy}%
            </div>
            <div className="text-xs text-muted-foreground">
              {profile.total_questions_correct}/{profile.total_questions_attempted} correct
            </div>
          </div>

          {/* Mastery Pass Rate */}
          <div className="bg-muted/50 rounded-lg p-3">
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground mb-1">
              <Zap className="h-3.5 w-3.5" />
              Mastery Pass Rate
            </div>
            <div className="text-lg font-semibold">
              {computed.masteryPassRate}%
            </div>
            <div className="text-xs text-muted-foreground">
              {profile.total_mastery_tests_passed}/{profile.total_mastery_tests_taken} tests passed
            </div>
          </div>
        </div>

        {/* Concepts Summary */}
        <div className="flex items-center gap-4 text-sm">
          <div className="flex items-center gap-1.5">
            <CheckCircle2 className="h-4 w-4 text-green-500" />
            <span className="font-medium">{computed.masteredConceptsCount}</span>
            <span className="text-muted-foreground">Mastered</span>
          </div>
          <div className="flex items-center gap-1.5">
            <AlertTriangle className="h-4 w-4 text-orange-500" />
            <span className="font-medium">{computed.weakConceptsCount}</span>
            <span className="text-muted-foreground">Need Practice</span>
          </div>
        </div>

        {/* Weak Concepts (if any) */}
        {profile.weak_concepts && profile.weak_concepts.length > 0 && (
          <div className="border-t pt-3">
            <p className="text-xs font-medium text-muted-foreground mb-2">
              Topics to Review:
            </p>
            <div className="flex flex-wrap gap-1.5">
              {profile.weak_concepts.slice(0, 5).map((concept, idx) => (
                <Badge 
                  key={idx} 
                  variant="outline" 
                  className="text-xs bg-orange-50 border-orange-200 text-orange-700"
                >
                  {concept.topic}
                </Badge>
              ))}
              {profile.weak_concepts.length > 5 && (
                <Badge variant="outline" className="text-xs">
                  +{profile.weak_concepts.length - 5} more
                </Badge>
              )}
            </div>
          </div>
        )}

        {/* Learning Pace Description */}
        <div className="bg-primary/5 rounded-lg p-3 text-sm">
          <p className="text-muted-foreground">
            {computed.paceDescription}
          </p>
        </div>
      </CardContent>
    </Card>
  );
}

export default LearningProfileCard;

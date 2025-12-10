import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

interface LearningProfile {
  id: string;
  student_id: string;
  learning_pace: 'fast' | 'moderate' | 'slow';
  preferred_session_length: number;
  current_difficulty_level: number;
  difficulty_progression_rate: number;
  weak_concepts: Array<{
    subject: string;
    topic: string;
    last_failed_at: string;
    score: number;
    fail_count: number;
  }>;
  mastered_concepts: Array<{
    subject: string;
    topic: string;
    mastered_at: string;
    score: number;
  }>;
  best_subjects: Array<{ subject: string; accuracy: number }>;
  struggle_patterns: Array<{ pattern: string; frequency: number }>;
  avg_session_duration_minutes: number;
  preferred_study_time: 'morning' | 'afternoon' | 'evening' | 'night' | 'anytime';
  consistency_score: number;
  preferred_hint_level: 1 | 2 | 3;
  analogies_that_worked: Array<{
    subject: string;
    topic: string;
    analogy: string;
    success_count: number;
  }>;
  misconceptions_identified: Array<{
    subject: string;
    topic: string;
    misconception: string;
    times_occurred: number;
  }>;
  total_questions_attempted: number;
  total_questions_correct: number;
  total_mastery_tests_taken: number;
  total_mastery_tests_passed: number;
  created_at: string;
  updated_at: string;
}

interface ComputedMetrics {
  overallAccuracy: number;
  masteryPassRate: number;
  difficultyLabel: string;
  paceDescription: string;
  weakConceptsCount: number;
  masteredConceptsCount: number;
}

interface LearningProfileData {
  profile: LearningProfile;
  computed: ComputedMetrics;
}

export function useLearningProfile(studentId?: string) {
  const [data, setData] = useState<LearningProfileData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { toast } = useToast();

  const fetchProfile = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        setError('Not authenticated');
        return;
      }

      const { data: responseData, error: fetchError } = await supabase.functions.invoke(
        'get-learning-profile',
        {
          body: { studentId }
        }
      );

      if (fetchError) {
        throw fetchError;
      }

      if (responseData.error) {
        throw new Error(responseData.error);
      }

      setData(responseData);
    } catch (err: any) {
      console.error('Error fetching learning profile:', err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [studentId]);

  const updateProfile = useCallback(async (updates: {
    sessionDurationMinutes?: number;
    studyTime?: 'morning' | 'afternoon' | 'evening' | 'night';
    preferredHintLevel?: 1 | 2 | 3;
    effectiveAnalogy?: {
      subject: string;
      topic: string;
      analogy: string;
    };
    misconception?: {
      subject: string;
      topic: string;
      misconception: string;
    };
  }) => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        throw new Error('Not authenticated');
      }

      const { data: responseData, error: updateError } = await supabase.functions.invoke(
        'update-learning-profile',
        {
          body: updates
        }
      );

      if (updateError) {
        throw updateError;
      }

      if (responseData.error) {
        throw new Error(responseData.error);
      }

      // Refresh the profile data
      await fetchProfile();

      return responseData;
    } catch (err: any) {
      console.error('Error updating learning profile:', err);
      toast({
        title: 'Update Failed',
        description: err.message,
        variant: 'destructive'
      });
      throw err;
    }
  }, [fetchProfile, toast]);

  useEffect(() => {
    fetchProfile();
  }, [fetchProfile]);

  return {
    profile: data?.profile ?? null,
    computed: data?.computed ?? null,
    loading,
    error,
    refetch: fetchProfile,
    updateProfile
  };
}

// Helper function to get difficulty distribution based on student's level
export function getAdaptiveDifficultyDistribution(difficultyLevel: number): {
  easy: number;
  medium: number;
  hard: number;
} {
  if (difficultyLevel < 0.25) {
    // Beginner: 3 easy, 2 medium, 0 hard
    return { easy: 3, medium: 2, hard: 0 };
  } else if (difficultyLevel < 0.5) {
    // Lower Intermediate: 2 easy, 2 medium, 1 hard
    return { easy: 2, medium: 2, hard: 1 };
  } else if (difficultyLevel < 0.7) {
    // Upper Intermediate: 1 easy, 3 medium, 1 hard
    return { easy: 1, medium: 3, hard: 1 };
  } else if (difficultyLevel < 0.85) {
    // Advanced: 1 easy, 2 medium, 2 hard
    return { easy: 1, medium: 2, hard: 2 };
  } else {
    // Expert: 0 easy, 2 medium, 3 hard
    return { easy: 0, medium: 2, hard: 3 };
  }
}

// Helper function to get learning pace color
export function getLearningPaceColor(pace: string): string {
  switch (pace) {
    case 'fast':
      return 'text-green-600 bg-green-100';
    case 'slow':
      return 'text-orange-600 bg-orange-100';
    default:
      return 'text-blue-600 bg-blue-100';
  }
}

// Helper function to get difficulty level color
export function getDifficultyLevelColor(level: number): string {
  if (level < 0.25) return 'text-green-600';
  if (level < 0.5) return 'text-blue-600';
  if (level < 0.75) return 'text-orange-600';
  return 'text-red-600';
}

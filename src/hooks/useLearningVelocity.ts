import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';

interface VelocityData {
  id: string;
  student_id: string;
  subject: string;
  week_start_date: string;
  topics_started: number | null;
  topics_completed: number | null;
  questions_attempted: number | null;
  questions_correct: number | null;
  time_spent_minutes: number | null;
  mastery_tests_taken: number | null;
  mastery_tests_passed: number | null;
  avg_mastery_score: number | null;
  improvement_rate: number | null;
  consistency_score: number | null;
  velocity_score: number | null;
}

interface VelocityInsights {
  velocityRating: 'excellent' | 'good' | 'moderate' | 'needs_improvement';
  consistencyRating: 'very_consistent' | 'consistent' | 'variable';
  improvementTrend: 'accelerating' | 'improving' | 'stable' | 'declining' | 'insufficient_data';
  weeklyChange: number | null;
}

interface UseLearningVelocityReturn {
  velocityData: VelocityData[];
  currentWeekVelocity: VelocityData | null;
  insights: VelocityInsights;
  isLoading: boolean;
  error: string | null;
  refreshVelocity: (subject?: string) => Promise<void>;
  calculateVelocityNow: (subject: string) => Promise<void>;
}

// Get Monday of the week for a date
function getWeekStart(date: Date): string {
  const d = new Date(date);
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1);
  d.setDate(diff);
  d.setHours(0, 0, 0, 0);
  return d.toISOString().split('T')[0];
}

export function useLearningVelocity(subject?: string): UseLearningVelocityReturn {
  const [velocityData, setVelocityData] = useState<VelocityData[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const currentWeekStart = getWeekStart(new Date());

  const fetchVelocityData = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);

      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        setError('Not authenticated');
        return;
      }

      let query = supabase
        .from('learning_velocity')
        .select('*')
        .eq('student_id', user.id)
        .order('week_start_date', { ascending: false })
        .limit(12); // Last 12 weeks

      if (subject) {
        query = query.eq('subject', subject);
      }

      const { data, error: fetchError } = await query;

      if (fetchError) throw fetchError;

      setVelocityData(data || []);
    } catch (err) {
      console.error('Error fetching velocity data:', err);
      setError(err instanceof Error ? err.message : 'Failed to fetch velocity data');
    } finally {
      setIsLoading(false);
    }
  }, [subject]);

  const calculateVelocityNow = useCallback(async (targetSubject: string) => {
    try {
      setIsLoading(true);
      
      const { data, error } = await supabase.functions.invoke('calculate-learning-velocity', {
        body: { subject: targetSubject, weekStart: currentWeekStart }
      });

      if (error) throw error;

      // Refresh the data after calculation
      await fetchVelocityData();
    } catch (err) {
      console.error('Error calculating velocity:', err);
      setError(err instanceof Error ? err.message : 'Failed to calculate velocity');
    } finally {
      setIsLoading(false);
    }
  }, [currentWeekStart, fetchVelocityData]);

  useEffect(() => {
    fetchVelocityData();
  }, [fetchVelocityData]);

  // Get current week's velocity
  const currentWeekVelocity = velocityData.find(v => v.week_start_date === currentWeekStart) || null;
  
  // Get previous week for comparison
  const prevWeekStart = new Date(currentWeekStart);
  prevWeekStart.setDate(prevWeekStart.getDate() - 7);
  const prevWeekVelocity = velocityData.find(
    v => v.week_start_date === prevWeekStart.toISOString().split('T')[0]
  );

  // Calculate insights
  const velocityScore = currentWeekVelocity?.velocity_score ?? 0;
  const consistencyScore = currentWeekVelocity?.consistency_score ?? 0;
  const improvementRate = currentWeekVelocity?.improvement_rate;
  
  const velocityRating: VelocityInsights['velocityRating'] = 
    velocityScore >= 80 ? 'excellent' : 
    velocityScore >= 60 ? 'good' : 
    velocityScore >= 40 ? 'moderate' : 'needs_improvement';

  const consistencyRating: VelocityInsights['consistencyRating'] = 
    consistencyScore >= 80 ? 'very_consistent' : 
    consistencyScore >= 60 ? 'consistent' : 'variable';

  let improvementTrend: VelocityInsights['improvementTrend'] = 'insufficient_data';
  if (improvementRate !== null && improvementRate !== undefined) {
    if (improvementRate > 5) improvementTrend = 'accelerating';
    else if (improvementRate > 0) improvementTrend = 'improving';
    else if (improvementRate >= -5) improvementTrend = 'stable';
    else improvementTrend = 'declining';
  }

  const weeklyChange = prevWeekVelocity && currentWeekVelocity
    ? (currentWeekVelocity.velocity_score ?? 0) - (prevWeekVelocity.velocity_score ?? 0)
    : null;

  const insights: VelocityInsights = {
    velocityRating,
    consistencyRating,
    improvementTrend,
    weeklyChange
  };

  return {
    velocityData,
    currentWeekVelocity,
    insights,
    isLoading,
    error,
    refreshVelocity: fetchVelocityData,
    calculateVelocityNow
  };
}

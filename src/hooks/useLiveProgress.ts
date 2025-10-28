import { useState, useEffect, useCallback, useMemo } from 'react';
import { supabase } from '@/integrations/supabase/client';

interface LiveProgressState {
  conceptsLearned: string[];
  questionsAsked: number;
  hintsUsed: number;
  timeSpentMinutes: number;
  currentStreak: number;
  totalSessions: number;
}

export function useLiveProgress(studentId: string, subject?: string) {
  const [progress, setProgress] = useState<LiveProgressState>({
    conceptsLearned: [],
    questionsAsked: 0,
    hintsUsed: 0,
    timeSpentMinutes: 0,
    currentStreak: 0,
    totalSessions: 0,
  });
  const [loading, setLoading] = useState(true);

  const loadProgress = useCallback(async () => {
    try {
      // Load learning paths
      const { data: learningPaths } = await supabase
        .from('learning_paths')
        .select('*')
        .eq('student_id', studentId)
        .eq('subject', subject || '');

      // Load today's progress
      const today = new Date().toISOString().split('T')[0];
      const { data: todayProgress } = await supabase
        .from('student_progress')
        .select('*')
        .eq('student_id', studentId)
        .eq('date', today)
        .maybeSingle();

      // Load sessions count
      const { data: sessions } = await supabase
        .from('teaching_sessions')
        .select('id', { count: 'exact' })
        .eq('student_id', studentId);

      const path = learningPaths?.[0];
      
      setProgress({
        conceptsLearned: path?.concepts_mastered || [],
        questionsAsked: todayProgress?.questions_asked || 0,
        hintsUsed: todayProgress?.hints_used || 0,
        timeSpentMinutes: todayProgress?.time_spent_minutes || 0,
        currentStreak: 0, // Calculate from multiple days
        totalSessions: sessions?.length || 0,
      });
    } catch (error) {
      console.error('Error loading live progress:', error);
    } finally {
      setLoading(false);
    }
  }, [studentId, subject]);

  useEffect(() => {
    loadProgress();
  }, [loadProgress]);

  // Increment stats live
  const incrementQuestions = useCallback(() => {
    setProgress(prev => ({
      ...prev,
      questionsAsked: prev.questionsAsked + 1,
    }));
  }, []);

  const incrementHints = useCallback(() => {
    setProgress(prev => ({
      ...prev,
      hintsUsed: prev.hintsUsed + 1,
    }));
  }, []);

  const addConcept = useCallback((concept: string) => {
    setProgress(prev => {
      if (prev.conceptsLearned.includes(concept)) return prev;
      return {
        ...prev,
        conceptsLearned: [...prev.conceptsLearned, concept],
      };
    });
  }, []);

  const addTimeSpent = useCallback((minutes: number) => {
    setProgress(prev => ({
      ...prev,
      timeSpentMinutes: prev.timeSpentMinutes + minutes,
    }));
  }, []);

  return useMemo(() => ({
    progress,
    loading,
    incrementQuestions,
    incrementHints,
    addConcept,
    addTimeSpent,
    refresh: loadProgress,
  }), [progress, loading, incrementQuestions, incrementHints, addConcept, addTimeSpent, loadProgress]);
}

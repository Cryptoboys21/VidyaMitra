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

      // PRIMARY SOURCE: Get today's questions from questions table
      const today = new Date().toISOString().split('T')[0];
      const { data: todayQuestions } = await supabase
        .from('questions')
        .select('id, hints_used')
        .eq('student_id', studentId)
        .gte('created_at', today);

      const questionsAsked = todayQuestions?.length || 0;
      const hintsUsed = todayQuestions?.reduce((sum, q) => sum + (q.hints_used || 0), 0) || 0;

      // Get time estimate from today's teaching sessions
      const { data: todaySessions } = await supabase
        .from('teaching_sessions')
        .select('created_at, last_interaction_at')
        .eq('student_id', studentId)
        .gte('created_at', today);

      const timeSpentMinutes = todaySessions?.reduce((sum, s) => {
        if (s.last_interaction_at) {
          const start = new Date(s.created_at);
          const end = new Date(s.last_interaction_at);
          const minutes = Math.round((end.getTime() - start.getTime()) / 60000);
          return sum + Math.min(minutes, 120); // Cap at 2 hours per session
        }
        return sum + 5; // Default 5 min per session
      }, 0) || 0;

      // Load sessions count
      const { data: sessions } = await supabase
        .from('teaching_sessions')
        .select('id', { count: 'exact' })
        .eq('student_id', studentId);

      const path = learningPaths?.[0];
      
      setProgress({
        conceptsLearned: path?.concepts_mastered || [],
        questionsAsked,
        hintsUsed,
        timeSpentMinutes,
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

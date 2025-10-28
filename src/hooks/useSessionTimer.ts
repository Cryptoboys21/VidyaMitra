import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { supabase } from '@/integrations/supabase/client';

interface UseSessionTimerProps {
  sessionId: string | null;
  subject: string;
  topic: string;
  onTimeUpdate?: (minutes: number) => void;
}

export function useSessionTimer({ sessionId, subject, topic, onTimeUpdate }: UseSessionTimerProps) {
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [isActive, setIsActive] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  
  const startTime = useRef<Date>(new Date());
  const lastSyncTime = useRef<Date>(new Date());
  const syncIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const tickIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const pauseTimeRef = useRef<Date | null>(null);

  // Sync to database
  const syncToDatabase = useCallback(async (isFinalSync = false) => {
    if (!sessionId) return;

    try {
      const now = new Date();
      const minutesSinceLastSync = Math.round((now.getTime() - lastSyncTime.current.getTime()) / 60000);
      
      if (minutesSinceLastSync === 0 && !isFinalSync) return;

      console.log(`[SessionTimer] Syncing ${minutesSinceLastSync} minutes to database`, { sessionId, isFinalSync });

      // Update teaching session duration
      await supabase
        .from('teaching_sessions')
        .update({
          last_interaction_at: now.toISOString(),
        })
        .eq('id', sessionId);

      // Track activity
      await supabase.functions.invoke('track-student-activity', {
        body: {
          question_id: sessionId,
          subject: subject,
          topic: topic,
          hints_used: 0,
          time_spent_minutes: minutesSinceLastSync,
          concepts: []
        }
      });

      lastSyncTime.current = now;
      
      if (onTimeUpdate) {
        onTimeUpdate(Math.round(elapsedSeconds / 60));
      }
    } catch (error) {
      console.error('[SessionTimer] Error syncing to database:', error);
    }
  }, [sessionId, subject, topic, elapsedSeconds, onTimeUpdate]);

  // Start timer
  const start = useCallback(() => {
    if (isActive) return;
    
    console.log('[SessionTimer] Starting timer');
    startTime.current = new Date();
    lastSyncTime.current = new Date();
    setIsActive(true);
    setIsPaused(false);
    setElapsedSeconds(0);
  }, [isActive]);

  // Pause timer (when tab becomes inactive)
  const pause = useCallback(() => {
    if (!isActive || isPaused) return;
    
    console.log('[SessionTimer] Pausing timer');
    setIsPaused(true);
    pauseTimeRef.current = new Date();
  }, [isActive, isPaused]);

  // Resume timer (when tab becomes active again)
  const resume = useCallback(() => {
    if (!isActive || !isPaused) return;
    
    console.log('[SessionTimer] Resuming timer');
    
    if (pauseTimeRef.current) {
      const pauseDuration = new Date().getTime() - pauseTimeRef.current.getTime();
      startTime.current = new Date(startTime.current.getTime() + pauseDuration);
      pauseTimeRef.current = null;
    }
    
    setIsPaused(false);
  }, [isActive, isPaused]);

  // Stop timer and do final sync
  const stop = useCallback(async () => {
    if (!isActive) return;
    
    console.log('[SessionTimer] Stopping timer');
    setIsActive(false);
    await syncToDatabase(true);
  }, [isActive, syncToDatabase]);

  // Set up visibility change listener (pause when tab inactive)
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.hidden) {
        pause();
      } else {
        resume();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, [pause, resume]);

  // Set up tick interval (update every second)
  useEffect(() => {
    if (isActive && !isPaused) {
      tickIntervalRef.current = setInterval(() => {
        const now = new Date();
        const elapsed = Math.floor((now.getTime() - startTime.current.getTime()) / 1000);
        setElapsedSeconds(elapsed);
      }, 1000);
    } else {
      if (tickIntervalRef.current) {
        clearInterval(tickIntervalRef.current);
        tickIntervalRef.current = null;
      }
    }

    return () => {
      if (tickIntervalRef.current) {
        clearInterval(tickIntervalRef.current);
      }
    };
  }, [isActive, isPaused]);

  // Set up sync interval (sync every 30 seconds)
  useEffect(() => {
    if (isActive && !isPaused) {
      syncIntervalRef.current = setInterval(() => {
        syncToDatabase(false);
      }, 30000); // 30 seconds
    } else {
      if (syncIntervalRef.current) {
        clearInterval(syncIntervalRef.current);
        syncIntervalRef.current = null;
      }
    }

    return () => {
      if (syncIntervalRef.current) {
        clearInterval(syncIntervalRef.current);
      }
    };
  }, [isActive, isPaused, syncToDatabase]);

  // Final sync on unmount
  useEffect(() => {
    return () => {
      if (isActive) {
        syncToDatabase(true);
      }
    };
  }, [isActive, syncToDatabase]);

  // Handle page unload (save before leaving)
  useEffect(() => {
    const handleBeforeUnload = () => {
      if (isActive) {
        syncToDatabase(true);
      }
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [isActive, syncToDatabase]);

  const formatTime = useCallback((seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  }, []);

  return useMemo(() => ({
    elapsedSeconds,
    elapsedMinutes: Math.floor(elapsedSeconds / 60),
    formattedTime: formatTime(elapsedSeconds),
    isActive,
    isPaused,
    start,
    stop,
    pause,
    resume,
  }), [elapsedSeconds, formatTime, isActive, isPaused, start, stop, pause, resume]);
}

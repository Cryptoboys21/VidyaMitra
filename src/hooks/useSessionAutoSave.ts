import { useEffect, useRef, useCallback, useMemo } from 'react';
import { supabase } from '@/integrations/supabase/client';

interface SessionState {
  questionId: string;
  conversationId: string | null;
  messages: any[];
  hintsRevealed: number;
  lastActivity: string;
}

interface UseSessionAutoSaveProps {
  enabled: boolean;
  sessionState: SessionState;
  onRestore?: (state: SessionState) => void;
}

export function useSessionAutoSave({ enabled, sessionState, onRestore }: UseSessionAutoSaveProps) {
  const autoSaveIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const lastSaveTimeRef = useRef<Date>(new Date());

  // Save to localStorage
  const saveToLocalStorage = useCallback((state: SessionState) => {
    try {
      const key = `session_${state.questionId}`;
      localStorage.setItem(key, JSON.stringify({
        ...state,
        savedAt: new Date().toISOString(),
      }));
      console.log('[AutoSave] Saved to localStorage:', key);
    } catch (error) {
      console.error('[AutoSave] Error saving to localStorage:', error);
    }
  }, []);

  // Save to database
  const saveToDatabase = useCallback(async (state: SessionState) => {
    if (!state.conversationId) return;

    try {
      await supabase
        .from('teaching_sessions')
        .update({
          messages: state.messages,
          last_interaction_at: new Date().toISOString(),
        })
        .eq('id', state.conversationId);
      
      console.log('[AutoSave] Saved to database:', state.conversationId);
      lastSaveTimeRef.current = new Date();
    } catch (error) {
      console.error('[AutoSave] Error saving to database:', error);
    }
  }, []);

  // Full save (both localStorage and database)
  const save = useCallback(async () => {
    if (!enabled || !sessionState.questionId) return;

    saveToLocalStorage(sessionState);
    await saveToDatabase(sessionState);
  }, [enabled, sessionState, saveToLocalStorage, saveToDatabase]);

  // Restore from localStorage
  const restore = useCallback(() => {
    if (!sessionState.questionId) return null;

    try {
      const key = `session_${sessionState.questionId}`;
      const savedData = localStorage.getItem(key);
      
      if (savedData) {
        const parsed = JSON.parse(savedData);
        console.log('[AutoSave] Restored from localStorage:', key);
        return parsed as SessionState & { savedAt: string };
      }
    } catch (error) {
      console.error('[AutoSave] Error restoring from localStorage:', error);
    }
    
    return null;
  }, [sessionState.questionId]);

  // Clear saved state
  const clearSaved = useCallback(() => {
    if (!sessionState.questionId) return;

    try {
      const key = `session_${sessionState.questionId}`;
      localStorage.removeItem(key);
      console.log('[AutoSave] Cleared saved state:', key);
    } catch (error) {
      console.error('[AutoSave] Error clearing saved state:', error);
    }
  }, [sessionState.questionId]);

  // Set up auto-save interval (every 1 minute)
  useEffect(() => {
    if (enabled && sessionState.conversationId) {
      autoSaveIntervalRef.current = setInterval(() => {
        save();
      }, 60000); // 60 seconds
    } else {
      if (autoSaveIntervalRef.current) {
        clearInterval(autoSaveIntervalRef.current);
        autoSaveIntervalRef.current = null;
      }
    }

    return () => {
      if (autoSaveIntervalRef.current) {
        clearInterval(autoSaveIntervalRef.current);
      }
    };
  }, [enabled, sessionState.conversationId, save]);

  // Save on unmount
  useEffect(() => {
    return () => {
      if (enabled && sessionState.conversationId) {
        save();
      }
    };
  }, [enabled, sessionState.conversationId, save]);

  // Save on page unload
  useEffect(() => {
    const handleBeforeUnload = () => {
      if (enabled && sessionState.conversationId) {
        saveToLocalStorage(sessionState);
      }
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [enabled, sessionState, saveToLocalStorage]);

  // Try to restore on mount
  useEffect(() => {
    if (enabled && sessionState.questionId && onRestore) {
      const restored = restore();
      if (restored) {
        // Check if saved data is recent (within 24 hours)
        const savedAt = new Date(restored.savedAt);
        const now = new Date();
        const hoursSinceLastSave = (now.getTime() - savedAt.getTime()) / (1000 * 60 * 60);
        
        if (hoursSinceLastSave < 24) {
          console.log('[AutoSave] Restoring session from', hoursSinceLastSave.toFixed(1), 'hours ago');
          onRestore(restored);
        } else {
          console.log('[AutoSave] Saved session too old, not restoring');
          clearSaved();
        }
      }
    }
  }, []); // Only run once on mount

  return useMemo(() => ({
    save,
    restore,
    clearSaved,
    lastSaveTime: lastSaveTimeRef.current,
  }), [save, restore, clearSaved]);
}

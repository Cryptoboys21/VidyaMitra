import { useEffect, useRef, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';

interface DNASessionTrackingOptions {
  /** Whether tracking is enabled (e.g., only when user is logged in) */
  enabled: boolean;
  /** Session identifier */
  sessionId: string | null;
  /** Event source identifier (e.g., 'tutor_chat', 'mastery_test', 'practice_test') */
  eventSource: string;
  /** Subject being studied */
  subject: string;
  /** Topic being studied */
  topic: string;
  /** Academic level */
  academicLevel?: string;
}

interface DNAEventData {
  session_id?: string | null;
  message_count?: number;
  duration_minutes?: number;
  questions_attempted?: number;
  questions_correct?: number;
  accuracy_rate?: number;
  topics_covered?: string[];
  hints_used?: number;
  concepts_learned?: string[];
  [key: string]: any;
}

/**
 * Custom hook for tracking Learning DNA session events
 * 
 * Automatically tracks:
 * - session_start when component mounts (and sessionId is available)
 * - session_end when component unmounts (with duration)
 * 
 * Also provides methods to track custom events during the session.
 */
export function useDNASessionTracking({
  enabled,
  sessionId,
  eventSource,
  subject,
  topic,
  academicLevel = 'high-school'
}: DNASessionTrackingOptions) {
  const sessionStartTimeRef = useRef<number | null>(null);
  const hasTrackedStartRef = useRef<boolean>(false);
  const sessionIdRef = useRef<string | null>(sessionId);

  // Keep sessionId ref updated
  useEffect(() => {
    sessionIdRef.current = sessionId;
  }, [sessionId]);

  /**
   * Track a DNA event
   */
  const trackDNAEvent = useCallback(async (
    eventType: string,
    eventData: DNAEventData = {}
  ): Promise<boolean> => {
    if (!enabled) {
      console.log('[DNA] Tracking disabled, skipping event:', eventType);
      return false;
    }

    try {
      const { error } = await supabase.functions.invoke('learning-dna-engine', {
        body: {
          action: 'update',
          event: {
            event_type: eventType,
            event_source: eventSource,
            subject,
            topic,
            event_data: {
              session_id: sessionIdRef.current,
              academic_level: academicLevel,
              ...eventData
            }
          }
        }
      });

      if (error) {
        console.error(`[DNA] Failed to track ${eventType}:`, error);
        return false;
      }

      console.log(`[DNA] ${eventType} tracked successfully for ${eventSource}`);
      return true;
    } catch (err) {
      console.error(`[DNA] Error tracking ${eventType}:`, err);
      return false;
    }
  }, [enabled, eventSource, subject, topic, academicLevel]);

  /**
   * Track session start - called once when session begins
   */
  const trackSessionStart = useCallback(async () => {
    if (hasTrackedStartRef.current) {
      return; // Already tracked
    }

    sessionStartTimeRef.current = Date.now();
    hasTrackedStartRef.current = true;

    await trackDNAEvent('session_start', {
      session_id: sessionIdRef.current,
      started_at: new Date().toISOString()
    });
  }, [trackDNAEvent]);

  /**
   * Track session end - called when session ends
   */
  const trackSessionEnd = useCallback(async (additionalData: DNAEventData = {}) => {
    if (!sessionStartTimeRef.current) {
      return; // Session never started properly
    }

    const durationMinutes = Math.round((Date.now() - sessionStartTimeRef.current) / 60000);

    await trackDNAEvent('session_end', {
      session_id: sessionIdRef.current,
      duration_minutes: durationMinutes,
      ended_at: new Date().toISOString(),
      ...additionalData
    });
  }, [trackDNAEvent]);

  /**
   * Track a question being asked in the session
   */
  const trackQuestionAsked = useCallback(async (
    questionData: {
      questionText?: string;
      messageCount?: number;
      prefersVisual?: boolean;
      prefersExample?: boolean;
      prefersStepByStep?: boolean;
      hasImage?: boolean;
    }
  ) => {
    await trackDNAEvent('question_asked', {
      session_id: sessionIdRef.current,
      ...questionData
    });
  }, [trackDNAEvent]);

  /**
   * Track when student indicates understanding
   */
  const trackUnderstanding = useCallback(async (
    understoodConcept: string,
    confidenceLevel?: 'low' | 'medium' | 'high'
  ) => {
    await trackDNAEvent('concept_understood', {
      session_id: sessionIdRef.current,
      concept: understoodConcept,
      confidence_level: confidenceLevel || 'medium'
    });
  }, [trackDNAEvent]);

  /**
   * Track when student shows confusion
   */
  const trackConfusion = useCallback(async (
    confusedAbout: string,
    messageCount?: number
  ) => {
    await trackDNAEvent('confusion_detected', {
      session_id: sessionIdRef.current,
      confused_about: confusedAbout,
      message_count: messageCount,
      frustration_indicator: true
    });
  }, [trackDNAEvent]);

  /**
   * Track hint request
   */
  const trackHintRequest = useCallback(async (hintNumber: number) => {
    await trackDNAEvent('hint_requested', {
      session_id: sessionIdRef.current,
      hint_number: hintNumber
    });
  }, [trackDNAEvent]);

  // Auto-track session start when sessionId becomes available
  useEffect(() => {
    if (enabled && sessionId && !hasTrackedStartRef.current) {
      trackSessionStart();
    }
  }, [enabled, sessionId, trackSessionStart]);

  // Auto-track session end on unmount
  useEffect(() => {
    return () => {
      if (enabled && hasTrackedStartRef.current && sessionStartTimeRef.current) {
        // Fire and forget - component is unmounting
        const durationMinutes = Math.round((Date.now() - sessionStartTimeRef.current) / 60000);
        
        // Use navigator.sendBeacon for reliable unmount tracking
        const eventPayload = {
          action: 'update',
          event: {
            event_type: 'session_end',
            event_source: eventSource,
            subject,
            topic,
            event_data: {
              session_id: sessionIdRef.current,
              academic_level: academicLevel,
              duration_minutes: durationMinutes,
              ended_at: new Date().toISOString(),
              ended_via: 'component_unmount'
            }
          }
        };

        // Try sendBeacon first for reliable delivery during page unload
        const beaconUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/learning-dna-engine`;
        const blob = new Blob([JSON.stringify(eventPayload)], { type: 'application/json' });
        
        if (navigator.sendBeacon) {
          navigator.sendBeacon(beaconUrl, blob);
          console.log('[DNA] Session end tracked via sendBeacon');
        } else {
          // Fallback to fetch (may not complete during unload)
          supabase.functions.invoke('learning-dna-engine', { body: eventPayload })
            .then(() => console.log('[DNA] Session end tracked via fetch'))
            .catch(err => console.error('[DNA] Session end tracking failed:', err));
        }
      }
    };
  }, []); // Empty deps - only run on unmount

  return {
    trackDNAEvent,
    trackSessionStart,
    trackSessionEnd,
    trackQuestionAsked,
    trackUnderstanding,
    trackConfusion,
    trackHintRequest,
    getSessionDuration: () => sessionStartTimeRef.current 
      ? Math.round((Date.now() - sessionStartTimeRef.current) / 60000)
      : 0
  };
}

// Tutor DNA Integration Helper
// Simplifies integrating LearningDNA into any tutor function

import { getStudentDNA, extractTop5Patterns, generateDNAPrompt, updateDNAFromEvent, PatternData, StudentDNA } from './learningDNA.ts';

// Using 'any' type for Supabase client to ensure compatibility
type SupabaseClient = any;

export interface DNAIntegrationResult {
  dnaPrompt: string;
  studentDNA: StudentDNA | null;
  top5Patterns: PatternData[];
}

/**
 * Initialize DNA context for a tutor session
 * Call this early in the tutor function to get DNA-driven teaching adaptations
 */
export async function initializeDNAContext(
  supabase: SupabaseClient,
  userId: string
): Promise<DNAIntegrationResult> {
  const result: DNAIntegrationResult = {
    dnaPrompt: '',
    studentDNA: null,
    top5Patterns: []
  };

  try {
    const studentDNA = await getStudentDNA(supabase, userId);
    
    if (studentDNA) {
      result.studentDNA = studentDNA;
      
      // Get top 5 patterns - use cached if available, otherwise extract
      const top5Patterns = studentDNA.top_5_patterns?.length > 0 
        ? studentDNA.top_5_patterns 
        : extractTop5Patterns(studentDNA);
      
      result.top5Patterns = top5Patterns;
      
      if (top5Patterns.length > 0) {
        result.dnaPrompt = await generateDNAPrompt(supabase, top5Patterns);
        console.log('🧬 LearningDNA loaded:', {
          totalInteractions: studentDNA.total_interactions,
          patterns: top5Patterns.map(p => `${p.pattern_name}(${(p.confidence * 100).toFixed(0)}%)`).join(', '),
          lastUpdate: studentDNA.last_dna_update
        });
      } else {
        console.log('🧬 LearningDNA initialized - new student, building profile...');
      }
    }
  } catch (error) {
    console.error('🧬 LearningDNA initialization failed (non-critical):', error);
  }

  return result;
}

/**
 * Track a tutor interaction in the student's DNA
 * Call this after processing a tutor response
 */
export async function trackDNAInteraction(
  supabase: SupabaseClient,
  userId: string,
  params: {
    tutorType: string;
    subject: string;
    topic: string;
    userMessage: string;
    sessionId: string;
    messageCount: number;
    hasImage?: boolean;
    academicLevel?: string;
  }
): Promise<void> {
  try {
    const { tutorType, subject, topic, userMessage, sessionId, messageCount, hasImage, academicLevel } = params;
    const lowerMessage = userMessage.toLowerCase();
    
    // Determine event type based on message content
    const isExplanationRequest = lowerMessage.includes('explain') || 
                                 lowerMessage.includes('how') ||
                                 lowerMessage.includes('why') ||
                                 lowerMessage.includes('what is') ||
                                 lowerMessage.includes('tell me');
    
    const eventType = isExplanationRequest ? 'explanation_request' : 'question_answered';
    
    // Detect cognitive preferences
    const prefersVisual = lowerMessage.includes('diagram') || 
                         lowerMessage.includes('draw') ||
                         lowerMessage.includes('show me') ||
                         lowerMessage.includes('visualize') ||
                         lowerMessage.includes('picture') ||
                         lowerMessage.includes('graph');
    
    const prefersExample = lowerMessage.includes('example') || 
                          lowerMessage.includes('for instance') ||
                          lowerMessage.includes('like what') ||
                          lowerMessage.includes('give me');
    
    const prefersStepByStep = lowerMessage.includes('step by step') ||
                              lowerMessage.includes('step-by-step') ||
                              lowerMessage.includes('slowly') ||
                              lowerMessage.includes('one by one');

    await updateDNAFromEvent(supabase, userId, {
      event_type: eventType,
      event_source: tutorType,
      subject: subject,
      topic: topic || 'General',
      event_data: {
        session_id: sessionId,
        message_count: messageCount,
        prefers_visual: prefersVisual,
        prefers_example: prefersExample,
        prefers_step_by_step: prefersStepByStep,
        has_image: hasImage || false,
        academic_level: academicLevel || 'high-school'
      }
    });
    
    console.log('🧬 DNA updated:', { eventType, subject, topic });
  } catch (error) {
    console.error('🧬 DNA tracking failed (non-critical):', error);
  }
}

/**
 * Append DNA prompt to existing context info
 */
export function appendDNAToContext(contextInfo: string, dnaPrompt: string): string {
  if (dnaPrompt) {
    return contextInfo + `\n\n${dnaPrompt}`;
  }
  return contextInfo;
}

// LearningDNA 127-Pattern Adaptive Teaching Engine - Main API
// Handles all DNA operations: get, update, calculate top 5, generate prompts

import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import {
  getStudentDNA,
  extractTop5Patterns,
  generateDNAPrompt,
  updateDNAFromEvent,
  formatDNAOutput,
  getDNAContext,
  type DNAUpdateEvent,
  type PatternData
} from '../_shared/learningDNA.ts';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Get user from auth header
    const authHeader = req.headers.get('Authorization');
    let userId: string | null = null;

    if (authHeader) {
      const token = authHeader.replace('Bearer ', '');
      const { data: { user }, error: authError } = await supabase.auth.getUser(token);
      if (!authError && user) {
        userId = user.id;
      }
    }

    const body = await req.json();
    const { action, student_id, event, next_action, errors } = body;
    
    // =====================================================
    // LOG ERRORS - Handle error logging (doesn't require student ID)
    // =====================================================
    if (action === 'log_errors') {
      if (!errors || !Array.isArray(errors)) {
        return new Response(
          JSON.stringify({ error: 'Errors array required' }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      // Insert errors into a dedicated table or log them
      console.log('[LearningDNA] Logging', errors.length, 'errors');
      
      const errorLogs = errors.map((err: any) => ({
        user_id: err.user_id || userId,
        error_type: err.error_type || 'unknown',
        error_message: err.error_message?.substring(0, 1000) || 'No message',
        error_stack: err.error_stack?.substring(0, 5000),
        component: err.component,
        action: err.action,
        additional_context: err.additional_context || {},
        url: err.url,
        user_agent: err.user_agent,
        error_id: err.error_id,
        logged_at: new Date().toISOString()
      }));

      // Log to dna_update_events as error events for tracking
      for (const errorLog of errorLogs) {
        try {
          await supabase.from('dna_update_events').insert({
            student_id: errorLog.user_id || '00000000-0000-0000-0000-000000000000',
            event_type: 'error_logged',
            event_source: errorLog.component || 'frontend',
            event_data: errorLog,
            patterns_changed: {},
            confidence_after: {}
          });
        } catch (insertError) {
          console.error('[LearningDNA] Failed to insert error log:', insertError);
        }
      }

      return new Response(
        JSON.stringify({ success: true, logged: errors.length }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }
    
    // SECURITY: Always derive student ID from the authenticated user.
    // Reject any request where the client supplies a different student_id,
    // unless the caller is using the service role key for internal use.
    const isServiceRoleCall = authHeader?.replace('Bearer ', '') === supabaseServiceKey;

    if (!isServiceRoleCall) {
      if (!userId) {
        return new Response(
          JSON.stringify({ error: 'Unauthorized' }),
          { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
      if (student_id && student_id !== userId) {
        return new Response(
          JSON.stringify({ error: 'Forbidden: cannot access another student\'s DNA' }),
          { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
    }

    const targetStudentId = isServiceRoleCall ? (student_id || userId) : userId;
    
    if (!targetStudentId) {
      return new Response(
        JSON.stringify({ error: 'Student ID required' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    let result: any;

    switch (action) {
      // =====================================================
      // GET DNA - Fetch complete student DNA
      // =====================================================
      case 'get_dna': {
        const dna = await getStudentDNA(supabase, targetStudentId);
        if (!dna) {
          return new Response(
            JSON.stringify({ error: 'Could not fetch or initialize DNA' }),
            { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          );
        }
        result = { success: true, dna };
        break;
      }

      // =====================================================
      // GET TOP 5 - Extract top 5 patterns with highest confidence
      // =====================================================
      case 'get_top_5': {
        const dna = await getStudentDNA(supabase, targetStudentId);
        if (!dna) {
          return new Response(
            JSON.stringify({ error: 'Could not fetch DNA' }),
            { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          );
        }
        
        // Use cached or extract fresh
        const top5 = dna.top_5_patterns.length > 0 
          ? dna.top_5_patterns 
          : extractTop5Patterns(dna);
        
        result = { success: true, top_5_patterns: top5 };
        break;
      }

      // =====================================================
      // GET DNA CONTEXT - Full context for tutor integration
      // =====================================================
      case 'get_context': {
        const context = await getDNAContext(supabase, targetStudentId);
        if (!context.dna) {
          return new Response(
            JSON.stringify({ error: 'Could not fetch DNA context' }),
            { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          );
        }
        result = {
          success: true,
          dna: context.dna,
          top_5_patterns: context.top5,
          dna_prompt: context.prompt,
          adaptations: context.adaptations
        };
        break;
      }

      // =====================================================
      // GENERATE PROMPT - Get DNA-driven teaching prompt
      // =====================================================
      case 'generate_prompt': {
        const dna = await getStudentDNA(supabase, targetStudentId);
        if (!dna) {
          return new Response(
            JSON.stringify({ error: 'Could not fetch DNA' }),
            { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          );
        }
        
        const top5 = dna.top_5_patterns.length > 0 
          ? dna.top_5_patterns 
          : extractTop5Patterns(dna);
        
        const prompt = await generateDNAPrompt(supabase, top5);
        
        result = { 
          success: true, 
          dna_prompt: prompt,
          top_5_patterns: top5
        };
        break;
      }

      // =====================================================
      // UPDATE DNA - Update patterns based on event
      // =====================================================
      case 'update': {
        if (!event || !event.event_type) {
          return new Response(
            JSON.stringify({ error: 'Event with event_type required' }),
            { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          );
        }

        const updateEvent: DNAUpdateEvent = {
          event_type: event.event_type,
          event_source: event.event_source,
          subject: event.subject,
          topic: event.topic,
          event_data: event.event_data || {}
        };

        const updateResult = await updateDNAFromEvent(supabase, targetStudentId, updateEvent);
        const dnaOutput = formatDNAOutput(updateResult, next_action);

        result = {
          success: true,
          dna_updates: dnaOutput,
          patterns_changed: updateResult.patterns_changed.length
        };
        break;
      }

      // =====================================================
      // RECALCULATE TOP 5 - Force recalculation of top patterns
      // =====================================================
      case 'recalculate_top_5': {
        const { data: top5, error } = await supabase.rpc('calculate_top_5_patterns', {
          p_student_id: targetStudentId
        });

        if (error) {
          console.error('Error recalculating top 5:', error);
          return new Response(
            JSON.stringify({ error: 'Failed to recalculate top 5 patterns' }),
            { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          );
        }

        result = { success: true, top_5_patterns: top5 };
        break;
      }

      // =====================================================
      // GET ADAPTATIONS - Get teaching adaptations for patterns
      // =====================================================
      case 'get_adaptations': {
        const { pattern_names } = await req.json();
        
        if (!pattern_names || !Array.isArray(pattern_names)) {
          // Get adaptations for student's top 5
          const dna = await getStudentDNA(supabase, targetStudentId);
          if (!dna) {
            return new Response(
              JSON.stringify({ error: 'Could not fetch DNA' }),
              { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
            );
          }
          
          const top5 = dna.top_5_patterns.length > 0 
            ? dna.top_5_patterns 
            : extractTop5Patterns(dna);
          
          const { data: adaptations } = await supabase
            .from('dna_teaching_adaptations')
            .select('*')
            .in('pattern_name', top5.map(p => p.pattern_name))
            .eq('is_active', true)
            .order('priority', { ascending: false });

          result = { success: true, adaptations: adaptations || [] };
        } else {
          const { data: adaptations } = await supabase
            .from('dna_teaching_adaptations')
            .select('*')
            .in('pattern_name', pattern_names)
            .eq('is_active', true)
            .order('priority', { ascending: false });

          result = { success: true, adaptations: adaptations || [] };
        }
        break;
      }

      // =====================================================
      // GET HISTORY - Get DNA update history
      // =====================================================
      case 'get_history': {
        const { limit = 50, event_type, subject } = await req.json();
        
        let query = supabase
          .from('dna_update_events')
          .select('*')
          .eq('student_id', targetStudentId)
          .order('created_at', { ascending: false })
          .limit(limit);

        if (event_type) {
          query = query.eq('event_type', event_type);
        }
        if (subject) {
          query = query.eq('subject', subject);
        }

        const { data: history, error } = await query;

        if (error) {
          console.error('Error fetching history:', error);
          return new Response(
            JSON.stringify({ error: 'Failed to fetch history' }),
            { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          );
        }

        result = { success: true, history: history || [] };
        break;
      }

      // =====================================================
      // GET STATS - Get DNA statistics summary
      // =====================================================
      case 'get_stats': {
        const dna = await getStudentDNA(supabase, targetStudentId);
        if (!dna) {
          return new Response(
            JSON.stringify({ error: 'Could not fetch DNA' }),
            { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          );
        }

        // Count patterns above threshold in each category
        const countAboveThreshold = (patterns: Record<string, number>, threshold: number) => {
          return Object.values(patterns).filter(v => v >= threshold).length;
        };

        const stats = {
          total_interactions: dna.total_interactions,
          total_questions: dna.total_questions_answered,
          total_sessions: dna.total_sessions,
          total_study_minutes: dna.total_study_minutes,
          strong_patterns: {
            cognitive: countAboveThreshold(dna.cognitive_patterns, 0.7),
            error_mastery: countAboveThreshold(dna.error_mastery_patterns, 0.7),
            behavioral: countAboveThreshold(dna.behavioral_patterns, 0.7),
            affective: countAboveThreshold(dna.affective_patterns, 0.7),
            meta_cognitive: countAboveThreshold(dna.meta_cognitive_patterns, 0.7),
            performance: countAboveThreshold(dna.performance_patterns, 0.7)
          },
          top_5_patterns: dna.top_5_patterns,
          last_updated: dna.last_dna_update
        };

        result = { success: true, stats };
        break;
      }

      default:
        return new Response(
          JSON.stringify({ 
            error: 'Invalid action',
            valid_actions: [
              'get_dna', 'get_top_5', 'get_context', 'generate_prompt',
              'update', 'recalculate_top_5', 'get_adaptations', 'get_history', 
              'get_stats', 'log_errors'
            ]
          }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
    }

    return new Response(
      JSON.stringify(result),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('LearningDNA Engine Error:', error);
    return new Response(
      JSON.stringify({ error: (error as Error).message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});

import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.76.1";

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
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    // Get user from auth header
    const authHeader = req.headers.get('authorization')!;
    const { data: { user }, error: authError } = await supabase.auth.getUser(
      authHeader.replace('Bearer ', '')
    );

    if (authError || !user) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const { 
      question_id, 
      subject, 
      hints_used = 0, 
      time_spent_minutes = 0, 
      topic = null, 
      concepts = [],
      is_time_sync = false  // NEW: Distinguish time syncs from actual question events
    } = await req.json();

    console.log('Tracking activity:', { 
      question_id, 
      subject, 
      hints_used, 
      time_spent_minutes, 
      topic, 
      concepts,
      is_time_sync 
    });

    // Get or create today's progress record
    const today = new Date().toISOString().split('T')[0];
    
    const { data: existingProgress, error: fetchError } = await supabase
      .from('student_progress')
      .select('*')
      .eq('student_id', user.id)
      .eq('date', today)
      .maybeSingle();

    if (fetchError) {
      throw fetchError;
    }

    let updatedSubjects = existingProgress?.subjects || [];
    
    // Only increment questions on actual question events, NOT time syncs
    const questionIncrement = is_time_sync ? 0 : 1;
    
    // Update or add subject
    const subjectIndex = updatedSubjects.findIndex((s: any) => s.name === subject);
    if (subjectIndex >= 0) {
      // Only increment questions on actual question events
      if (!is_time_sync) {
        updatedSubjects[subjectIndex].questions_asked = (updatedSubjects[subjectIndex].questions_asked || 0) + 1;
      }
      // Always track time and hints
      updatedSubjects[subjectIndex].hints_used = (updatedSubjects[subjectIndex].hints_used || 0) + hints_used;
      updatedSubjects[subjectIndex].time_spent_minutes = (updatedSubjects[subjectIndex].time_spent_minutes || 0) + time_spent_minutes;
      if (topic) {
        updatedSubjects[subjectIndex].topics = Array.from(new Set([...(updatedSubjects[subjectIndex].topics || []), topic]));
      }
      if (concepts.length > 0) {
        updatedSubjects[subjectIndex].concepts = Array.from(new Set([...(updatedSubjects[subjectIndex].concepts || []), ...concepts]));
      }
    } else {
      // New subject entry - only count question if not a time sync
      updatedSubjects.push({
        name: subject,
        questions_asked: is_time_sync ? 0 : 1,
        hints_used: hints_used,
        time_spent_minutes: time_spent_minutes,
        topics: topic ? [topic] : [],
        concepts: concepts || []
      });
    }

    // Use upsert to handle race conditions (atomic operation)
    const { error: upsertError } = await supabase
      .from('student_progress')
      .upsert({
        student_id: user.id,
        date: today,
        questions_asked: (existingProgress?.questions_asked || 0) + questionIncrement,
        hints_used: (existingProgress?.hints_used || 0) + hints_used,
        time_spent_minutes: (existingProgress?.time_spent_minutes || 0) + time_spent_minutes,
        subjects: updatedSubjects
      }, {
        onConflict: 'student_id,date',
        ignoreDuplicates: false
      });

    if (upsertError) {
      throw upsertError;
    }

    return new Response(
      JSON.stringify({ 
        success: true, 
        message: 'Activity tracked successfully',
        is_time_sync,
        question_increment: questionIncrement,
        time_added: time_spent_minutes
      }),
      {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  } catch (error) {
    console.error('Error tracking activity:', error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : 'Unknown error' }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  }
});

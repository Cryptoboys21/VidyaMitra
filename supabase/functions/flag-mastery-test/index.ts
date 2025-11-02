import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    
    if (!supabaseUrl || !supabaseKey) {
      throw new Error('Missing environment variables');
    }

    const supabase = createClient(supabaseUrl, supabaseKey);

    // Authenticate user
    const authHeader = req.headers.get('authorization');
    if (!authHeader) {
      return new Response(JSON.stringify({ error: 'No authorization header' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const token = authHeader.replace('Bearer ', '');
    const { data: { user }, error: userError } = await supabase.auth.getUser(token);
    
    if (userError || !user) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const { testSessionId, reason } = await req.json();

    if (!testSessionId || !reason) {
      return new Response(JSON.stringify({ error: 'Missing required fields' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Verify test session belongs to user and get topic_mastery_id
    const { data: session, error: sessionError } = await supabase
      .from('mastery_test_sessions')
      .select('id, student_id, topic_mastery_id, subject, topic')
      .eq('id', testSessionId)
      .eq('student_id', user.id)
      .single();

    if (sessionError || !session) {
      console.error('Session fetch error:', sessionError);
      return new Response(JSON.stringify({ error: 'Test session not found' }), {
        status: 404,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Flag the test session
    const { error: flagError } = await supabase
      .from('mastery_test_sessions')
      .update({
        is_flagged: true,
        flag_reason: reason,
        flagged_at: new Date().toISOString(),
        status: 'cancelled'
      })
      .eq('id', testSessionId);

    if (flagError) {
      console.error('Flag error:', flagError);
      throw new Error('Failed to flag test session');
    }

    // Reset topic mastery status to allow regeneration
    if (session.topic_mastery_id) {
      const { error: masteryError } = await supabase
        .from('topic_mastery')
        .update({
          mastery_status: 'not_started',
          questions_answered: 0,
          questions_correct: 0,
          mastery_score: 0,
          updated_at: new Date().toISOString()
        })
        .eq('id', session.topic_mastery_id);

      if (masteryError) {
        console.error('Mastery reset error:', masteryError);
      }
    }

    console.log(`Test ${testSessionId} flagged by user ${user.id}: ${reason}`);

    return new Response(
      JSON.stringify({ 
        success: true,
        message: 'Test flagged successfully. You can now regenerate the test.'
      }), 
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );

  } catch (error) {
    console.error('Error in flag-mastery-test:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';
    return new Response(JSON.stringify({ error: errorMessage }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});

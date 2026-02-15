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

    // Decrement questions_used by 1 (floor at 0)
    const { error } = await supabase
      .from('subscriptions')
      .update({ questions_used: supabase.rpc ? undefined : 0 })
      .eq('user_id', user.id);

    // Use raw update with GREATEST to prevent going below 0
    const { error: updateError } = await supabase.rpc('rollback_question_count', {
      p_user_id: user.id
    });

    if (updateError) {
      // Fallback: direct update
      await supabase
        .from('subscriptions')
        .update({ questions_used: 0 })
        .eq('user_id', user.id)
        .gte('questions_used', 1);
      
      // Try manual decrement
      const { data: sub } = await supabase
        .from('subscriptions')
        .select('questions_used')
        .eq('user_id', user.id)
        .maybeSingle();
      
      if (sub && sub.questions_used > 0) {
        await supabase
          .from('subscriptions')
          .update({ questions_used: sub.questions_used - 1 })
          .eq('user_id', user.id);
      }
    }

    return new Response(
      JSON.stringify({ success: true }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    console.error('Error rolling back question:', error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : 'Unknown error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});

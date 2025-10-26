import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.76.1";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const PLAN_LIMITS = {
  free: 10,
  starter: 20,
  standard: 50,
  premium: 100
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

    // Get or create subscription
    let { data: subscription, error: subError } = await supabase
      .from('subscriptions')
      .select('*')
      .eq('user_id', user.id)
      .maybeSingle();

    if (subError) {
      throw subError;
    }

    // Create free subscription if none exists
    if (!subscription) {
      const { data: newSub, error: createError } = await supabase
        .from('subscriptions')
        .insert({
          user_id: user.id,
          plan_type: 'free',
          questions_limit: PLAN_LIMITS.free,
          questions_used: 0,
          status: 'active'
        })
        .select()
        .single();

      if (createError) {
        throw createError;
      }
      subscription = newSub;
    }

    // Check if reset needed (new day)
    const today = new Date().toISOString().split('T')[0];
    const resetDate = new Date(subscription.reset_date).toISOString().split('T')[0];
    
    if (today > resetDate) {
      const { data: resetSub, error: resetError } = await supabase
        .from('subscriptions')
        .update({
          questions_used: 0,
          reset_date: new Date(new Date().setDate(new Date().getDate() + 1)).toISOString().split('T')[0]
        })
        .eq('id', subscription.id)
        .select()
        .single();

      if (resetError) {
        throw resetError;
      }
      subscription = resetSub;
    }

    // Check quota
    const hasQuota = subscription.questions_used < subscription.questions_limit;
    
    if (hasQuota) {
      // Increment usage
      const { error: incrementError } = await supabase
        .from('subscriptions')
        .update({
          questions_used: subscription.questions_used + 1
        })
        .eq('id', subscription.id);

      if (incrementError) {
        throw incrementError;
      }
    }

    return new Response(
      JSON.stringify({
        allowed: hasQuota,
        subscription: {
          plan_type: subscription.plan_type,
          questions_used: hasQuota ? subscription.questions_used + 1 : subscription.questions_used,
          questions_limit: subscription.questions_limit,
          questions_remaining: hasQuota 
            ? subscription.questions_limit - subscription.questions_used - 1 
            : 0
        }
      }),
      {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  } catch (error) {
    console.error('Error checking quota:', error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : 'Unknown error' }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  }
});
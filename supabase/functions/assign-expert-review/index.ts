import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.3";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      throw new Error('No authorization header');
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    // Verify admin access
    const { data: { user }, error: userError } = await supabase.auth.getUser(authHeader.replace('Bearer ', ''));
    if (userError || !user) {
      throw new Error('Unauthorized');
    }
    const { data: isAdmin } = await supabase.rpc('has_role', {
      _user_id: user.id,
      _role: 'admin',
    });
    if (!isAdmin) {
      return new Response(JSON.stringify({ error: 'Forbidden: admin role required' }), {
        status: 403,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }


    const { review_id, expert_id } = await req.json();

    console.log('Assigning review:', { review_id, expert_id });

    // Verify expert exists and is verified
    const { data: expert, error: expertError } = await supabase
      .from('expert_profiles')
      .select('*')
      .eq('id', expert_id)
      .eq('verification_status', 'verified')
      .single();

    if (expertError || !expert) {
      throw new Error('Expert not found or not verified');
    }

    // Verify review is unassigned
    const { data: review, error: reviewError } = await supabase
      .from('ai_evaluation_review_queue')
      .select('*')
      .eq('id', review_id)
      .is('assigned_to', null)
      .single();

    if (reviewError || !review) {
      throw new Error('Review not found or already assigned');
    }

    // Check expert specialization matches review subject
    if (!expert.specialization.includes(review.subject)) {
      throw new Error('Expert specialization does not match review subject');
    }

    // Assign the review
    const { data: updated, error: updateError } = await supabase
      .from('ai_evaluation_review_queue')
      .update({
        assigned_to: expert_id,
        assigned_at: new Date().toISOString(),
        review_status: 'in_review',
      })
      .eq('id', review_id)
      .select()
      .single();

    if (updateError) {
      console.error('Error assigning review:', updateError);
      throw updateError;
    }

    return new Response(JSON.stringify({ 
      success: true,
      review: updated 
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (error) {
    console.error('Error in assign-expert-review:', error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : 'Unknown error' }),
      { 
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  }
});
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
    const supabaseKey = Deno.env.get('SUPABASE_ANON_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey, {
      global: { headers: { Authorization: authHeader } }
    });

    const { data: { user }, error: userError } = await supabase.auth.getUser();
    if (userError || !user) {
      throw new Error('Unauthorized');
    }

    const { 
      review_id,
      expert_score,
      expert_feedback,
      agrees_with_ai,
      disagreement_reason 
    } = await req.json();

    console.log('Submitting expert review:', { review_id, expert_score, agrees_with_ai });

    // Get expert profile
    const { data: expert, error: expertError } = await supabase
      .from('expert_profiles')
      .select('*')
      .eq('user_id', user.id)
      .single();

    if (expertError || !expert) {
      throw new Error('Expert profile not found');
    }

    // Update the review
    const { data: updated, error: updateError } = await supabase
      .from('ai_evaluation_review_queue')
      .update({
        expert_score,
        expert_feedback,
        agrees_with_ai,
        disagreement_reason,
        review_status: 'completed',
        reviewed_at: new Date().toISOString(),
      })
      .eq('id', review_id)
      .eq('assigned_to', expert.id)
      .select()
      .single();

    if (updateError) {
      console.error('Error updating review:', updateError);
      throw updateError;
    }

    // Update expert stats
    await supabase
      .from('expert_profiles')
      .update({
        total_reviews_completed: expert.total_reviews_completed + 1,
      })
      .eq('id', expert.id);

    // Update validation metrics
    const today = new Date();
    const periodStart = new Date(today.getFullYear(), today.getMonth(), 1).toISOString().split('T')[0];
    const periodEnd = new Date(today.getFullYear(), today.getMonth() + 1, 0).toISOString().split('T')[0];

    const { data: metrics, error: metricsError } = await supabase
      .from('answer_validation_metrics')
      .select('*')
      .eq('evaluation_type', updated.evaluation_type)
      .eq('subject', updated.subject)
      .eq('period_start', periodStart)
      .eq('period_end', periodEnd)
      .maybeSingle();

    if (metrics) {
      // Update existing metrics
      const scoreDiff = Math.abs(expert_score - (updated.ai_score || 0));
      const newReviewCount = metrics.expert_reviewed_count + 1;
      const newAgreementCount = metrics.ai_agreement_count + (agrees_with_ai ? 1 : 0);
      const newOverscoring = metrics.overscoring_count + (updated.ai_score > expert_score ? 1 : 0);
      const newUnderscoring = metrics.underscoring_count + (updated.ai_score < expert_score ? 1 : 0);
      const newAvgDiff = ((metrics.avg_score_difference * metrics.expert_reviewed_count) + scoreDiff) / newReviewCount;

      await supabase
        .from('answer_validation_metrics')
        .update({
          expert_reviewed_count: newReviewCount,
          ai_agreement_count: newAgreementCount,
          overscoring_count: newOverscoring,
          underscoring_count: newUnderscoring,
          avg_score_difference: newAvgDiff,
        })
        .eq('id', metrics.id);
    } else {
      // Create new metrics
      await supabase
        .from('answer_validation_metrics')
        .insert({
          evaluation_type: updated.evaluation_type,
          subject: updated.subject,
          topic: updated.topic,
          expert_reviewed_count: 1,
          ai_agreement_count: agrees_with_ai ? 1 : 0,
          overscoring_count: updated.ai_score > expert_score ? 1 : 0,
          underscoring_count: updated.ai_score < expert_score ? 1 : 0,
          avg_score_difference: Math.abs(expert_score - (updated.ai_score || 0)),
          period_start: periodStart,
          period_end: periodEnd,
        });
    }

    return new Response(JSON.stringify({ 
      success: true,
      review: updated 
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (error) {
    console.error('Error in submit-expert-review:', error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : 'Unknown error' }),
      { 
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  }
});
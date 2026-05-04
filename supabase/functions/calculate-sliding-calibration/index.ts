import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.39.3';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const authClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? '',
      {
        global: {
          headers: { Authorization: req.headers.get('Authorization')! },
        },
      }
    );

    const token = req.headers.get('Authorization')?.replace('Bearer ', '');
    const {
      data: { user },
      error: userError,
    } = await authClient.auth.getUser(token);

    if (userError || !user) {
      throw new Error('Unauthorized');
    }

    // Service role client for cross-student reads and writes
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    // Verify admin role
    const { data: isAdmin } = await supabaseClient.rpc('has_role', {
      _user_id: user.id,
      _role: 'admin',
    });
    if (!isAdmin) {
      return new Response(JSON.stringify({ error: 'Forbidden: admin role required' }), {
        status: 403,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }


    const { windowType = '30_days' } = await req.json().catch(() => ({}));

    console.log(`Calculating sliding window calibration: ${windowType}`);

    // Define window parameters
    const windowDays = windowType === '7_days' ? 7 : windowType === '30_days' ? 30 : 90;
    const now = new Date();
    const windowStart = new Date(now.getTime() - windowDays * 24 * 60 * 60 * 1000);

    // Fetch recent reviewed answers within window
    const { data: reviews, error: reviewError } = await supabaseClient
      .from('ai_evaluation_review_queue')
      .select('evaluation_id, expert_is_correct, reviewed_at')
      .eq('review_status', 'reviewed')
      .gte('reviewed_at', windowStart.toISOString())
      .not('expert_is_correct', 'is', null);

    if (reviewError) {
      console.error('Error fetching reviews:', reviewError);
      throw reviewError;
    }

    if (!reviews || reviews.length === 0) {
      return new Response(
        JSON.stringify({
          message: 'No reviews found in this window',
          windows: [],
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Fetch corresponding evaluations
    const evaluationIds = reviews.map(r => r.evaluation_id);
    const { data: evaluations, error: evalError } = await supabaseClient
      .from('answer_verifications')
      .select('id, confidence_score, subject, is_correct')
      .in('id', evaluationIds);

    if (evalError) {
      console.error('Error fetching evaluations:', evalError);
      throw evalError;
    }

    // Merge and group data
    const merged = evaluations.map(e => {
      const review = reviews.find(r => r.evaluation_id === e.id);
      return {
        subject: e.subject,
        confidence_score: e.confidence_score || 0,
        is_correct: review?.expert_is_correct || false,
      };
    });

    // Define confidence buckets
    const ranges: [number, number][] = [
      [0, 0.5], [0.5, 0.6], [0.6, 0.7], [0.7, 0.8], [0.8, 0.9], [0.9, 1.0]
    ];

    // Group by subject and confidence range
    const buckets: Record<string, any> = {};

    merged.forEach(item => {
      ranges.forEach(range => {
        if (item.confidence_score >= range[0] && item.confidence_score < range[1]) {
          const key = `${item.subject}_${range[0]}_${range[1]}`;
          if (!buckets[key]) {
            buckets[key] = {
              subject: item.subject,
              range,
              correct: 0,
              total: 0,
            };
          }
          buckets[key].total++;
          if (item.is_correct) {
            buckets[key].correct++;
          }
        }
      });
    });

    // Calculate and store windows
    const windowResults = [];
    for (const [key, bucket] of Object.entries(buckets)) {
      if (bucket.total >= 5) {
        const accuracy = (bucket.correct / bucket.total) * 100;
        const midpoint = (bucket.range[0] + bucket.range[1]) / 2;
        const calibrationGap = (midpoint * 100) - accuracy;

        // Upsert into calibration_windows
        const { error: upsertError } = await supabaseClient
          .from('calibration_windows')
          .insert({
            subject: bucket.subject,
            window_type: windowType,
            window_start: windowStart.toISOString(),
            window_end: now.toISOString(),
            reported_confidence_range: `[${bucket.range[0]}, ${bucket.range[1]})`,
            actual_accuracy: accuracy,
            sample_size: bucket.total,
            calibration_gap: calibrationGap,
          });

        if (upsertError) {
          console.error(`Error inserting window for ${key}:`, upsertError);
        } else {
          windowResults.push({
            subject: bucket.subject,
            window_type: windowType,
            confidence_range: bucket.range,
            actual_accuracy: accuracy,
            sample_size: bucket.total,
            calibration_gap: calibrationGap,
          });
          console.log(`Calculated ${windowType} window for ${bucket.subject} [${bucket.range[0]}-${bucket.range[1]}): ${accuracy.toFixed(1)}%`);
        }
      }
    }

    return new Response(
      JSON.stringify({
        success: true,
        window_type: windowType,
        window_start: windowStart.toISOString(),
        window_end: now.toISOString(),
        windows: windowResults,
        total_reviews: reviews.length,
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    console.error('Error in calculate-sliding-calibration:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';
    return new Response(
      JSON.stringify({ error: errorMessage }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  }
});

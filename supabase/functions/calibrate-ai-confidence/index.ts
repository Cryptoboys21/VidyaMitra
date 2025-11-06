import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.39.3';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface VerificationRecord {
  confidence_score: number;
  is_correct: boolean;
  subject: string;
}

interface CalibrationBucket {
  subject: string;
  range: [number, number];
  correct: number;
  total: number;
  accuracy: number;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? '',
      {
        global: {
          headers: { Authorization: req.headers.get('Authorization')! },
        },
      }
    );

    // Verify user authentication
    const {
      data: { user },
      error: userError,
    } = await supabaseClient.auth.getUser();

    if (userError || !user) {
      throw new Error('Unauthorized');
    }

    console.log('Starting AI confidence calibration process');

    // Fetch verified answers with human reviews from verification_review_queue
    const { data: reviewedAnswers, error: reviewError } = await supabaseClient
      .from('verification_review_queue')
      .select('original_verification_id, expert_is_correct')
      .eq('review_status', 'reviewed')
      .not('expert_is_correct', 'is', null);

    if (reviewError) {
      console.error('Error fetching reviewed answers:', reviewError);
      throw reviewError;
    }

    console.log(`Found ${reviewedAnswers?.length || 0} reviewed answers`);

    if (!reviewedAnswers || reviewedAnswers.length === 0) {
      return new Response(
        JSON.stringify({
          message: 'No reviewed answers found for calibration',
          calibrations: [],
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Fetch corresponding verification records
    const verificationIds = reviewedAnswers.map(r => r.original_verification_id);
    const { data: verifications, error: verificationError } = await supabaseClient
      .from('answer_verifications')
      .select('id, confidence_score, subject, is_correct')
      .in('id', verificationIds);

    if (verificationError) {
      console.error('Error fetching verifications:', verificationError);
      throw verificationError;
    }

    // Merge data with expert reviews
    const mergedData: VerificationRecord[] = verifications.map(v => {
      const review = reviewedAnswers.find(r => r.original_verification_id === v.id);
      return {
        confidence_score: v.confidence_score || 0,
        is_correct: review?.expert_is_correct || false,
        subject: v.subject,
      };
    });

    // Group by subject and confidence range (buckets of 10%)
    const buckets: { [key: string]: CalibrationBucket } = {};
    const ranges: [number, number][] = [
      [0, 0.5], [0.5, 0.6], [0.6, 0.7], [0.7, 0.8], [0.8, 0.9], [0.9, 1.0]
    ];

    mergedData.forEach(record => {
      ranges.forEach(range => {
        if (record.confidence_score >= range[0] && record.confidence_score < range[1]) {
          const key = `${record.subject}_${range[0]}_${range[1]}`;
          if (!buckets[key]) {
            buckets[key] = {
              subject: record.subject,
              range,
              correct: 0,
              total: 0,
              accuracy: 0,
            };
          }
          buckets[key].total++;
          if (record.is_correct) {
            buckets[key].correct++;
          }
        }
      });
    });

    // Calculate accuracy and upsert into calibration table
    const calibrationResults = [];
    for (const [key, bucket] of Object.entries(buckets)) {
      if (bucket.total >= 5) { // Minimum sample size
        bucket.accuracy = (bucket.correct / bucket.total) * 100;

        // Upsert into ai_confidence_calibration
        const { error: upsertError } = await supabaseClient
          .from('ai_confidence_calibration')
          .upsert({
            subject: bucket.subject,
            reported_confidence_range: `[${bucket.range[0]}, ${bucket.range[1]})`,
            actual_accuracy: bucket.accuracy,
            sample_size: bucket.total,
            last_updated: new Date().toISOString(),
          }, {
            onConflict: 'subject,reported_confidence_range',
          });

        if (upsertError) {
          console.error(`Error upserting calibration for ${key}:`, upsertError);
        } else {
          calibrationResults.push({
            subject: bucket.subject,
            confidence_range: bucket.range,
            reported_confidence: (bucket.range[0] + bucket.range[1]) / 2,
            actual_accuracy: bucket.accuracy,
            sample_size: bucket.total,
            calibration_gap: ((bucket.range[0] + bucket.range[1]) / 2 * 100) - bucket.accuracy,
          });
          console.log(`Calibrated ${bucket.subject} [${bucket.range[0]}-${bucket.range[1]}): ${bucket.accuracy.toFixed(2)}% (n=${bucket.total})`);
        }
      }
    }

    // Log to algorithm_metrics
    await supabaseClient.from('algorithm_metrics').insert({
      metric_type: 'ai_confidence_calibration',
      subject: 'all',
      value: calibrationResults.length,
      sample_size: mergedData.length,
      metadata: {
        calibrations: calibrationResults,
        timestamp: new Date().toISOString(),
      },
    });

    return new Response(
      JSON.stringify({
        success: true,
        message: `Calibrated ${calibrationResults.length} confidence ranges`,
        calibrations: calibrationResults,
        total_samples: mergedData.length,
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    console.error('Error in calibrate-ai-confidence:', error);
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
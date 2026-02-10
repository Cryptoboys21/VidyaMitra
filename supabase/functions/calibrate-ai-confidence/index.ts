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
    // Auth client to verify the caller is authenticated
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

    // Service role client for cross-student data access and writes
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    console.log('Starting AI confidence calibration process');

    // Fetch AI answer verifications with actual student outcomes
    // Use mastery test results and practice question performance as ground truth
    const { data: masteryResults, error: masteryError } = await supabaseClient
      .from('mastery_question_responses')
      .select('ai_feedback, is_correct, student_id, question_text, difficulty')
      .not('ai_feedback', 'is', null)
      .order('created_at', { ascending: false })
      .limit(1000);

    if (masteryError) {
      console.error('Error fetching mastery results:', masteryError);
      throw masteryError;
    }

    // Fetch practice question performance
    const { data: practiceResults, error: practiceError } = await supabaseClient
      .from('practice_questions')
      .select('is_correct, question_text, difficulty, topic')
      .not('is_correct', 'is', null)
      .order('created_at', { ascending: false })
      .limit(1000);

    if (practiceError) {
      console.error('Error fetching practice results:', practiceError);
    }

    const allResults = [...(masteryResults || []), ...(practiceResults || [])];
    console.log(`Found ${allResults.length} student performance records for AI calibration`);

    if (allResults.length === 0) {
      return new Response(
        JSON.stringify({
          message: 'No student performance data available for AI calibration',
          calibrations: [],
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Extract AI confidence from feedback text using pattern matching
    const mergedData: VerificationRecord[] = allResults
      .map(result => {
        // Extract confidence score from AI feedback if available
        let confidenceScore = 0.85; // default confidence
        if ('ai_feedback' in result && result.ai_feedback) {
          const confidenceMatch = result.ai_feedback.match(/confidence[:\s]+(\d+(?:\.\d+)?)/i);
          if (confidenceMatch) {
            confidenceScore = parseFloat(confidenceMatch[1]);
            if (confidenceScore > 1) confidenceScore = confidenceScore / 100; // normalize
          }
        }

        // Infer subject from topic or difficulty context
        let subject = 'General';
        if ('topic' in result && result.topic) {
          subject = result.topic.split('-')[0] || 'General';
        } else if ('difficulty' in result) {
          subject = result.difficulty || 'General';
        }

        return {
          confidence_score: confidenceScore,
          is_correct: result.is_correct || false,
          subject,
        };
      })
      .filter(r => r.confidence_score > 0); // Only include records with valid confidence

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
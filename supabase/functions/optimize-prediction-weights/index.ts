import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.39.3';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface PredictionDataPoint {
  student_id: string;
  subject: string;
  education_level: string;
  mastery_score: number;
  test_score: number;
  engagement_score: number;
  actual_grade: number;
}

interface OptimizationResult {
  subject: string;
  education_level: string;
  mastery_weight: number;
  test_weight: number;
  engagement_weight: number;
  mae: number;
  rmse: number;
  r_squared: number;
  sample_size: number;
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

    const { subject, education_level } = await req.json();

    console.log(`Optimizing prediction weights for ${subject || 'all subjects'}, ${education_level || 'all levels'}`);

    // Fetch prediction accuracy data with actual grades
    let query = supabaseClient
      .from('prediction_accuracy')
      .select('*')
      .not('actual_grade', 'is', null)
      .not('prediction_id', 'is', null);

    if (subject) query = query.eq('subject', subject);

    const { data: accuracyData, error: accuracyError } = await query;

    if (accuracyError) {
      console.error('Error fetching accuracy data:', accuracyError);
      throw accuracyError;
    }

    if (!accuracyData || accuracyData.length < 10) {
      return new Response(
        JSON.stringify({
          message: 'Insufficient data for optimization (minimum 10 data points required)',
          required: 10,
          available: accuracyData?.length || 0,
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 400 }
      );
    }

    // Fetch corresponding predictions to get feature values
    const predictionIds = accuracyData.map(d => d.prediction_id);
    const { data: predictions, error: predError } = await supabaseClient
      .from('grade_predictions')
      .select('id, student_id, subject, based_on_metrics')
      .in('id', predictionIds);

    if (predError) {
      console.error('Error fetching predictions:', predError);
      throw predError;
    }

    // Get student profiles for education level
    const studentIds = [...new Set(predictions.map(p => p.student_id))];
    const { data: profiles, error: profileError } = await supabaseClient
      .from('profiles')
      .select('id, education_level')
      .in('id', studentIds);

    if (profileError) {
      console.error('Error fetching profiles:', profileError);
      throw profileError;
    }

    // Merge data
    const dataPoints: PredictionDataPoint[] = accuracyData
      .map(acc => {
        const pred = predictions.find(p => p.id === acc.prediction_id);
        const profile = profiles.find(p => p.id === pred?.student_id);
        if (!pred || !pred.based_on_metrics) return null;

        const metrics = pred.based_on_metrics as any;
        return {
          student_id: pred.student_id,
          subject: pred.subject,
          education_level: profile?.education_level || 'school',
          mastery_score: metrics.mastery_average || 0,
          test_score: metrics.test_average || 0,
          engagement_score: metrics.engagement_score || 0,
          actual_grade: acc.actual_grade,
        };
      })
      .filter(d => d !== null) as PredictionDataPoint[];

    if (dataPoints.length < 10) {
      return new Response(
        JSON.stringify({
          message: 'Insufficient complete data points after merging',
          required: 10,
          available: dataPoints.length,
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 400 }
      );
    }

    // Group by subject and education level
    const groups: { [key: string]: PredictionDataPoint[] } = {};
    dataPoints.forEach(dp => {
      const key = `${dp.subject}_${dp.education_level}`;
      if (!groups[key]) groups[key] = [];
      groups[key].push(dp);
    });

    const optimizationResults: OptimizationResult[] = [];

    // Optimize weights for each group using grid search
    for (const [key, groupData] of Object.entries(groups)) {
      if (groupData.length < 10) {
        console.log(`Skipping ${key}: insufficient data (${groupData.length} < 10)`);
        continue;
      }

      const [subj, eduLevel] = key.split('_');
      console.log(`Optimizing weights for ${key} with ${groupData.length} samples`);

      let bestWeights = { mastery: 0.4, test: 0.4, engagement: 0.2 };
      let bestMAE = Infinity;

      // Grid search over weight combinations (increments of 0.1)
      for (let m = 0; m <= 10; m++) {
        for (let t = 0; t <= 10 - m; t++) {
          const e = 10 - m - t;
          const weights = {
            mastery: m / 10,
            test: t / 10,
            engagement: e / 10,
          };

          // Calculate MAE for these weights
          let totalError = 0;
          groupData.forEach(dp => {
            const predicted = 
              weights.mastery * dp.mastery_score +
              weights.test * dp.test_score +
              weights.engagement * dp.engagement_score;
            totalError += Math.abs(predicted - dp.actual_grade);
          });
          const mae = totalError / groupData.length;

          if (mae < bestMAE) {
            bestMAE = mae;
            bestWeights = weights;
          }
        }
      }

      // Calculate additional metrics with best weights
      let sumSquaredError = 0;
      let sumSquaredTotal = 0;
      const mean = groupData.reduce((sum, dp) => sum + dp.actual_grade, 0) / groupData.length;

      groupData.forEach(dp => {
        const predicted = 
          bestWeights.mastery * dp.mastery_score +
          bestWeights.test * dp.test_score +
          bestWeights.engagement * dp.engagement_score;
        sumSquaredError += Math.pow(predicted - dp.actual_grade, 2);
        sumSquaredTotal += Math.pow(dp.actual_grade - mean, 2);
      });

      const rmse = Math.sqrt(sumSquaredError / groupData.length);
      const r_squared = 1 - (sumSquaredError / sumSquaredTotal);

      const result: OptimizationResult = {
        subject: subj,
        education_level: eduLevel,
        mastery_weight: bestWeights.mastery,
        test_weight: bestWeights.test,
        engagement_weight: bestWeights.engagement,
        mae: bestMAE,
        rmse,
        r_squared,
        sample_size: groupData.length,
      };

      // Upsert into prediction_model_weights
      const { error: upsertError } = await supabaseClient
        .from('prediction_model_weights')
        .upsert({
          subject: subj,
          education_level: eduLevel,
          mastery_weight: bestWeights.mastery,
          test_weight: bestWeights.test,
          engagement_weight: bestWeights.engagement,
          mae: bestMAE,
          rmse,
          r_squared,
          sample_size: groupData.length,
          last_trained: new Date().toISOString(),
        }, {
          onConflict: 'subject,education_level',
        });

      if (upsertError) {
        console.error(`Error upserting weights for ${key}:`, upsertError);
      } else {
        optimizationResults.push(result);
        console.log(`Optimized ${key}: mastery=${bestWeights.mastery.toFixed(2)}, test=${bestWeights.test.toFixed(2)}, engagement=${bestWeights.engagement.toFixed(2)}, MAE=${bestMAE.toFixed(2)}`);
      }
    }

    // Log to algorithm_metrics
    await supabaseClient.from('algorithm_metrics').insert({
      metric_type: 'weight_optimization',
      subject: subject || 'all',
      value: optimizationResults.length,
      sample_size: dataPoints.length,
      metadata: {
        optimizations: optimizationResults,
        timestamp: new Date().toISOString(),
      },
    });

    return new Response(
      JSON.stringify({
        success: true,
        message: `Optimized weights for ${optimizationResults.length} subject/level combinations`,
        optimizations: optimizationResults,
        total_samples: dataPoints.length,
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    console.error('Error in optimize-prediction-weights:', error);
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
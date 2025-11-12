import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// Minimum data requirements for valid predictions (lowered for better initial predictions)
const MIN_TOPICS_ATTEMPTED = 2;
const MIN_TEST_SESSIONS = 1;
const MIN_DAYS_ACTIVE = 3;
const DECAY_RATE = 0.95; // Exponential decay per day for time weighting

// Calculate time-weighted average with exponential decay
function calculateTimeWeightedAverage(scores: Array<{ value: number; daysAgo: number }>): number {
  if (scores.length === 0) return 0;
  
  let weightedSum = 0;
  let totalWeight = 0;
  
  for (const { value, daysAgo } of scores) {
    const weight = Math.pow(DECAY_RATE, daysAgo);
    weightedSum += value * weight;
    totalWeight += weight;
  }
  
  return totalWeight > 0 ? weightedSum / totalWeight : 0;
}

// Calculate standard error and confidence interval
function calculateConfidenceInterval(
  values: number[],
  confidenceLevel: number = 0.95
): { mean: number; standardError: number; lower: number; upper: number } {
  if (values.length < 2) {
    return { mean: 0, standardError: 0, lower: 0, upper: 0 };
  }
  
  const n = values.length;
  const mean = values.reduce((a, b) => a + b, 0) / n;
  const variance = values.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / (n - 1);
  const standardDeviation = Math.sqrt(variance);
  const standardError = standardDeviation / Math.sqrt(n);
  
  // Z-score for 95% confidence: 1.96
  const zScore = confidenceLevel === 0.95 ? 1.96 : 2.576; // 95% or 99%
  const marginOfError = zScore * standardError;
  
  return {
    mean,
    standardError,
    lower: Math.max(0, mean - marginOfError),
    upper: Math.min(100, mean + marginOfError)
  };
}

// Calculate data quality score (0-100)
function calculateDataQualityScore(
  topicsAttempted: number,
  testSessions: number,
  daysActive: number,
  dataRecency: number // days since last activity
): number {
  const topicScore = Math.min(100, (topicsAttempted / MIN_TOPICS_ATTEMPTED) * 40);
  const testScore = Math.min(100, (testSessions / MIN_TEST_SESSIONS) * 30);
  const activityScore = Math.min(100, (daysActive / MIN_DAYS_ACTIVE) * 20);
  const recencyScore = Math.max(0, 10 * (1 - dataRecency / 30)); // Penalty for old data
  
  return topicScore + testScore + activityScore + recencyScore;
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    const authorization = req.headers.get('Authorization');
    if (!authorization) {
      throw new Error('No authorization header');
    }

    const { data: { user }, error: authError } = await supabase.auth.getUser(
      authorization.replace('Bearer ', '')
    );

    if (authError || !user) {
      throw new Error('Unauthorized');
    }

    const { studentId, subject } = await req.json();
    const userId = studentId || user.id;

    console.log('Calculating grade prediction for user:', userId, 'subject:', subject);

    // Get baseline grade (earliest/first baseline)
    const { data: baselineGrade } = await supabase
      .from('student_grades')
      .select('percentage, upload_date')
      .eq('student_id', userId)
      .eq('subject', subject)
      .eq('grade_type', 'baseline')
      .order('upload_date', { ascending: true })
      .limit(1)
      .maybeSingle();

    if (!baselineGrade) {
      return new Response(
        JSON.stringify({ 
          error: 'No baseline grade found',
          message: 'Please upload a baseline grade first to enable predictions'
        }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const now = new Date();

    // Get mastery data with timestamps
    const { data: masteryData } = await supabase
      .from('topic_mastery')
      .select('mastery_status, questions_answered, questions_correct, mastery_score, updated_at')
      .eq('student_id', userId)
      .eq('subject', subject);

    const topicsAttempted = masteryData?.length || 0;
    const topicsMastered = masteryData?.filter(t => t.mastery_status === 'mastered').length || 0;

    // Get test performance with timestamps
    const { data: testSessions } = await supabase
      .from('mastery_test_sessions')
      .select('score, status, completed_at')
      .eq('student_id', userId)
      .eq('subject', subject)
      .eq('status', 'completed')
      .order('completed_at', { ascending: false });

    const completedTests = testSessions?.length || 0;

    // Get engagement metrics with timestamps
    const { data: progressData } = await supabase
      .from('student_progress')
      .select('time_spent_minutes, questions_asked, date')
      .eq('student_id', userId)
      .gte('date', new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0])
      .order('date', { ascending: false });

    const daysActive = progressData?.length || 0;
    const daysSinceLastActivity = progressData && progressData.length > 0
      ? Math.floor((now.getTime() - new Date(progressData[0].date).getTime()) / (1000 * 60 * 60 * 24))
      : 999;

    // Calculate data quality score
    const dataQualityScore = calculateDataQualityScore(
      topicsAttempted,
      completedTests,
      daysActive,
      daysSinceLastActivity
    );

    // Check if we have sufficient data for a valid prediction
    const hasSufficientData = 
      topicsAttempted >= MIN_TOPICS_ATTEMPTED &&
      completedTests >= MIN_TEST_SESSIONS &&
      daysActive >= MIN_DAYS_ACTIVE;

    if (!hasSufficientData) {
      // Create LOW-CONFIDENCE fallback prediction for insufficient data
      const estimatedImprovement = baselineGrade.percentage < 50 ? 15 : 10;
      const estimatedGrade = Math.min(100, baselineGrade.percentage + estimatedImprovement);
      
      const { data: fallbackPrediction } = await supabase
        .from('grade_predictions')
        .insert({
          student_id: userId,
          subject,
          predicted_grade: estimatedGrade,
          confidence_score: 10,
          baseline_grade: baselineGrade.percentage,
          predicted_improvement: estimatedImprovement,
          based_on_metrics: {
            dataQualityScore: 0,
            note: 'Insufficient data - this is an initial estimate',
            requirements: {
              topicsNeeded: Math.max(0, MIN_TOPICS_ATTEMPTED - topicsAttempted),
              testsNeeded: Math.max(0, MIN_TEST_SESSIONS - completedTests),
              daysNeeded: Math.max(0, MIN_DAYS_ACTIVE - daysActive)
            }
          }
        })
        .select()
        .single();
      
      return new Response(
        JSON.stringify({
          success: true,
          prediction: fallbackPrediction,
          warning: 'This is an initial estimate. Predictions will become more accurate as you continue learning.',
          requirements: {
            current: { topicsAttempted, completedTests, daysActive },
            needed: { MIN_TOPICS_ATTEMPTED, MIN_TEST_SESSIONS, MIN_DAYS_ACTIVE }
          }
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Calculate time-weighted mastery scores
    const masteryScoresWeighted = masteryData
      ?.filter(t => t.mastery_score != null && t.updated_at)
      .map(t => ({
        value: t.mastery_score,
        daysAgo: Math.floor((now.getTime() - new Date(t.updated_at).getTime()) / (1000 * 60 * 60 * 24))
      })) || [];

    const avgMasteryScore = calculateTimeWeightedAverage(masteryScoresWeighted);

    // Calculate time-weighted test scores
    const testScoresWeighted = testSessions
      ?.filter(t => t.completed_at)
      .map(t => ({
        value: t.score,
        daysAgo: Math.floor((now.getTime() - new Date(t.completed_at).getTime()) / (1000 * 60 * 60 * 24))
      })) || [];

    const avgTestScore = calculateTimeWeightedAverage(testScoresWeighted);
    const testScores = testSessions?.map(t => t.score) || [];
    const testPassRate = testScores.length > 0
      ? (testScores.filter(s => s >= 70).length / testScores.length) * 100
      : 0;

    // Calculate confidence interval for test scores
    const testCI = calculateConfidenceInterval(testScores);

    // Calculate engagement metrics
    const totalTimeSpent = progressData?.reduce((sum, p) => sum + (p.time_spent_minutes || 0), 0) || 0;
    const totalQuestions = progressData?.reduce((sum, p) => sum + (p.questions_asked || 0), 0) || 0;

    // Get historical prediction accuracy for this subject
    const { data: historicalAccuracy } = await supabase
      .from('prediction_accuracy')
      .select('prediction_error')
      .eq('subject', subject)
      .not('prediction_error', 'is', null)
      .order('validated_at', { ascending: false })
      .limit(50);

    const avgPredictionError = historicalAccuracy && historicalAccuracy.length > 0
      ? historicalAccuracy.reduce((sum, p) => sum + Math.abs(p.prediction_error), 0) / historicalAccuracy.length
      : null;

    // Fetch student's education level for weight lookup
    const { data: studentProfile } = await supabase
      .from('profiles')
      .select('education_level')
      .eq('id', userId)
      .single();

    const educationLevel = studentProfile?.education_level || 'school';

    // Try to get optimized weights from database
    const { data: optimizedWeights } = await supabase
      .from('prediction_model_weights')
      .select('mastery_weight, test_weight, engagement_weight, mae, sample_size')
      .eq('subject', subject)
      .eq('education_level', educationLevel)
      .order('last_trained', { ascending: false })
      .limit(1);

    let testWeight, masteryWeight, engagementWeight;
    let usingOptimizedWeights = false;

    if (optimizedWeights && optimizedWeights.length > 0 && optimizedWeights[0].sample_size >= 10) {
      // Use optimized weights from regression analysis
      testWeight = optimizedWeights[0].test_weight;
      masteryWeight = optimizedWeights[0].mastery_weight;
      engagementWeight = optimizedWeights[0].engagement_weight;
      usingOptimizedWeights = true;
      console.log(`Using optimized weights for ${subject}/${educationLevel}: mastery=${masteryWeight.toFixed(2)}, test=${testWeight.toFixed(2)}, engagement=${engagementWeight.toFixed(2)}, MAE=${optimizedWeights[0].mae.toFixed(2)}`);
    } else {
      // Fall back to subject-specific default weights
      const isSTEM = ['Math', 'Physics', 'Chemistry', 'Biology', 'Computer Science'].includes(subject);
      testWeight = isSTEM ? 0.50 : 0.35;
      masteryWeight = isSTEM ? 0.35 : 0.40;
      engagementWeight = isSTEM ? 0.15 : 0.25;
      console.log(`Using default weights for ${subject} (${usingOptimizedWeights ? 'optimized not available' : 'insufficient data'})`);
    }

    // Calculate predicted improvement using weighted factors
    const masteryContribution = (avgMasteryScore / 100) * masteryWeight * 100;
    const testContribution = (avgTestScore / 100) * testWeight * 100;
    const engagementContribution = Math.min(100, (daysActive / 30) * 100) * engagementWeight;

    const predictedImprovement = masteryContribution + testContribution + engagementContribution;

    // Scale improvement based on baseline (diminishing returns near 100%)
    const scalingFactor = (100 - baselineGrade.percentage) / 100;
    const scaledImprovement = predictedImprovement * 0.20 * scalingFactor;

    const predictedGrade = Math.min(100, Math.max(0, baselineGrade.percentage + scaledImprovement));

    // Calculate real confidence interval for prediction
    const allPerformanceScores = [...testScores, ...masteryData?.map(m => m.mastery_score || 0) || []];
    const predictionCI = calculateConfidenceInterval(allPerformanceScores);

    // Adjust confidence interval based on data quality
    const ciAdjustment = dataQualityScore / 100;
    const adjustedLower = predictedGrade - ((predictedGrade - predictionCI.lower) / ciAdjustment);
    const adjustedUpper = predictedGrade + ((predictionCI.upper - predictedGrade) / ciAdjustment);

    const metrics = {
      topicsAttempted,
      topicsMastered,
      completedTests,
      avgMasteryScore: Math.round(avgMasteryScore * 100) / 100,
      avgTestScore: Math.round(avgTestScore * 100) / 100,
      testPassRate: Math.round(testPassRate * 100) / 100,
      totalTimeSpent,
      totalQuestions,
      daysActive,
      dataQualityScore: Math.round(dataQualityScore * 100) / 100,
      daysSinceLastActivity,
      weights: {
        mastery: masteryWeight,
        test: testWeight,
        engagement: engagementWeight,
        source: usingOptimizedWeights ? 'optimized_regression' : 'default_heuristic',
        mae: usingOptimizedWeights && optimizedWeights?.[0]?.mae ? Math.round(optimizedWeights[0].mae * 100) / 100 : null
      },
      contributions: {
        mastery: Math.round(masteryContribution * 100) / 100,
        test: Math.round(testContribution * 100) / 100,
        engagement: Math.round(engagementContribution * 100) / 100
      }
    };

    // Insert prediction
    const { data: predictionData, error: predictionError } = await supabase
      .from('grade_predictions')
      .insert({
        student_id: userId,
        subject,
        predicted_grade: Math.round(predictedGrade * 100) / 100,
        confidence_score: null, // Deprecated: using confidence intervals instead
        baseline_grade: baselineGrade.percentage,
        predicted_improvement: Math.round(scaledImprovement * 100) / 100,
        based_on_metrics: {
          ...metrics,
          confidenceInterval: {
            lower: Math.round(adjustedLower * 100) / 100,
            upper: Math.round(adjustedUpper * 100) / 100,
            standardError: Math.round(predictionCI.standardError * 100) / 100
          },
          historicalAccuracy: avgPredictionError && historicalAccuracy ? {
            avgError: Math.round(avgPredictionError * 100) / 100,
            sampleSize: historicalAccuracy.length
          } : null
        }
      })
      .select()
      .single();

    if (predictionError) {
      console.error('Error inserting prediction:', predictionError);
      throw predictionError;
    }

    // Create prediction accuracy tracking record (to be validated later)
    await supabase
      .from('prediction_accuracy')
      .insert({
        prediction_id: predictionData.id,
        student_id: userId,
        subject,
        predicted_grade: predictedGrade,
        data_quality_score: dataQualityScore,
        data_points_count: allPerformanceScores.length,
        days_of_data: daysActive
      });

    // Update impact analytics
    await supabase
      .from('impact_analytics')
      .upsert({
        student_id: userId,
        subject,
        current_predicted_grade: predictedGrade,
        platform_hours: totalTimeSpent / 60,
        topics_mastered: topicsMastered,
        test_pass_rate: testPassRate,
        engagement_consistency: Math.round((daysActive / 30) * 100),
        last_updated: new Date().toISOString()
      }, {
        onConflict: 'student_id,subject'
      });

    // Update algorithm metrics (for monitoring)
    if (historicalAccuracy && historicalAccuracy.length >= 10) {
      await supabase
        .from('algorithm_metrics')
        .insert({
          metric_type: 'prediction_mae',
          subject,
          value: avgPredictionError,
          sample_size: historicalAccuracy.length,
          confidence_level: 0.95,
          metadata: {
            avgDataQuality: dataQualityScore,
            model_version: '2.0_time_weighted'
          }
        });
    }

    return new Response(
      JSON.stringify({ 
        success: true, 
        prediction: {
          ...predictionData,
          confidenceInterval: {
            lower: Math.round(adjustedLower * 100) / 100,
            upper: Math.round(adjustedUpper * 100) / 100
          }
        },
        metrics,
        dataQuality: {
          score: dataQualityScore,
          hasSufficientData: true,
          requirements: {
            topics: `${topicsAttempted}/${MIN_TOPICS_ATTEMPTED}`,
            tests: `${completedTests}/${MIN_TEST_SESSIONS}`,
            days: `${daysActive}/${MIN_DAYS_ACTIVE}`
          }
        },
        transparency: avgPredictionError && historicalAccuracy ? {
          message: `Based on ${allPerformanceScores.length} data points over ${daysActive} days`,
          historicalAccuracy: `Our predictions are typically ±${Math.round(avgPredictionError)}% accurate`,
          sampleSize: historicalAccuracy.length,
          lastActivity: `${daysSinceLastActivity} days ago`
        } : {
          message: `Based on ${allPerformanceScores.length} data points over ${daysActive} days`,
          note: 'Building prediction accuracy baseline - validate with actual grades',
          lastActivity: `${daysSinceLastActivity} days ago`
        }
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Error in calculate-grade-prediction:', error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : 'Unknown error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});

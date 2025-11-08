import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// Calculate z-score for a value in a dataset
function calculateZScore(value: number, mean: number, stdDev: number): number {
  if (stdDev === 0) return 0;
  return (value - mean) / stdDev;
}

// Calculate mean
function calculateMean(values: number[]): number {
  if (values.length === 0) return 0;
  return values.reduce((sum, val) => sum + val, 0) / values.length;
}

// Calculate standard deviation
function calculateStdDev(values: number[], mean: number): number {
  if (values.length < 2) return 0;
  const variance = values.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / (values.length - 1);
  return Math.sqrt(variance);
}

// Exponential smoothing forecast
function exponentialSmoothing(values: number[], alpha: number = 0.3): number {
  if (values.length === 0) return 0;
  let smoothed = values[0];
  for (let i = 1; i < values.length; i++) {
    smoothed = alpha * values[i] + (1 - alpha) * smoothed;
  }
  return smoothed;
}

// Double exponential smoothing for trend
function doubleExponentialSmoothing(values: number[], alpha: number = 0.3, beta: number = 0.3): number {
  if (values.length < 2) return values[0] || 0;
  
  let level = values[0];
  let trend = values[1] - values[0];
  
  for (let i = 1; i < values.length; i++) {
    const prevLevel = level;
    level = alpha * values[i] + (1 - alpha) * (level + trend);
    trend = beta * (level - prevLevel) + (1 - beta) * trend;
  }
  
  return level + trend;
}

// Calculate linear trend (growth trajectory)
function calculateTrend(values: number[]): { slope: number; predictedNext: number } {
  if (values.length < 2) return { slope: 0, predictedNext: values[0] || 0 };
  
  const n = values.length;
  const indices = Array.from({ length: n }, (_, i) => i);
  
  const sumX = indices.reduce((sum, x) => sum + x, 0);
  const sumY = values.reduce((sum, y) => sum + y, 0);
  const sumXY = indices.reduce((sum, x, i) => sum + x * values[i], 0);
  const sumX2 = indices.reduce((sum, x) => sum + x * x, 0);
  
  const slope = (n * sumXY - sumX * sumY) / (n * sumX2 - sumX * sumX);
  const intercept = (sumY - slope * sumX) / n;
  
  const predictedNext = slope * n + intercept;
  
  return { slope, predictedNext };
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

    const { gradeId, studentId, subject } = await req.json();

    console.log('Detecting anomalies for grade:', gradeId, 'student:', studentId, 'subject:', subject);

    // Get the new grade
    const { data: newGrade } = await supabase
      .from('student_grades')
      .select('*')
      .eq('id', gradeId)
      .single();

    if (!newGrade) {
      throw new Error('Grade not found');
    }

    // Get student profile for curriculum context
    const { data: profile } = await supabase
      .from('profiles')
      .select('grade, education_level, curriculum_type')
      .eq('id', studentId)
      .single();

    // Get topic difficulty from curriculum if available
    let topicDifficulty: string | null = null;
    if (profile && newGrade.topic) {
      const { data: curriculumData } = await supabase
        .from('curriculum')
        .select('difficulty')
        .eq('subject', subject)
        .eq('topic', newGrade.topic)
        .eq('grade', profile.grade)
        .single();
      
      topicDifficulty = curriculumData?.difficulty || null;
    }

    // Get historical grades for this student and subject (last 12 months)
    const { data: historicalGrades } = await supabase
      .from('student_grades')
      .select('percentage, exam_date, topic')
      .eq('student_id', studentId)
      .eq('subject', subject)
      .neq('id', gradeId)
      .gte('exam_date', new Date(Date.now() - 365 * 24 * 60 * 60 * 1000).toISOString())
      .order('exam_date', { ascending: true });

    // Need at least 3 historical grades to detect anomalies
    if (!historicalGrades || historicalGrades.length < 3) {
      console.log('Insufficient historical data for anomaly detection');
      return new Response(
        JSON.stringify({ 
          success: true, 
          message: 'Insufficient data for anomaly detection',
          anomaly_detected: false
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const grades = historicalGrades.map(g => g.percentage);
    const mean = calculateMean(grades);
    const stdDev = calculateStdDev(grades, mean);

    // Calculate growth trajectory
    const { slope: trendSlope, predictedNext } = calculateTrend(grades);
    
    // Calculate exponential smoothing predictions
    const simpleSmoothed = exponentialSmoothing(grades);
    const trendSmoothed = doubleExponentialSmoothing(grades);
    
    // Use trend-adjusted prediction as expected value
    const expectedGrade = trendSmoothed;
    const predictionError = newGrade.percentage - expectedGrade;

    console.log('Historical stats - Mean:', mean, 'StdDev:', stdDev);
    console.log('Growth trajectory - Slope:', trendSlope, 'Expected:', expectedGrade);
    console.log('Topic difficulty:', topicDifficulty);

    // Calculate z-score for new grade (using expected value instead of mean)
    const zScore = calculateZScore(newGrade.percentage, expectedGrade, Math.max(stdDev, 5));
    const gradeChange = newGrade.percentage - grades[grades.length - 1];

    console.log('Z-score:', zScore, 'Grade change:', gradeChange, 'Prediction error:', predictionError);

    // Adjust anomaly threshold based on context
    let anomalyThreshold = 2.0;
    
    // If topic is harder, allow for more variance
    if (topicDifficulty === 'hard') {
      anomalyThreshold = 2.5;
    } else if (topicDifficulty === 'easy') {
      anomalyThreshold = 1.8;
    }
    
    // If consistent growth trajectory, increase threshold slightly
    if (trendSlope > 0 && Math.abs(trendSlope) > 1) {
      anomalyThreshold += 0.3;
    }
    
    // Determine if this is an anomaly
    const isAnomaly = Math.abs(zScore) > anomalyThreshold;
    
    if (!isAnomaly) {
      console.log('No anomaly detected (within expected range)');
      return new Response(
        JSON.stringify({ 
          success: true, 
          anomaly_detected: false,
          z_score: zScore,
          grade_change: gradeChange,
          expected_grade: Math.round(expectedGrade * 10) / 10,
          growth_trend: trendSlope > 0.5 ? 'improving' : trendSlope < -0.5 ? 'declining' : 'stable'
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Classify anomaly type and severity with contextual adjustments
    let anomalyType: string;
    let severity: string;
    
    // Consider if this aligns with growth trajectory
    const alignsWithTrend = (trendSlope > 0 && zScore > 0) || (trendSlope < 0 && zScore < 0);

    if (zScore > anomalyThreshold) {
      anomalyType = 'suspicious_increase';
      
      // Adjust severity based on context
      if (zScore > 3.5) {
        severity = 'critical';
      } else if (zScore > 3 || (zScore > 2.5 && !alignsWithTrend)) {
        severity = 'high';
      } else if (zScore > 2.5 || (topicDifficulty === 'easy' && zScore > 2)) {
        severity = 'medium';
      } else {
        severity = 'low';
      }
      
      // Reduce severity if aligns with positive trend and reasonable difficulty
      if (alignsWithTrend && trendSlope > 1 && topicDifficulty !== 'easy' && severity === 'high') {
        severity = 'medium';
      }
    } else {
      anomalyType = 'suspicious_decrease';
      if (zScore < -3.5) {
        severity = 'critical';
      } else if (zScore < -3 || (zScore < -2.5 && !alignsWithTrend)) {
        severity = 'high';
      } else if (zScore < -2.5 || (topicDifficulty === 'hard' && zScore < -2)) {
        severity = 'medium';
      } else {
        severity = 'low';
      }
    }

    // If it's a huge jump (>35% improvement) against trend, always flag as critical
    if (gradeChange > 35 && !alignsWithTrend) {
      severity = 'critical';
    }

    console.log('Anomaly detected:', anomalyType, 'Severity:', severity);

    // Insert anomaly record with enhanced context
    const { data: anomalyRecord, error: anomalyError } = await supabase
      .from('grade_anomalies')
      .insert({
        student_id: studentId,
        subject: subject,
        grade_id: gradeId,
        previous_grade: grades[grades.length - 1],
        new_grade: newGrade.percentage,
        grade_change: gradeChange,
        z_score: zScore,
        anomaly_type: anomalyType,
        severity: severity,
        status: 'pending',
        requires_verification: severity === 'critical' || severity === 'high',
        verification_notes: JSON.stringify({
          topic_difficulty: topicDifficulty,
          expected_grade: Math.round(expectedGrade * 10) / 10,
          prediction_error: Math.round(predictionError * 10) / 10,
          growth_trend: trendSlope,
          aligns_with_trend: alignsWithTrend,
          historical_samples: grades.length
        })
      })
      .select()
      .single();

    if (anomalyError) {
      console.error('Error creating anomaly record:', anomalyError);
      throw anomalyError;
    }

    // Update algorithm metrics with enhanced data
    await supabase
      .from('algorithm_metrics')
      .insert({
        metric_type: 'anomaly_detected',
        subject: subject,
        value: Math.abs(zScore),
        sample_size: grades.length,
        metadata: {
          anomaly_type: anomalyType,
          severity: severity,
          grade_change: gradeChange,
          topic_difficulty: topicDifficulty,
          growth_trajectory: trendSlope,
          expected_grade: expectedGrade,
          prediction_method: 'double_exponential_smoothing'
        }
      });

    return new Response(
      JSON.stringify({ 
        success: true,
        anomaly_detected: true,
        anomaly: anomalyRecord,
        requires_verification: anomalyRecord.requires_verification,
        message: severity === 'critical' 
          ? 'Grade change flagged for verification. This will be reviewed before being confirmed.'
          : 'Unusual grade change detected. Please confirm this grade is accurate.',
        statistics: {
          z_score: Math.round(zScore * 100) / 100,
          grade_change: Math.round(gradeChange * 10) / 10,
          historical_mean: Math.round(mean * 10) / 10,
          historical_std_dev: Math.round(stdDev * 10) / 10,
          expected_grade: Math.round(expectedGrade * 10) / 10,
          prediction_error: Math.round(predictionError * 10) / 10,
          growth_trend: Math.round(trendSlope * 100) / 100,
          topic_difficulty: topicDifficulty,
          aligns_with_trend: alignsWithTrend,
          sample_size: grades.length
        }
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Error in detect-grade-anomaly:', error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : 'Unknown error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
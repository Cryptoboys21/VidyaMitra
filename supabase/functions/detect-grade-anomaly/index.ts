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

    // Get historical grades for this student and subject (last 12 months)
    const { data: historicalGrades } = await supabase
      .from('student_grades')
      .select('percentage, exam_date')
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

    console.log('Historical stats - Mean:', mean, 'StdDev:', stdDev);

    // Calculate z-score for new grade
    const zScore = calculateZScore(newGrade.percentage, mean, stdDev);
    const gradeChange = newGrade.percentage - grades[grades.length - 1];

    console.log('Z-score:', zScore, 'Grade change:', gradeChange);

    // Determine if this is an anomaly (|z-score| > 2 is significant)
    const isAnomaly = Math.abs(zScore) > 2;
    
    if (!isAnomaly) {
      console.log('No anomaly detected');
      return new Response(
        JSON.stringify({ 
          success: true, 
          anomaly_detected: false,
          z_score: zScore,
          grade_change: gradeChange
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Classify anomaly type and severity
    let anomalyType: string;
    let severity: string;

    if (zScore > 2) {
      anomalyType = 'suspicious_increase';
      if (zScore > 3) {
        severity = 'critical'; // >3 standard deviations
      } else if (zScore > 2.5) {
        severity = 'high';
      } else {
        severity = 'medium';
      }
    } else {
      anomalyType = 'suspicious_decrease';
      if (zScore < -3) {
        severity = 'critical';
      } else if (zScore < -2.5) {
        severity = 'high';
      } else {
        severity = 'medium';
      }
    }

    // If it's a huge jump (>30% improvement), always flag as critical
    if (gradeChange > 30) {
      severity = 'critical';
    }

    console.log('Anomaly detected:', anomalyType, 'Severity:', severity);

    // Insert anomaly record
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
        requires_verification: severity === 'critical' || severity === 'high'
      })
      .select()
      .single();

    if (anomalyError) {
      console.error('Error creating anomaly record:', anomalyError);
      throw anomalyError;
    }

    // Update algorithm metrics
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
          grade_change: gradeChange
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
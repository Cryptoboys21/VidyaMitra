import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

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

    // Store the authorization header for passing to internal function calls
    const authHeader = authorization;

    const { data: { user }, error: authError } = await supabase.auth.getUser(
      authorization.replace('Bearer ', '')
    );

    if (authError || !user) {
      throw new Error('Unauthorized');
    }

    const { subject, gradeType, marksObtained, maxMarks, examDate, documentUrl, notes, manualEntry } = await req.json();

    console.log('Uploading grade document for user:', user.id);

    // Check for existing baseline before inserting
    if (gradeType === 'baseline') {
      const { data: existingBaseline } = await supabase
        .from('student_grades')
        .select('id, percentage, upload_date')
        .eq('student_id', user.id)
        .eq('subject', subject)
        .eq('grade_type', 'baseline')
        .maybeSingle();
      
      if (existingBaseline) {
        return new Response(
          JSON.stringify({ 
            error: 'Baseline already exists',
            message: `You already have a baseline grade of ${existingBaseline.percentage}% for ${subject} (uploaded ${new Date(existingBaseline.upload_date).toLocaleDateString()}). To update your progress, please upload a progress grade (quarterly, midterm, etc.) instead.`,
            existingBaseline
          }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
    }

    // Insert grade record
    const { data: gradeData, error: gradeError } = await supabase
      .from('student_grades')
      .insert({
        student_id: user.id,
        subject,
        grade_type: gradeType,
        marks_obtained: parseFloat(marksObtained),
        max_marks: parseFloat(maxMarks),
        exam_date: examDate,
        document_url: documentUrl,
        notes,
        verified_status: manualEntry ? 'pending' : 'verified'
      })
      .select()
      .single();

    if (gradeError) {
      console.error('Error inserting grade:', gradeError);
      throw gradeError;
    }

    // Update or create impact analytics
    const percentage = (parseFloat(marksObtained) / parseFloat(maxMarks)) * 100;
    
    if (gradeType === 'baseline') {
      // Create or update baseline in impact_analytics
      await supabase
        .from('impact_analytics')
        .upsert({
          student_id: user.id,
          subject,
          baseline_grade: percentage,
          last_updated: new Date().toISOString()
        }, {
          onConflict: 'student_id,subject'
        });
    } else {
      // Calculate improvement from ORIGINAL baseline (earliest, not latest)
      const { data: baseline } = await supabase
        .from('student_grades')
        .select('percentage')
        .eq('student_id', user.id)
        .eq('subject', subject)
        .eq('grade_type', 'baseline')
        .order('upload_date', { ascending: true })
        .limit(1)
        .maybeSingle();

      if (baseline) {
        const improvement = percentage - baseline.percentage;
        await supabase
          .from('impact_analytics')
          .upsert({
            student_id: user.id,
            subject,
            actual_grade_improvement: improvement,
            last_updated: new Date().toISOString()
          }, {
            onConflict: 'student_id,subject'
          });
      }
    }

    // Trigger prediction calculation with better error handling
    try {
      const { data: predictionResult, error: predictionError } = await supabase.functions.invoke(
        'calculate-grade-prediction', 
        { 
          body: { studentId: user.id, subject },
          headers: { Authorization: authHeader }
        }
      );

      if (predictionError) {
        console.warn('Prediction calculation failed (may be due to insufficient data):', predictionError);
      } else {
        console.log('Prediction result:', predictionResult);
      }
    } catch (predictionException) {
      // Catch any unexpected errors during prediction to ensure grade upload succeeds
      console.error('Unexpected error during prediction calculation:', predictionException);
    }

    return new Response(
      JSON.stringify({ 
        success: true, 
        grade: gradeData,
        message: 'Grade uploaded successfully' 
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Error in upload-grade-document:', error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : 'Unknown error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});

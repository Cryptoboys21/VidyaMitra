import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// Get Monday of the week for a date
function getWeekStart(date: Date): string {
  const d = new Date(date);
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1); // Adjust to Monday
  d.setDate(diff);
  d.setHours(0, 0, 0, 0);
  return d.toISOString().split('T')[0];
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    console.log('Starting weekly learning velocity calculation for all students');

    const targetWeek = getWeekStart(new Date());

    // Get all active students who have progress data
    const { data: activeStudents } = await supabase
      .from('profiles')
      .select('id, email')
      .eq('role', 'student');

    if (!activeStudents || activeStudents.length === 0) {
      console.log('No students found');
      return new Response(
        JSON.stringify({ success: true, message: 'No students to process' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log(`Processing ${activeStudents.length} students`);

    let processed = 0;
    let failed = 0;

    // Get all unique subjects from topic_mastery
    const { data: subjects } = await supabase
      .from('topic_mastery')
      .select('subject')
      .not('subject', 'is', null);

    const uniqueSubjects = [...new Set(subjects?.map(s => s.subject) || [])];

    // Process each student for each subject they're studying
    for (const student of activeStudents) {
      // Get subjects this student is actively studying
      const { data: studentSubjects } = await supabase
        .from('topic_mastery')
        .select('subject')
        .eq('student_id', student.id)
        .not('subject', 'is', null);

      const studentUniqueSubjects = [...new Set(studentSubjects?.map(s => s.subject) || [])];

      for (const subject of studentUniqueSubjects) {
        try {
          // Call the main calculate-learning-velocity function
          const response = await fetch(
            `${supabaseUrl}/functions/v1/calculate-learning-velocity`,
            {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${supabaseServiceKey}`,
              },
              body: JSON.stringify({
                studentId: student.id,
                subject: subject,
                weekStart: targetWeek,
              }),
            }
          );

          if (response.ok) {
            processed++;
          } else {
            console.error(`Failed to calculate velocity for ${student.email} - ${subject}`);
            failed++;
          }
        } catch (error) {
          console.error(`Error processing ${student.email} - ${subject}:`, error);
          failed++;
        }
      }
    }

    console.log(`Velocity calculation complete. Processed: ${processed}, Failed: ${failed}`);

    return new Response(
      JSON.stringify({ 
        success: true,
        processed,
        failed,
        totalStudents: activeStudents.length,
        week: targetWeek
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Error in weekly velocity calculation:', error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : 'Unknown error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
import "https://deno.land/x/xhr@0.1.0/mod.ts";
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
    if (!authHeader) throw new Error('No authorization header');

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_ANON_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey, {
      global: { headers: { Authorization: authHeader } }
    });

    const { data: { user }, error: userError } = await supabase.auth.getUser();
    if (userError || !user) throw new Error('Unauthorized');

    const { exam_date, exam_type, subjects, current_knowledge_level } = await req.json();

    console.log('Generating study roadmap:', { exam_date, exam_type, subjects });

    const LOVABLE_API_KEY = Deno.env.get('LOVABLE_API_KEY');
    if (!LOVABLE_API_KEY) throw new Error('LOVABLE_API_KEY not configured');

    // Calculate target year from exam date
    const examDate = new Date(exam_date);
    const targetYear = examDate.getFullYear();
    const today = new Date();
    const daysUntilExam = Math.ceil((examDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));

    const systemPrompt = `You are an expert UPSC/MPSC study planner. Create a detailed, personalized study roadmap.

Guidelines:
- Exam date is ${exam_date} (${daysUntilExam} days from now)
- Exam type: ${exam_type}
- Subjects: ${subjects.join(', ')}
- Current knowledge level: ${current_knowledge_level}

Create a roadmap with:
1. Phase-wise breakdown (Foundation/Intermediate/Advanced/Revision)
2. Daily study hours and timetable
3. Revision cycles (3 minimum)
4. Mock test schedule (monthly)
5. Current affairs integration
6. Answer writing practice schedule

Return JSON format:
{
  "daily_study_hours": number (6-8),
  "phases": [
    {
      "phase_name": "Foundation/Intermediate/Advanced/Revision",
      "duration": number (in weeks),
      "focus": "description",
      "subjects_covered": ["subject1", "subject2"]
    }
  ],
  "daily_timetable": {
    "Morning (6-8 AM)": "activity",
    "9-12 PM": "activity",
    "2-5 PM": "activity",
    "6-8 PM": "activity"
  },
  "revision_cycles": {
    "first_revision": "After completing each phase",
    "second_revision": "2 months before exam",
    "final_revision": "Last month"
  },
  "mock_test_schedule": {
    "Month 1": ["Prelims Test 1"],
    "Month 2": ["Prelims Test 2", "Mains Test 1"]
  }
}`;

    const aiResponse = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${LOVABLE_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'google/gemini-2.5-flash',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: `Generate a comprehensive study roadmap for ${exam_type} exam with ${daysUntilExam} days of preparation.` }
        ],
        response_format: { type: 'json_object' }
      }),
    });

    if (!aiResponse.ok) {
      const errorText = await aiResponse.text();
      console.error('AI API error:', aiResponse.status, errorText);
      throw new Error(`AI API error: ${aiResponse.status}`);
    }

    const aiData = await aiResponse.json();
    const roadmapData = JSON.parse(aiData.choices[0].message.content);

    // Store roadmap in database with correct schema
    const { data: roadmap, error: insertError } = await supabase
      .from('upsc_study_roadmap')
      .insert({
        student_id: user.id,
        target_exam_year: targetYear,
        preparation_start_date: today.toISOString().split('T')[0],
        daily_study_hours: roadmapData.daily_study_hours || 7,
        current_phase: 'Foundation',
        phase_wise_plan: { phases: roadmapData.phases },
        roadmap_data: { exam_type, subjects },
        daily_timetable: roadmapData.daily_timetable,
        revision_cycles: roadmapData.revision_cycles,
        mock_test_schedule: roadmapData.mock_test_schedule,
        current_knowledge_level,
        syllabus_completion_percentage: { overall: 0 },
      })
      .select()
      .single();

    if (insertError) {
      console.error('Error saving roadmap:', insertError);
      throw insertError;
    }

    return new Response(JSON.stringify({ roadmap }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (error) {
    console.error('Error in generate-study-roadmap:', error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : 'Unknown error' }),
      { 
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  }
});
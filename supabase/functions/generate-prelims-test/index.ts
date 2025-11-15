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

    const { exam_type, subjects, num_questions = 100, difficulty = 'mixed', test_type = 'full' } = await req.json();

    console.log('Generating prelims test:', { exam_type, subjects, num_questions, difficulty, test_type });

    const LOVABLE_API_KEY = Deno.env.get('LOVABLE_API_KEY');
    if (!LOVABLE_API_KEY) throw new Error('LOVABLE_API_KEY not configured');

    const systemPrompt = `You are an expert UPSC/MPSC Prelims question paper generator. Generate high-quality MCQ questions.

Requirements:
- Exam type: ${exam_type}
- Subjects: ${subjects.join(', ')}
- Number of questions: ${num_questions}
- Difficulty: ${difficulty}
- Test type: ${test_type} (full/subject-wise/topic-wise)

Question Format:
1. Clear, unambiguous questions
2. 4 options (A, B, C, D)
3. Only ONE correct answer
4. Mix of fact-based, analytical, and current affairs questions
5. Follow official exam pattern and difficulty
6. Include recent PYQs pattern

Return JSON format:
{
  "test_metadata": {
    "total_questions": ${num_questions},
    "duration_minutes": ${test_type === 'full' ? 120 : 60},
    "total_marks": ${num_questions * 2},
    "negative_marking": 0.66,
    "sections": ["Subject1", "Subject2"]
  },
  "questions": [
    {
      "question_id": "unique_id",
      "question_number": 1,
      "subject": "subject_name",
      "topic": "topic_name",
      "question_text": "Question text here",
      "options": {
        "A": "Option A text",
        "B": "Option B text",
        "C": "Option C text",
        "D": "Option D text"
      },
      "correct_answer": "A",
      "explanation": "Detailed explanation",
      "difficulty": "easy/medium/hard",
      "marks": 2,
      "year_appeared": "2023" (if PYQ),
      "tags": ["tag1", "tag2"]
    }
  ]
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
          { 
            role: 'user', 
            content: `Generate a comprehensive ${exam_type} Prelims test with ${num_questions} questions covering ${subjects.join(', ')}. Follow official exam pattern.` 
          }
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
    const testData = JSON.parse(aiData.choices[0].message.content);

    // Store test in database
    const { data: test, error: insertError } = await supabase
      .from('upsc_prelims_tests')
      .insert({
        student_id: user.id,
        exam_type,
        test_type,
        subjects,
        total_questions: num_questions,
        duration_minutes: testData.test_metadata.duration_minutes,
        questions_data: testData.questions,
        test_metadata: testData.test_metadata,
      })
      .select()
      .single();

    if (insertError) {
      console.error('Error saving test:', insertError);
      throw insertError;
    }

    return new Response(JSON.stringify({ test }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (error) {
    console.error('Error in generate-prelims-test:', error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : 'Unknown error' }),
      { 
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  }
});
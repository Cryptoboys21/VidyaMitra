import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { checkRateLimit, handleLovableAIErrors } from '../_shared/rateLimiting.ts';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { subject, topic, difficulty, count, questionType, language, studentGrade } = await req.json();

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const lovableApiKey = Deno.env.get('LOVABLE_API_KEY')!;

    const supabase = createClient(supabaseUrl, supabaseKey);

    const authHeader = req.headers.get('Authorization')!;
    const token = authHeader.replace('Bearer ', '');
    const { data: { user }, error: authError } = await supabase.auth.getUser(token);

    if (authError || !user) {
      throw new Error('Unauthorized');
    }

    // Check rate limit
    const rateLimitResult = await checkRateLimit(supabase, user.id, 'generate-practice-questions-v2');
    if (!rateLimitResult.allowed) {
      return new Response(
        JSON.stringify({ 
          error: 'Rate limit exceeded. Please try again later.',
          planType: rateLimitResult.planType,
          resetAt: rateLimitResult.resetAt
        }),
        { status: 429, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log('Generating practice questions:', { subject, topic, difficulty, count, language });

    const systemPrompt = `You are an expert ${subject} educator creating high-quality practice questions.

CRITICAL RULES:
1. SUBJECT RESTRICTION: Generate questions ONLY for ${subject}. DO NOT include questions from other subjects.
2. LANGUAGE: Generate ALL questions in ${language || 'English'} language
3. Every word, instruction, and explanation must be in ${language || 'English'}

Create ${count || 5} ${difficulty || 'medium'} difficulty questions on "${topic}" for ${subject} ONLY.
Grade Level: ${studentGrade || '10'}

Question Types:
- MCQ: Multiple choice with 4 options
- Short Answer: Requires brief explanation
- Problem Solving: Step-by-step calculation/analysis
- Conceptual: Understanding-based questions

QUALITY CRITERIA:
✅ Clear, unambiguous wording
✅ Covers different sub-concepts within the topic
✅ Progressively challenging (easy → medium → hard)
✅ Real-world context when possible
✅ Accurate, verified answers
✅ Detailed explanations for learning

Return JSON:
{
  "questions": [
    {
      "questionNumber": 1,
      "type": "MCQ|ShortAnswer|ProblemSolving|Conceptual",
      "text": "question text in ${language || 'English'}",
      "options": ["A", "B", "C", "D"] (only for MCQ),
      "correctAnswer": "answer",
      "explanation": "why this is correct in ${language || 'English'}",
      "difficulty": "easy|medium|hard",
      "marks": 1-5,
      "conceptTested": "specific concept"
    }
  ],
  "metadata": {
    "totalQuestions": ${count || 5},
    "estimatedTime": "X minutes",
    "topicsCovered": ["sub-topic1", "sub-topic2"]
  }
}`;

    const response = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${lovableApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'google/gemini-2.5-flash',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: `Generate ${count || 5} practice questions on "${topic}" for ${subject} at ${difficulty || 'medium'} difficulty.` }
        ],
        temperature: 0.8,
        max_tokens: 2000,
        response_format: { type: 'json_object' }
      }),
    });

    if (!response.ok) {
      const aiError = handleLovableAIErrors(response);
      if (aiError) {
        return new Response(
          JSON.stringify({ error: aiError.error }),
          { status: aiError.status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
      const errorText = await response.text();
      console.error('AI API error:', response.status, errorText);
      throw new Error(`AI service error: ${response.status}`);
    }

    const data = await response.json();
    const questionsData = JSON.parse(data.choices[0].message.content);

    // Save generated questions
    await supabase
      .from('practice_question_sets')
      .insert({
        student_id: user.id,
        subject,
        topic,
        difficulty: difficulty || 'medium',
        questions: questionsData.questions,
        metadata: questionsData.metadata,
        language: language || 'English'
      });

    return new Response(
      JSON.stringify(questionsData),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error: any) {
    console.error('Error generating practice questions:', error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});

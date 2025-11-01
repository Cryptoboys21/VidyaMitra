import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.76.1";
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
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const lovableApiKey = Deno.env.get('LOVABLE_API_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    // Authenticate user
    const authHeader = req.headers.get('Authorization')!;
    const token = authHeader.replace('Bearer ', '');
    const { data: { user }, error: authError } = await supabase.auth.getUser(token);
    
    if (authError || !user) {
      throw new Error('Unauthorized');
    }

    // Check rate limit
    const rateLimitResult = await checkRateLimit(supabase, user.id, 'generate-practice-questions');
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

    const { sessionId, grade, subjects, questionsCount, difficulty } = await req.json();

    console.log(`Generating ${questionsCount} practice questions for grade ${grade}, subjects: ${subjects.join(", ")}`);

    // Validate subjects
    if (!subjects || !Array.isArray(subjects) || subjects.length === 0) {
      return new Response(
        JSON.stringify({ error: "Invalid subjects array" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const subjectList = subjects.join(", ");
    
    // Generate questions using Lovable AI
    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${lovableApiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: [
          {
            role: "system",
            content: `You are an expert educator creating practice questions for Grade ${grade} students.

CRITICAL SUBJECT RULE:
- Generate questions ONLY for: ${subjectList}
- DO NOT include questions from any other subjects
- If multiple subjects are requested, ensure questions are evenly distributed

Each question must have 4 options with exactly one correct answer.`
          },
          {
            role: "user",
            content: `Generate ${questionsCount} multiple-choice questions STRICTLY for ${subjectList} ONLY with difficulty level: ${difficulty}.
            
Format each question as JSON:
{
  "question_text": "The question",
  "options": ["Option A", "Option B", "Option C", "Option D"],
  "correct_answer": "The exact correct option text",
  "difficulty": "easy|medium|hard",
  "topic": "Specific topic name"
}

Return ONLY a JSON array of questions, no additional text.`
          }
        ],
        temperature: 0.7,
      }),
    });

    if (!response.ok) {
      const aiError = handleLovableAIErrors(response);
      if (aiError) {
        return new Response(
          JSON.stringify({ error: aiError.error }),
          { status: aiError.status, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      if (response.status === 429) {
        return new Response(
          JSON.stringify({ error: "Rate limit exceeded. Please try again later." }),
          { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      if (response.status === 402) {
        return new Response(
          JSON.stringify({ error: "AI quota exceeded. Please add credits." }),
          { status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      throw new Error(`AI Gateway error: ${response.status}`);
    }

    const aiResponse = await response.json();
    const content = aiResponse.choices[0]?.message?.content;

    if (!content) {
      throw new Error("No content in AI response");
    }

    // Parse the JSON response
    let questions;
    try {
      // Extract JSON from markdown code blocks if present
      const jsonMatch = content.match(/```json\n([\s\S]*?)\n```/) || content.match(/```\n([\s\S]*?)\n```/);
      const jsonText = jsonMatch ? jsonMatch[1] : content;
      questions = JSON.parse(jsonText);
    } catch (parseError) {
      console.error("Failed to parse AI response:", content);
      throw new Error("Invalid JSON response from AI");
    }

    // Validate and add IDs
    const validatedQuestions = questions.map((q: any) => {
      const questionSubject = q.topic?.toLowerCase() || "";
      const isValidSubject = subjects.some((s: string) => 
        questionSubject.includes(s.toLowerCase()) || 
        q.question_text?.toLowerCase().includes(s.toLowerCase())
      );

      if (!isValidSubject) {
        console.warn(`Question filtered out - subject mismatch: ${q.topic}, expected: ${subjects.join(", ")}`);
      }

      return {
        id: crypto.randomUUID(),
        question_text: q.question_text,
        options: q.options,
        correct_answer: q.correct_answer,
        difficulty: q.difficulty || difficulty,
        topic: q.topic || "General",
      };
    }).filter((q: any) => {
      // Filter out questions that don't match requested subjects
      const questionSubject = q.topic?.toLowerCase() || "";
      return subjects.some((s: string) => 
        questionSubject.includes(s.toLowerCase()) || 
        q.question_text?.toLowerCase().includes(s.toLowerCase())
      );
    });

    console.log(`Successfully generated and validated ${validatedQuestions.length} questions`);

    return new Response(
      JSON.stringify({ questions: validatedQuestions }),
      {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  } catch (error) {
    console.error('Error generating practice questions:', error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : 'Unknown error' }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  }
});

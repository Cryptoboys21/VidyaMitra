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
    const { questionId, studentAnswer, questionText, subject, topic } = await req.json();
    
    // Input validation
    if (!studentAnswer || studentAnswer.trim().length === 0) {
      return new Response(JSON.stringify({ error: 'Answer cannot be empty' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    if (studentAnswer.length > 2000) {
      return new Response(JSON.stringify({ error: 'Answer too long (max 2000 characters)' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }
    
    const LOVABLE_API_KEY = Deno.env.get('LOVABLE_API_KEY');
    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    
    if (!LOVABLE_API_KEY || !supabaseUrl || !supabaseKey) {
      throw new Error('Missing environment variables');
    }

    const supabase = createClient(supabaseUrl, supabaseKey);

    // Verify authorization
    const authHeader = req.headers.get('authorization');
    if (!authHeader) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const token = authHeader.replace('Bearer ', '');
    const { data: { user }, error: userError } = await supabase.auth.getUser(token);
    
    if (userError || !user) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // AI verification system prompt
    const systemPrompt = `You are an expert ${subject} tutor verifying a student's answer.

Your task:
1. Analyze if the student's answer demonstrates understanding of the concept
2. Check for correct methodology and reasoning (not just final answer)
3. Provide constructive feedback WITHOUT revealing the complete solution
4. If answer is partially correct, acknowledge what's right and guide toward improvement
5. Be encouraging but honest

Grading criteria:
- Correct: Student shows proper understanding and correct approach
- Partially Correct: Right concept but minor errors or incomplete
- Incorrect: Fundamental misunderstanding or wrong approach

Never reveal the complete solution - only guide!`;

    const userPrompt = `Question: ${questionText}
Topic: ${topic}

Student's Answer: ${studentAnswer}

Verify this answer and provide feedback. Is it correct, partially correct, or incorrect?`;

    const response = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${LOVABLE_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'google/gemini-2.5-flash',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt }
        ],
        tools: [
          {
            type: 'function',
            function: {
              name: 'verify_answer',
              description: 'Verify student answer and provide feedback',
              parameters: {
                type: 'object',
                properties: {
                  is_correct: {
                    type: 'boolean',
                    description: 'True if answer is correct or mostly correct'
                  },
                  confidence_level: {
                    type: 'string',
                    enum: ['high', 'medium', 'low'],
                    description: 'Confidence in the verification'
                  },
                  feedback: {
                    type: 'string',
                    description: 'Constructive feedback without revealing full solution (max 200 words)'
                  },
                  strengths: {
                    type: 'array',
                    items: { type: 'string' },
                    description: 'What the student did well'
                  },
                  improvements: {
                    type: 'array',
                    items: { type: 'string' },
                    description: 'Areas to improve (without giving away answer)'
                  }
                },
                required: ['is_correct', 'confidence_level', 'feedback']
              }
            }
          }
        ],
        tool_choice: { type: 'function', function: { name: 'verify_answer' } }
      }),
    });

    if (!response.ok) {
      if (response.status === 429 || response.status === 402) {
        return new Response(JSON.stringify({ error: 'Service temporarily unavailable' }), {
          status: response.status,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }
      throw new Error('Answer verification failed');
    }

    const aiData = await response.json();
    const toolCall = aiData.choices[0]?.message?.tool_calls?.[0];
    
    if (!toolCall) {
      throw new Error('No verification result');
    }

    const verification = JSON.parse(toolCall.function.arguments);

    // Store verification in database
    const { error: insertError } = await supabase
      .from('answer_verifications')
      .insert({
        question_id: questionId,
        student_id: user.id,
        student_answer: studentAnswer.trim(),
        is_correct: verification.is_correct,
        tutor_feedback: verification.feedback,
        verification_method: 'ai-check'
      });

    if (insertError) {
      console.error('Error storing verification:', insertError);
      // Continue even if storage fails
    }

    return new Response(JSON.stringify({
      ...verification,
      message: verification.is_correct 
        ? '🎉 Great work! Your answer shows good understanding.'
        : '💡 Not quite there yet, but you\'re learning! Check the feedback.'
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (error) {
    console.error('Error in verify-answer:', error);
    return new Response(JSON.stringify({ 
      error: error instanceof Error ? error.message : 'Verification failed' 
    }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});

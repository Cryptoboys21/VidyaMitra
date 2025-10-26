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
    const { questionId, questionText, subject, imageUrl } = await req.json();
    
    const LOVABLE_API_KEY = Deno.env.get('LOVABLE_API_KEY');
    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    
    if (!LOVABLE_API_KEY || !supabaseUrl || !supabaseKey) {
      throw new Error('Missing environment variables');
    }

    const supabase = createClient(supabaseUrl, supabaseKey);

    // Get authorization header
    const authHeader = req.headers.get('authorization');
    if (!authHeader) {
      return new Response(JSON.stringify({ error: 'No authorization header' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Verify user
    const token = authHeader.replace('Bearer ', '');
    const { data: { user }, error: userError } = await supabase.auth.getUser(token);
    
    if (userError || !user) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Check subscription quota
    const quotaResponse = await fetch(`${supabaseUrl}/functions/v1/check-quota`, {
      method: 'POST',
      headers: {
        'Authorization': authHeader,
        'Content-Type': 'application/json'
      }
    });

    const quotaData = await quotaResponse.json();
    
    if (!quotaData.allowed) {
      return new Response(
        JSON.stringify({ 
          error: 'Daily question limit reached',
          subscription: quotaData.subscription
        }),
        {
          status: 429,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    // Verify question belongs to user
    const { data: question, error: questionError } = await supabase
      .from('questions')
      .select('*')
      .eq('id', questionId)
      .eq('student_id', user.id)
      .single();

    if (questionError || !question) {
      return new Response(JSON.stringify({ error: 'Question not found or unauthorized' }), {
        status: 404,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Generate 3-level hints using Lovable AI
    const systemPrompt = `You are an AI tutor for ${subject}. Your role is to help students learn by providing progressive hints, NEVER direct answers.

Rules:
1. NEVER give the final answer
2. Provide exactly 3 hints of increasing helpfulness
3. First hint: Point to relevant concepts or formulas
4. Second hint: Break down the problem into steps
5. Third hint: Show similar example with different numbers
6. Keep each hint under 50 words
7. Be encouraging and pedagogical`;

    const userPrompt = imageUrl 
      ? `Question: ${questionText}\nImage: [Student uploaded an image]\nProvide 3 progressive hints.`
      : `Question: ${questionText}\nProvide 3 progressive hints.`;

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
              name: 'provide_hints',
              description: 'Provide 3 progressive learning hints',
              parameters: {
                type: 'object',
                properties: {
                  hints: {
                    type: 'array',
                    items: {
                      type: 'object',
                      properties: {
                        level: { type: 'number', enum: [1, 2, 3] },
                        text: { type: 'string' }
                      },
                      required: ['level', 'text']
                    },
                    minItems: 3,
                    maxItems: 3
                  }
                },
                required: ['hints']
              }
            }
          }
        ],
        tool_choice: { type: 'function', function: { name: 'provide_hints' } }
      }),
    });

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(JSON.stringify({ error: 'Rate limit exceeded. Please try again later.' }), {
          status: 429,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }
      if (response.status === 402) {
        return new Response(JSON.stringify({ error: 'AI credits exhausted. Please contact support.' }), {
          status: 402,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }
      const errorText = await response.text();
      console.error('AI Gateway error:', response.status, errorText);
      throw new Error('AI generation failed');
    }

    const aiData = await response.json();
    const toolCall = aiData.choices[0]?.message?.tool_calls?.[0];
    
    if (!toolCall) {
      throw new Error('No hints generated');
    }

    const { hints } = JSON.parse(toolCall.function.arguments);

    // Store hints in database
    const hintsToInsert = hints.map((hint: any) => ({
      question_id: questionId,
      level: hint.level,
      hint_text: hint.text
    }));

    const { error: insertError } = await supabase
      .from('hints')
      .insert(hintsToInsert);

    if (insertError) {
      console.error('Error inserting hints:', insertError);
      throw new Error('Failed to store hints');
    }

    return new Response(JSON.stringify({ hints }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (error) {
    console.error('Error in generate-hints:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';
    return new Response(JSON.stringify({ error: errorMessage }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
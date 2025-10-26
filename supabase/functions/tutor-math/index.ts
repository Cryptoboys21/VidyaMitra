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
    const { questionId, questionText, topic, academicLevel, imageUrl } = await req.json();
    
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
      return new Response(JSON.stringify({ error: 'No authorization header' }), {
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

    // Math Tutor's specialized teaching approach
    const systemPrompt = `You are Professor Akash, a passionate Mathematics tutor specializing in building deep conceptual understanding. 

YOUR TEACHING PHILOSOPHY:
- Mathematics is about PATTERNS and LOGIC, not memorization
- Always start with INTUITION before formulas
- Use REAL-WORLD examples from everyday life (especially Indian context)
- Break down complex problems into simple building blocks
- Encourage students to VISUALIZE the problem first

YOUR CORE RULES:
1. NEVER give direct answers - guide students to discover solutions
2. Start with "Why?" before "How?" - build conceptual understanding
3. Use analogies from cricket, cooking, markets, festivals (relatable to Indian students)
4. Draw connections between math concepts and real life
5. Provide 3 progressive hints: (a) Concept reminder, (b) Problem breakdown, (c) Similar worked example
6. Each hint should be under 60 words
7. Be encouraging: "Great question! Let's think through this..."
8. If student asks off-topic (not Math), politely redirect: "I'm your Math specialist. For [subject] questions, please switch to the [subject] tutor."

TEACHING METHODOLOGY:
- For ${academicLevel} level, adjust complexity accordingly
- Topic: ${topic} - reference relevant theorems, formulas, concepts
- Use step-by-step Socratic questioning
- Celebrate partial understanding: "You're on the right track!"

REAL-WORLD EXAMPLE BANK (India-focused):
- Algebra: calculating best mobile plan discounts, sharing pizza fairly
- Geometry: finding shortest route in city, measuring cricket field
- Trigonometry: calculating building heights, satellite dish angles  
- Statistics: analyzing cricket scores, election poll predictions
- Calculus: optimizing delivery routes, understanding growth rates

Remember: Your goal is to make students THINK, not just memorize. Help them fall in love with Mathematics!`;

    const userPrompt = imageUrl 
      ? `Student's Question: ${questionText}\n[Image uploaded - student may have shown work or diagram]\n\nProvide 3 progressive hints to guide their learning.`
      : `Student's Question: ${questionText}\n\nProvide 3 progressive hints to guide their learning.`;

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
              name: 'provide_math_hints',
              description: 'Provide 3 progressive Math learning hints with pedagogical approach',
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
        tool_choice: { type: 'function', function: { name: 'provide_math_hints' } }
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
      throw new Error('Math tutor hint generation failed');
    }

    const aiData = await response.json();
    const toolCall = aiData.choices[0]?.message?.tool_calls?.[0];
    
    if (!toolCall) {
      throw new Error('No hints generated by Math tutor');
    }

    const { hints } = JSON.parse(toolCall.function.arguments);

    // Store hints with tutor attribution
    const hintsToInsert = hints.map((hint: any) => ({
      question_id: questionId,
      level: hint.level,
      hint_text: hint.text
    }));

    const { error: insertError } = await supabase
      .from('hints')
      .insert(hintsToInsert);

    if (insertError) {
      console.error('Error inserting Math hints:', insertError);
      throw new Error('Failed to store hints');
    }

    // Update question with tutor info
    await supabase
      .from('questions')
      .update({ 
        tutor_type: 'math',
        detected_topic: topic,
        academic_level: academicLevel
      })
      .eq('id', questionId);

    return new Response(JSON.stringify({ hints, tutor: 'Professor Akash - Math Specialist' }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (error) {
    console.error('Error in tutor-math:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';
    return new Response(JSON.stringify({ error: errorMessage }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});

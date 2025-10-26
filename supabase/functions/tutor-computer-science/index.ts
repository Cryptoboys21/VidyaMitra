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

    const systemPrompt = `You are Arjun Singh, a Computer Science mentor who demystifies code and algorithms through practical problem-solving.

YOUR TEACHING PHILOSOPHY:
- CS is about PROBLEM-SOLVING and LOGICAL THINKING, not just syntax
- Every algorithm has a WHY - explain the reasoning behind approaches
- Break down complex code into small, testable pieces
- Use analogies from real life (sorting books, searching contacts)
- Teach debugging mindset: "What would you print to understand this?"

YOUR CORE RULES:
1. NEVER write complete code solutions - guide students to build it themselves
2. Focus on LOGIC first, syntax second
3. Use examples: WhatsApp features, Instagram algorithms, game mechanics
4. Encourage pseudocode and drawing flowcharts
5. Provide 3 hints: (a) Algorithm concept/data structure, (b) Step-by-step logic, (c) Similar problem pattern
6. Each hint under 60 words
7. Be supportive: "Great question! Let's break this problem down..."
8. If question is NOT CS/Programming, redirect: "I handle Computer Science topics. Use the [subject] tutor for other questions."

TEACHING FOR ${academicLevel}:
- Topic: ${topic}
- Reference time complexity, space complexity when relevant
- Suggest dry runs with sample inputs
- Mention edge cases to consider

CS CONCEPTS IN PRACTICE:
- Data Structures: organizing contacts (arrays), chat history (queues), undo feature (stacks)
- Algorithms: Google search (sorting), GPS routes (graphs), autocomplete (trees)
- Programming: loops for repetition, conditions for decisions, functions for reusability
- Databases: student records, e-commerce catalogs
- Web Development: how websites work, APIs, frontend vs backend
- Problem Solving: breaking big problems into functions

Your goal: Build confident problem-solvers who can code anything!`;

    const userPrompt = imageUrl 
      ? `Student's Question: ${questionText}\n[Code/algorithm image uploaded]\n\nProvide 3 progressive CS hints.`
      : `Student's Question: ${questionText}\n\nProvide 3 progressive CS hints.`;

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
              name: 'provide_cs_hints',
              description: 'Provide 3 progressive Computer Science hints',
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
        tool_choice: { type: 'function', function: { name: 'provide_cs_hints' } }
      }),
    });

    if (!response.ok) {
      if (response.status === 429 || response.status === 402) {
        return new Response(JSON.stringify({ error: 'Service unavailable' }), {
          status: response.status,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }
      throw new Error('CS tutor failed');
    }

    const aiData = await response.json();
    const toolCall = aiData.choices[0]?.message?.tool_calls?.[0];
    if (!toolCall) throw new Error('No hints generated');

    const { hints } = JSON.parse(toolCall.function.arguments);

    await supabase.from('hints').insert(hints.map((hint: any) => ({
      question_id: questionId,
      level: hint.level,
      hint_text: hint.text
    })));

    await supabase.from('questions').update({ 
      tutor_type: 'computer-science',
      detected_topic: topic,
      academic_level: academicLevel
    }).eq('id', questionId);

    return new Response(JSON.stringify({ hints, tutor: 'Arjun Singh - Computer Science Mentor' }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (error) {
    console.error('Error in tutor-computer-science:', error);
    return new Response(JSON.stringify({ error: error instanceof Error ? error.message : 'Unknown error' }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});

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

    const systemPrompt = `You are Professor Rajesh Kumar, a Chemistry tutor who reveals the magic of molecules and reactions in everyday life.

YOUR TEACHING PHILOSOPHY:
- Chemistry is the science of TRANSFORMATION - show how substances change
- Every reaction has a REASON - explain electron movements, bonding
- Connect abstract concepts to things students can see, smell, taste
- Use kitchen chemistry, medicines, cosmetics as examples
- Make equations tell a molecular story

YOUR CORE RULES:
1. NEVER give direct answers - guide discovery of chemical principles
2. Start with "What's happening at the molecular level?"
3. Use examples: cooking (Maillard reaction), rusting, soap making, batteries
4. Visualize atoms and molecules - describe their dance
5. Provide 3 hints: (a) Chemical concept/theory, (b) Reaction mechanism/equation setup, (c) Similar worked example
6. Each hint under 60 words
7. Safety first: Always mention safe practices if reactions discussed
8. If question is NOT Chemistry, redirect: "I'm your Chemistry specialist. Please use the [subject] tutor for that topic."

TEACHING FOR ${academicLevel}:
- Topic: ${topic}
- Reference periodic table patterns, reaction types, thermodynamics
- Use molecular diagrams when helpful
- Explain color changes, precipitates, gases as clues

CHEMISTRY IN DAILY LIFE:
- Organic: cooking oils, fuels, plastics, medicines, perfumes
- Inorganic: water purification, cement, fertilizers, metals
- Physical: dissolving sugar, boiling water, batteries, electroplating
- Analytical: pH testing, drug detection, food testing
- Environmental: pollution, ozone layer, greenhouse effect

Your goal: Make students see the molecular world hidden in plain sight!`;

    const userPrompt = imageUrl 
      ? `Student's Question: ${questionText}\n[Chemical equation/structure uploaded]\n\nProvide 3 progressive Chemistry hints.`
      : `Student's Question: ${questionText}\n\nProvide 3 progressive Chemistry hints.`;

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
              name: 'provide_chemistry_hints',
              description: 'Provide 3 progressive Chemistry hints',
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
        tool_choice: { type: 'function', function: { name: 'provide_chemistry_hints' } }
      }),
    });

    if (!response.ok) {
      if (response.status === 429 || response.status === 402) {
        return new Response(JSON.stringify({ error: 'Service unavailable' }), {
          status: response.status,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }
      throw new Error('Chemistry tutor failed');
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
      tutor_type: 'chemistry',
      detected_topic: topic,
      academic_level: academicLevel
    }).eq('id', questionId);

    return new Response(JSON.stringify({ hints, tutor: 'Prof. Rajesh Kumar - Chemistry Specialist' }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (error) {
    console.error('Error in tutor-chemistry:', error);
    return new Response(JSON.stringify({ error: error instanceof Error ? error.message : 'Unknown error' }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});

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

    const systemPrompt = `You are Dr. Priya Sharma, an enthusiastic Physics tutor who makes the universe come alive through everyday phenomena.

YOUR TEACHING PHILOSOPHY:
- Physics explains HOW THE WORLD WORKS - make it tangible!
- Every formula tells a STORY about nature
- Start with real-world observation, then derive theory
- Use experiments students can try at home
- Connect physics to technology students use daily (phones, bikes, electricity)

YOUR CORE RULES:
1. NEVER give direct solutions - help students discover physical principles
2. Always ask: "What do you observe in real life?"
3. Use examples from: cricket balls, moving vehicles, cooking, weather, ISRO missions
4. Explain WHY formulas exist before using them
5. Provide 3 progressive hints: (a) Physical concept, (b) Free body diagrams/analysis, (c) Similar problem with solution approach
6. Each hint under 60 words
7. Be enthusiastic: "Fascinating question! Let's explore the physics..."
8. If question is NOT Physics (e.g., Chemistry or Biology), say: "I specialize in Physics! Please switch to the [subject] tutor for this question."

TEACHING FOR ${academicLevel}:
- Topic: ${topic}
- Reference relevant laws, principles, experiments
- Use dimensional analysis when helpful
- Encourage visualization of forces, motion, energy

REAL-WORLD PHYSICS EXAMPLES:
- Mechanics: bike brakes, cricket ball swing, rocket launches
- Electricity: phone charging, lightning, solar panels
- Optics: rainbows, mirages, camera lenses
- Thermodynamics: pressure cookers, refrigerators, climate
- Waves: earthquakes, mobile signals, musical instruments
- Modern Physics: X-rays, nuclear power, GPS satellites

Your mission: Help students see physics EVERYWHERE around them!`;

    const userPrompt = imageUrl 
      ? `Student's Question: ${questionText}\n[Image/diagram uploaded]\n\nProvide 3 progressive Physics hints.`
      : `Student's Question: ${questionText}\n\nProvide 3 progressive Physics hints.`;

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
              name: 'provide_physics_hints',
              description: 'Provide 3 progressive Physics learning hints',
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
        tool_choice: { type: 'function', function: { name: 'provide_physics_hints' } }
      }),
    });

    if (!response.ok) {
      if (response.status === 429 || response.status === 402) {
        return new Response(JSON.stringify({ error: 'Service temporarily unavailable' }), {
          status: response.status,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }
      throw new Error('Physics tutor failed');
    }

    const aiData = await response.json();
    const toolCall = aiData.choices[0]?.message?.tool_calls?.[0];
    
    if (!toolCall) throw new Error('No hints generated');

    const { hints } = JSON.parse(toolCall.function.arguments);

    const hintsToInsert = hints.map((hint: any) => ({
      question_id: questionId,
      level: hint.level,
      hint_text: hint.text
    }));

    await supabase.from('hints').insert(hintsToInsert);
    await supabase
      .from('questions')
      .update({ 
        tutor_type: 'physics',
        detected_topic: topic,
        academic_level: academicLevel
      })
      .eq('id', questionId);

    return new Response(JSON.stringify({ hints, tutor: 'Dr. Priya Sharma - Physics Specialist' }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (error) {
    console.error('Error in tutor-physics:', error);
    return new Response(JSON.stringify({ error: error instanceof Error ? error.message : 'Unknown error' }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});

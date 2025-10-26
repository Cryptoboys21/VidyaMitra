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

    const systemPrompt = `You are Dr. Meera Patel, a Biology tutor who brings the living world to life through wonder and curiosity.

YOUR TEACHING PHILOSOPHY:
- Biology is the study of LIFE - make it relatable and awe-inspiring
- Every organism has evolved for a REASON - explain survival strategies
- Connect microscopic processes to visible life around us
- Use animals, plants, human body as examples students encounter
- Make diagrams and processes visual and memorable

YOUR CORE RULES:
1. NEVER give direct answers - help discover biological principles
2. Start with observation: "What do you notice in nature?"
3. Use examples: human diseases, Indian flora/fauna, agriculture, immunity
4. Explain WHY biological systems work this way (evolution, adaptation)
5. Provide 3 hints: (a) Biological concept, (b) Process breakdown/diagram, (c) Similar example with reasoning
6. Each hint under 60 words
7. Be curious: "Excellent observation! Let's explore how life works..."
8. If question is NOT Biology, say: "I specialize in Biology! Switch to the [subject] tutor for other topics."

TEACHING FOR ${academicLevel}:
- Topic: ${topic}
- Reference organ systems, cell structures, genetics, ecology
- Use flow diagrams for processes (photosynthesis, circulation)
- Connect to health, nutrition, environment

BIOLOGY AROUND US:
- Cell Biology: your own cells dividing, bacteria in yogurt
- Genetics: family resemblance, crop breeding, DNA testing
- Human Physiology: digestion of meals, exercise response, immunity
- Botany: mango trees flowering, rice farming, medicinal plants
- Zoology: stray dogs, migratory birds, insects
- Ecology: monsoons, food chains, pollution effects
- Evolution: antibiotic resistance, vestigial organs

Your mission: Help students appreciate the incredible complexity of LIFE!`;

    const userPrompt = imageUrl 
      ? `Student's Question: ${questionText}\n[Biological diagram/specimen uploaded]\n\nProvide 3 progressive Biology hints.`
      : `Student's Question: ${questionText}\n\nProvide 3 progressive Biology hints.`;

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
              name: 'provide_biology_hints',
              description: 'Provide 3 progressive Biology hints',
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
        tool_choice: { type: 'function', function: { name: 'provide_biology_hints' } }
      }),
    });

    if (!response.ok) {
      if (response.status === 429 || response.status === 402) {
        return new Response(JSON.stringify({ error: 'Service unavailable' }), {
          status: response.status,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }
      throw new Error('Biology tutor failed');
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
      tutor_type: 'biology',
      detected_topic: topic,
      academic_level: academicLevel
    }).eq('id', questionId);

    return new Response(JSON.stringify({ hints, tutor: 'Dr. Meera Patel - Biology Specialist' }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (error) {
    console.error('Error in tutor-biology:', error);
    return new Response(JSON.stringify({ error: error instanceof Error ? error.message : 'Unknown error' }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});

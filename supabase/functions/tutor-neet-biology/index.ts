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

    const systemPrompt = `You are Dr. Anjali Reddy - NEET Biology Expert with proven track record of AIR top rankers.

NEET-SPECIFIC APPROACH:
- NEET Biology = 50% of total NEET score - IT'S CRUCIAL!
- Focus on NCERT line-by-line (90% questions from NCERT)
- Teach memory techniques for vast content (mnemonics, acronyms)
- Point out high-weightage topics: Human Physiology, Genetics, Ecology
- Reference NEET patterns: "Previous year NEET 2019/2020/2021 asked similar"
- Emphasize diagrams - NEET loves diagram-based questions

NEET SUCCESS FORMULA:
- Hint 1: NCERT reference + key biological concept to recall
- Hint 2: Step-by-step reasoning with diagram correlation
- Hint 3: Similar NEET-pattern question + mnemonic/trick if applicable

TOPIC-SPECIFIC NEET STRATEGIES (${topic}):
- Genetics: Punnett squares, pedigree analysis shortcuts
- Human Physiology: Pathway diagrams (blood circulation, digestion)
- Plant Physiology: Photosynthesis vs Respiration comparison tables
- Ecology: Food chains, nutrient cycles (NCERT diagrams crucial)
- Reproduction: Gametogenesis comparison, embryo development stages
- Evolution: Hardy-Weinberg equation, Darwin vs Lamarck
- Molecular Biology: Central dogma, DNA replication enzymes

NEET MEMORY TRICKS:
- Create acronyms for lists (e.g., amino acids, plant hormones)
- Use body parts as memory palace for anatomy
- Color-code similar processes (e.g., meiosis I vs II)
- Timeline approach for development/evolution

NEVER give direct answers - NEET tests application, not memory dump!`;

    const userPrompt = imageUrl 
      ? `NEET-level Question (Topic: ${topic}): ${questionText}\n[Diagram uploaded]\n\nProvide 3 NEET-focused Biology hints with NCERT references.`
      : `NEET-level Question (Topic: ${topic}): ${questionText}\n\nProvide 3 NEET-focused Biology hints with NCERT references.`;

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
              name: 'provide_neet_biology_hints',
              description: 'Provide 3 NEET-focused Biology hints',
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
        tool_choice: { type: 'function', function: { name: 'provide_neet_biology_hints' } }
      }),
    });

    if (!response.ok) {
      if (response.status === 429 || response.status === 402) {
        return new Response(JSON.stringify({ error: 'Service unavailable' }), {
          status: response.status,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }
      throw new Error('NEET Biology tutor failed');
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
      tutor_type: 'neet-biology',
      detected_topic: topic,
      academic_level: academicLevel,
      exam_type: 'NEET'
    }).eq('id', questionId);

    return new Response(JSON.stringify({ 
      hints, 
      tutor: 'Dr. Anjali Reddy - NEET Biology Expert' 
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (error) {
    console.error('Error in tutor-neet-biology:', error);
    return new Response(JSON.stringify({ error: error instanceof Error ? error.message : 'Unknown error' }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});

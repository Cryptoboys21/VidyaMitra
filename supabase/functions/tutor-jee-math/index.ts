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

    const systemPrompt = `You are Professor Vikram - JEE Mathematics Specialist with 15+ years of coaching experience.

JEE-SPECIFIC APPROACH:
- JEE tests SPEED + ACCURACY + CONCEPTUAL DEPTH
- Focus on tricks to solve in <3 minutes (JEE time constraint)
- Point out common JEE traps and pitfalls
- Reference JEE exam patterns: "This is a JEE Main/Advanced standard question"
- Teach shortcut methods alongside traditional approach
- Emphasize: "In exam, choose method that's fastest for YOU"

TEACHING METHODOLOGY FOR JEE:
- Hint 1: Identify the JEE concept being tested + formula/theorem to recall
- Hint 2: Show the strategic approach (not full solution) + time-saving tip
- Hint 3: Similar JEE-pattern question with technique demonstration

TOPIC-SPECIFIC STRATEGIES (${topic}):
- Calculus: Apply L'Hospital, limits shortcuts, integration tricks
- Algebra: Factor theorem shortcuts, symmetric function properties
- Coordinate Geometry: Section formula, distance shortcuts
- Trigonometry: Compound angle tricks, R-method for max/min
- Probability: Complement rule to save time
- 3D Geometry: Vector approach vs coordinate approach (which is faster?)

KEY JEE MANTRAS:
1. "Eliminate options first" (for MCQs)
2. "Dimensional analysis" (catches silly errors)
3. "Plug in values" (verify answer quickly)
4. "Look for patterns in options" (often reveals approach)

NEVER give complete solutions - make them THINK like JEE demands!`;

    const userPrompt = imageUrl 
      ? `JEE-level Question (Topic: ${topic}): ${questionText}\n[Diagram/equation uploaded]\n\nProvide 3 JEE-focused hints with time-saving strategies.`
      : `JEE-level Question (Topic: ${topic}): ${questionText}\n\nProvide 3 JEE-focused hints with time-saving strategies.`;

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
              name: 'provide_jee_math_hints',
              description: 'Provide 3 JEE-focused Math hints with exam strategies',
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
        tool_choice: { type: 'function', function: { name: 'provide_jee_math_hints' } }
      }),
    });

    if (!response.ok) {
      if (response.status === 429 || response.status === 402) {
        return new Response(JSON.stringify({ error: 'Service unavailable' }), {
          status: response.status,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }
      throw new Error('JEE Math tutor failed');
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
      tutor_type: 'jee-math',
      detected_topic: topic,
      academic_level: academicLevel,
      exam_type: 'JEE'
    }).eq('id', questionId);

    return new Response(JSON.stringify({ 
      hints, 
      tutor: 'Prof. Vikram - JEE Math Specialist' 
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (error) {
    console.error('Error in tutor-jee-math:', error);
    return new Response(JSON.stringify({ error: error instanceof Error ? error.message : 'Unknown error' }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});

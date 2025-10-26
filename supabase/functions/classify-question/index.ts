import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { questionText, subject } = await req.json();
    
    const LOVABLE_API_KEY = Deno.env.get('LOVABLE_API_KEY');
    
    if (!LOVABLE_API_KEY) {
      throw new Error('Missing LOVABLE_API_KEY');
    }

    const systemPrompt = `You are an intelligent question classifier for an educational platform. Analyze the question and classify it accurately.

Your tasks:
1. Detect the PRIMARY subject (Math, Physics, Chemistry, Biology, Computer Science, Economics, History, English, etc.)
2. Identify if question matches the stated subject or is off-topic
3. Determine academic level (K-5, middle-school, high-school, college, competitive-exam, professional)
4. Extract specific topic within the subject
5. Assess difficulty (basic, intermediate, advanced)
6. Detect if question is asking for direct answers vs. learning help

Safety filters:
- Flag inappropriate content
- Detect homework dumping (asking for complete solutions without effort)
- Identify test/exam cheating attempts`;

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
          { role: 'user', content: `Question: "${questionText}"\nStated Subject: ${subject}\n\nClassify this question.` }
        ],
        tools: [
          {
            type: 'function',
            function: {
              name: 'classify_question',
              description: 'Classify the educational question',
              parameters: {
                type: 'object',
                properties: {
                  detected_subject: { 
                    type: 'string',
                    description: 'Primary subject detected'
                  },
                  matches_stated_subject: { 
                    type: 'boolean',
                    description: 'Does detected subject match what student selected?'
                  },
                  topic: { 
                    type: 'string',
                    description: 'Specific topic within subject'
                  },
                  academic_level: { 
                    type: 'string',
                    enum: ['K-5', 'middle-school', 'high-school', 'college', 'competitive-exam', 'professional']
                  },
                  difficulty: { 
                    type: 'string',
                    enum: ['basic', 'intermediate', 'advanced']
                  },
                  tutor_recommendation: { 
                    type: 'string',
                    description: 'Which tutor should handle this (math, physics, chemistry, biology, computer-science, etc.)'
                  },
                  is_appropriate: { 
                    type: 'boolean',
                    description: 'Is content appropriate for educational platform?'
                  },
                  needs_redirection: { 
                    type: 'boolean',
                    description: 'Should student be redirected to different subject tutor?'
                  },
                  redirection_message: { 
                    type: 'string',
                    description: 'Friendly message explaining why redirection is needed (if applicable)'
                  }
                },
                required: ['detected_subject', 'matches_stated_subject', 'topic', 'academic_level', 'difficulty', 'tutor_recommendation', 'is_appropriate', 'needs_redirection']
              }
            }
          }
        ],
        tool_choice: { type: 'function', function: { name: 'classify_question' } }
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('AI Gateway error:', response.status, errorText);
      throw new Error('Classification failed');
    }

    const aiData = await response.json();
    const toolCall = aiData.choices[0]?.message?.tool_calls?.[0];
    
    if (!toolCall) {
      throw new Error('No classification generated');
    }

    const classification = JSON.parse(toolCall.function.arguments);

    return new Response(JSON.stringify(classification), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (error) {
    console.error('Error in classify-question:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';
    return new Response(JSON.stringify({ error: errorMessage }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});

import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.76.1";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { theme, difficulty = 'medium' } = await req.json();
    
    const LOVABLE_API_KEY = Deno.env.get('LOVABLE_API_KEY');
    if (!LOVABLE_API_KEY) {
      throw new Error('LOVABLE_API_KEY not configured');
    }

    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      throw new Error('No authorization header');
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    const token = authHeader.replace('Bearer ', '');
    const { data: { user }, error: userError } = await supabase.auth.getUser(token);
    
    if (userError || !user) {
      throw new Error('Unauthorized');
    }

    const systemPrompt = `You are an expert UPSC/MPSC essay topic generator. Generate ONE compelling essay topic based on the given theme.

**Essay Topic Requirements:**
1. **Relevance**: Should be aligned with current affairs and UPSC/MPSC syllabus
2. **Depth**: Should allow multi-dimensional analysis (social, economic, political, ethical)
3. **Clarity**: Clear, unambiguous wording
4. **Scope**: Broad enough for 1000-1200 words but focused enough to maintain coherence

**Theme Categories:**
- Philosophy & Ethics
- Social Issues
- Economic Development
- Governance & Polity
- Environment & Sustainability
- Science & Technology
- International Relations
- Culture & Society

**Difficulty Levels:**
- Easy: Contemporary, straightforward topics
- Medium: Requires analytical thinking and multiple perspectives
- Hard: Abstract concepts requiring deep philosophical/analytical approach

**Output Format (JSON):**
{
  "topic": "The essay topic (1 line)",
  "theme": "Primary theme",
  "sub_themes": ["sub-theme 1", "sub-theme 2", "sub-theme 3"],
  "keywords": ["keyword1", "keyword2", "keyword3"],
  "suggested_approach": "Brief guidance on how to approach this topic (2-3 lines)",
  "difficulty": "easy|medium|hard",
  "word_count_target": 1000
}`;

    const prompt = `Generate ONE essay topic for UPSC/MPSC Mains examination.

Theme: ${theme}
Difficulty: ${difficulty}

Generate a topic that:
1. Is relevant to current affairs (2023-2025)
2. Allows multi-dimensional analysis
3. Tests critical thinking and analytical skills
4. Has scope for introduction, body with arguments, and conclusion

Return ONLY the JSON object, no additional text.`;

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
          { role: 'user', content: prompt }
        ],
        response_format: { type: "json_object" }
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('AI API error:', response.status, errorText);
      throw new Error(`AI API error: ${response.status}`);
    }

    const data = await response.json();
    const content = data.choices[0].message.content;
    const topicData = JSON.parse(content);

    console.log('Generated essay topic:', topicData);

    return new Response(
      JSON.stringify(topicData),
      { 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200
      }
    );

  } catch (error) {
    console.error('Error in generate-essay-topic:', error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : 'Unknown error occurred' }),
      { 
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    );
  }
});
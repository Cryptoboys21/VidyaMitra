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
    const { essay_id, essay_content, topic, theme, word_count } = await req.json();
    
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

    const systemPrompt = `You are an expert UPSC/MPSC essay evaluator. Evaluate essays based on the official UPSC marking scheme.

**Evaluation Criteria (100 marks total):**

1. **Content & Substance (30 marks)**
   - Depth of understanding
   - Factual accuracy
   - Use of current examples
   - Coverage of different dimensions

2. **Structure & Organization (20 marks)**
   - Clear introduction with thesis
   - Logical flow of arguments
   - Coherent paragraphs
   - Strong conclusion

3. **Critical Analysis (20 marks)**
   - Multi-dimensional approach
   - Critical thinking
   - Balance of perspectives
   - Original insights

4. **Language & Expression (15 marks)**
   - Clarity and precision
   - Grammar and vocabulary
   - Sentence structure
   - Readability

5. **Presentation (15 marks)**
   - Word limit adherence
   - Paragraph structure
   - Overall presentation
   - Time management (inferred)

**Provide:**
- Detailed scores for each criterion
- Overall percentage and grade
- Strengths (3-4 points)
- Areas for improvement (3-4 points)
- Specific suggestions for enhancement
- Sample improved paragraphs if major issues exist

**Output Format (JSON):**
{
  "scores": {
    "content": number (0-30),
    "structure": number (0-20),
    "analysis": number (0-20),
    "language": number (0-15),
    "presentation": number (0-15)
  },
  "total_score": number (0-100),
  "grade": "A+|A|B+|B|C|D|F",
  "percentage": number,
  "strengths": ["strength 1", "strength 2", "strength 3"],
  "improvements": ["improvement 1", "improvement 2", "improvement 3"],
  "detailed_feedback": {
    "content": "Detailed feedback on content",
    "structure": "Detailed feedback on structure",
    "analysis": "Detailed feedback on analysis",
    "language": "Detailed feedback on language",
    "presentation": "Detailed feedback on presentation"
  },
  "suggestions": ["actionable suggestion 1", "actionable suggestion 2"],
  "sample_improvements": {
    "introduction": "Optional: improved introduction if needed",
    "key_paragraph": "Optional: sample improved paragraph"
  }
}`;

    const prompt = `Evaluate the following UPSC/MPSC essay:

**Topic:** ${topic}
**Theme:** ${theme}
**Word Count:** ${word_count}

**Essay Content:**
${essay_content}

Provide a comprehensive evaluation based on UPSC marking standards. Be critical but constructive. Return ONLY the JSON object.`;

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
    const evaluation = JSON.parse(data.choices[0].message.content);

    // Update essay in database
    const { error: updateError } = await supabase
      .from('upsc_essays')
      .update({
        ai_evaluation: evaluation,
        score: evaluation.percentage,
        submitted_at: new Date().toISOString(),
        word_count: word_count
      })
      .eq('id', essay_id)
      .eq('student_id', user.id);

    if (updateError) {
      console.error('Database update error:', updateError);
      throw new Error('Failed to save evaluation');
    }

    console.log('Essay evaluated successfully:', essay_id);

    return new Response(
      JSON.stringify(evaluation),
      { 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200
      }
    );

  } catch (error) {
    console.error('Error in evaluate-essay:', error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : 'Unknown error occurred' }),
      { 
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    );
  }
});
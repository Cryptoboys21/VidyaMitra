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
    const { interview_id } = await req.json();
    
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

    // Get interview session
    const { data: interview, error: fetchError } = await supabase
      .from('upsc_mock_interviews')
      .select('*')
      .eq('id', interview_id)
      .eq('student_id', user.id)
      .single();

    if (fetchError || !interview) {
      throw new Error('Interview not found');
    }

    const conversationHistory = (interview.conversation_history as any[]) || [];

    const systemPrompt = `You are an expert UPSC Interview evaluator. Evaluate the candidate's performance comprehensively.

**Evaluation Criteria (Total 100 marks):**

1. **Content Knowledge (25 marks)**
   - Factual accuracy
   - Depth of understanding
   - Current affairs awareness
   - Subject knowledge

2. **Communication Skills (20 marks)**
   - Clarity of expression
   - Coherence and structure
   - Language proficiency
   - Conciseness

3. **Analytical Ability (20 marks)**
   - Critical thinking
   - Problem-solving approach
   - Logical reasoning
   - Multi-dimensional perspective

4. **Personality Traits (20 marks)**
   - Confidence (inferred from responses)
   - Emotional maturity
   - Balanced views
   - Honesty and integrity

5. **Overall Suitability (15 marks)**
   - Civil services aptitude
   - Administrative potential
   - Public service orientation
   - Leadership qualities

**Provide:**
- Detailed scores for each criterion
- Overall percentage and grade
- Strengths (4-5 points with examples)
- Areas for improvement (4-5 points with suggestions)
- Specific answer quality analysis (best and weakest answers)
- Recommendations for improvement

**Output Format (JSON):**
{
  "scores": {
    "content_knowledge": number (0-25),
    "communication": number (0-20),
    "analytical_ability": number (0-20),
    "personality": number (0-20),
    "overall_suitability": number (0-15)
  },
  "total_score": number (0-100),
  "percentage": number,
  "grade": "Excellent|Very Good|Good|Average|Below Average",
  "strengths": [
    {"aspect": "string", "example": "string", "comment": "string"}
  ],
  "improvements": [
    {"aspect": "string", "issue": "string", "suggestion": "string"}
  ],
  "answer_analysis": {
    "best_answers": [{"question": "string", "answer": "string", "why_good": "string"}],
    "weakest_answers": [{"question": "string", "answer": "string", "improvement": "string"}]
  },
  "detailed_feedback": {
    "content_knowledge": "string",
    "communication": "string",
    "analytical_ability": "string",
    "personality": "string",
    "overall_suitability": "string"
  },
  "recommendations": ["string"],
  "interview_board_comment": "Overall assessment as if from the interview board"
}`;

    const conversationText = conversationHistory
      .map(msg => `${msg.role === 'assistant' ? 'Board Member' : 'Candidate'}: ${msg.content}`)
      .join('\n\n');

    const prompt = `Evaluate this UPSC mock interview:

**Interview Transcript:**
${conversationText}

**Interview Stats:**
- Duration: ${interview.duration_minutes || 'N/A'} minutes
- Questions asked: ${interview.questions_asked}

Provide a comprehensive evaluation. Be critical but constructive. Return ONLY the JSON object.`;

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
      throw new Error(`AI API error: ${response.status}`);
    }

    const data = await response.json();
    const evaluation = JSON.parse(data.choices[0].message.content);

    // Calculate duration if interview is completed
    const startTime = new Date(interview.started_at).getTime();
    const endTime = interview.completed_at ? new Date(interview.completed_at).getTime() : Date.now();
    const durationMinutes = Math.round((endTime - startTime) / (1000 * 60));

    // Update interview with evaluation
    await supabase
      .from('upsc_mock_interviews')
      .update({
        evaluation,
        overall_score: evaluation.percentage,
        duration_minutes: durationMinutes,
        status: 'completed',
        completed_at: interview.completed_at || new Date().toISOString()
      })
      .eq('id', interview_id);

    console.log('Interview evaluated successfully:', interview_id);

    return new Response(
      JSON.stringify(evaluation),
      { 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200
      }
    );

  } catch (error) {
    console.error('Error in evaluate-mock-interview:', error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : 'Unknown error occurred' }),
      { 
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    );
  }
});
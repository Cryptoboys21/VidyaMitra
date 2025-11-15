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
    const { interview_id, answer } = await req.json();
    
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
      .select('*, upsc_daf_profile(*)')
      .eq('id', interview_id)
      .eq('student_id', user.id)
      .single();

    if (fetchError || !interview) {
      throw new Error('Interview not found');
    }

    const conversationHistory = (interview.conversation_history as any[]) || [];
    
    // Add user's answer
    conversationHistory.push({
      role: 'user',
      content: answer,
      timestamp: new Date().toISOString()
    });

    const systemPrompt = `You are a UPSC Interview Board member conducting a personality test interview.

**Your Approach:**
1. Analyze the candidate's previous answers
2. Ask relevant follow-up questions or move to new topics
3. Vary question types: factual, opinion-based, scenario-based, ethical dilemmas
4. Connect questions to their DAF (background, hobbies, optional subject)
5. Test depth of knowledge and critical thinking
6. Maintain professional, respectful tone

**Interview Progress:**
- Questions asked so far: ${interview.questions_asked}
- Target: 15-20 questions for complete interview

**DAF Profile:**
${interview.upsc_daf_profile ? JSON.stringify(interview.upsc_daf_profile, null, 2) : 'No profile'}

**Current Conversation:**
${conversationHistory.slice(-6).map(msg => `${msg.role}: ${msg.content}`).join('\n\n')}

Based on the candidate's answer, ask your next question. If they've answered ${interview.questions_asked >= 15 ? 'sufficiently (15+ questions)' : 'less than 15 questions'}, ${interview.questions_asked >= 15 ? 'you may conclude the interview with "Thank you for your time. This concludes the interview."' : 'continue with relevant questions'}.`;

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
          { role: 'user', content: 'Please ask the next question based on my answer.' }
        ]
      }),
    });

    if (!response.ok) {
      throw new Error(`AI API error: ${response.status}`);
    }

    const data = await response.json();
    const nextQuestion = data.choices[0].message.content;

    conversationHistory.push({
      role: 'assistant',
      content: nextQuestion,
      timestamp: new Date().toISOString()
    });

    // Check if interview is concluding
    const isConclusion = nextQuestion.toLowerCase().includes('concludes the interview') || 
                         nextQuestion.toLowerCase().includes('thank you for your time');

    // Update interview
    await supabase
      .from('upsc_mock_interviews')
      .update({
        conversation_history: conversationHistory,
        questions_asked: interview.questions_asked + 1,
        status: isConclusion ? 'completed' : 'in_progress',
        completed_at: isConclusion ? new Date().toISOString() : null
      })
      .eq('id', interview_id);

    return new Response(
      JSON.stringify({ 
        next_question: nextQuestion,
        is_concluded: isConclusion,
        questions_count: interview.questions_asked + 1
      }),
      { 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200
      }
    );

  } catch (error) {
    console.error('Error in mock-interview-chat:', error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : 'Unknown error occurred' }),
      { 
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    );
  }
});
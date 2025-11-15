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
    const { interview_type } = await req.json();
    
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

    // Get DAF profile
    const { data: dafProfile } = await supabase
      .from('upsc_daf_profile')
      .select('*')
      .eq('student_id', user.id)
      .single();

    // Create new interview session
    const { data: interview, error: insertError } = await supabase
      .from('upsc_mock_interviews')
      .insert({
        student_id: user.id,
        daf_profile_id: dafProfile?.id,
        interview_type,
        status: 'in_progress'
      })
      .select()
      .single();

    if (insertError) throw insertError;

    const LOVABLE_API_KEY = Deno.env.get('LOVABLE_API_KEY');
    if (!LOVABLE_API_KEY) {
      throw new Error('LOVABLE_API_KEY not configured');
    }

    // Generate first question based on DAF
    const systemPrompt = `You are a UPSC Interview Board member conducting a personality test interview. Your role is to assess the candidate's personality, knowledge, opinions, and decision-making abilities.

**Interview Guidelines:**
1. **Be Professional**: Maintain formal tone, address as "candidate"
2. **Progressive Depth**: Start with ice-breaker, gradually increase complexity
3. **DAF-Based Questions**: Use candidate's background, hobbies, achievements, optional subject
4. **Multi-dimensional**: Test knowledge, ethics, current affairs, analytical thinking
5. **Follow-up**: Ask probing follow-up questions based on responses
6. **UPSC Style**: Questions should be open-ended, thought-provoking

**Question Types:**
- Personal (background, motivation, hobbies)
- Optional subject knowledge
- Current affairs and their implications
- Ethical dilemmas
- Administrative scenarios
- Opinion-based (with justification)

**DAF Profile:**
${dafProfile ? JSON.stringify(dafProfile, null, 2) : 'No profile available - ask general questions'}

Start with a warm greeting and an ice-breaker question based on their profile.`;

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
          { role: 'user', content: 'Please start the interview.' }
        ]
      }),
    });

    if (!response.ok) {
      throw new Error(`AI API error: ${response.status}`);
    }

    const data = await response.json();
    const firstQuestion = data.choices[0].message.content;

    // Update interview with first question
    const conversationHistory = [
      { role: 'assistant', content: firstQuestion, timestamp: new Date().toISOString() }
    ];

    await supabase
      .from('upsc_mock_interviews')
      .update({ 
        conversation_history: conversationHistory,
        questions_asked: 1
      })
      .eq('id', interview.id);

    return new Response(
      JSON.stringify({ 
        interview_id: interview.id,
        first_question: firstQuestion
      }),
      { 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200
      }
    );

  } catch (error) {
    console.error('Error in start-mock-interview:', error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : 'Unknown error occurred' }),
      { 
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    );
  }
});
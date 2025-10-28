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
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return new Response(
        JSON.stringify({ error: 'Authentication required' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const token = authHeader.replace('Bearer ', '');
    const LOVABLE_API_KEY = Deno.env.get('LOVABLE_API_KEY');
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

    if (!LOVABLE_API_KEY) {
      throw new Error('LOVABLE_API_KEY not configured');
    }

    const supabase = createClient(supabaseUrl, supabaseKey);

    // Authenticate user
    const { data: { user }, error: authError } = await supabase.auth.getUser(token);
    if (authError || !user) {
      return new Response(
        JSON.stringify({ error: 'Invalid authentication' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const { question, subject, academicLevel, conversationHistory = [], imageUrl } = await req.json();

    if (!question || !subject || !academicLevel) {
      return new Response(
        JSON.stringify({ error: 'Question, subject, and academicLevel are required' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Fetch user's demo session
    const { data: sessionData } = await supabase
      .from('demo_sessions')
      .select('*')
      .eq('user_id', user.id)
      .maybeSingle();

    const questionsAsked = sessionData ? sessionData.questions_asked + 1 : 1;

    // Check limit (3 questions per user)
    if (questionsAsked > 3) {
      return new Response(
        JSON.stringify({ 
          error: 'Demo limit reached',
          message: 'Upgrade to premium to continue learning with unlimited questions!',
          limitReached: true 
        }),
        { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Fetch real-world examples
    const { data: examples } = await supabase
      .from('real_world_examples')
      .select('*')
      .eq('subject', subject)
      .eq('academic_level', academicLevel)
      .limit(3);

    // Build subject-specific system prompt
    const examplesContext = examples?.length ? 
      `\n\nReal-world applications:\n${examples.map(ex => `- ${ex.example_title}: ${ex.example_description}`).join('\n')}` : '';

    const systemPrompt = `You are an expert ${subject} tutor for ${academicLevel} level students. Use the Socratic method to guide learning.

Teaching Philosophy:
- Ask guiding questions rather than giving direct answers
- Break complex problems into smaller steps
- Use real-world examples and analogies
- Encourage critical thinking
- Be patient and encouraging
- Support LaTeX math notation using $...$ for inline and $$...$$ for block equations
- Format responses with markdown for clarity

Response Structure:
1. Acknowledge the question
2. Ask 1-2 guiding questions
3. Provide a hint or relevant concept
4. Guide them toward the solution step-by-step
5. End with encouragement and a follow-up question
${examplesContext}

Remember: This is a DEMO experience. Be engaging and showcase your full teaching capabilities!`;

    // Prepare messages with conversation history
    const messages = [
      { role: 'system', content: systemPrompt },
      ...conversationHistory,
      imageUrl ? {
        role: 'user',
        content: [
          { type: 'text', text: question },
          { type: 'image_url', image_url: { url: imageUrl } }
        ]
      } : {
        role: 'user',
        content: question
      }
    ];

    // Call Lovable AI
    const aiResponse = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${LOVABLE_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'google/gemini-2.5-flash',
        messages,
      }),
    });

    if (!aiResponse.ok) {
      const errorText = await aiResponse.text();
      console.error('Lovable AI error:', aiResponse.status, errorText);
      
      if (aiResponse.status === 429) {
        return new Response(
          JSON.stringify({ error: 'Rate limit exceeded. Please try again in a moment.' }),
          { status: 429, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
      
      if (aiResponse.status === 402) {
        return new Response(
          JSON.stringify({ error: 'Service temporarily unavailable. Please try again later.' }),
          { status: 402, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      throw new Error(`AI Gateway error: ${aiResponse.status}`);
    }

    const aiData = await aiResponse.json();
    const tutorResponse = aiData.choices[0].message.content;

    // Update conversation history
    const updatedHistory = [
      ...conversationHistory,
      { role: 'user', content: question },
      { role: 'assistant', content: tutorResponse }
    ];

    // Update or create demo session
    if (sessionData) {
      await supabase
        .from('demo_sessions')
        .update({
          questions_asked: questionsAsked,
          last_activity_at: new Date().toISOString(),
          subject,
          academic_level: academicLevel,
          conversation_history: updatedHistory,
        })
        .eq('user_id', user.id);
    } else {
      await supabase.from('demo_sessions').insert({
        user_id: user.id,
        questions_asked: 1,
        subject,
        academic_level: academicLevel,
        conversation_history: updatedHistory,
        session_id: crypto.randomUUID(),
      });
    }

    return new Response(
      JSON.stringify({
        response: tutorResponse,
        questionsAsked,
        questionsRemaining: 3 - questionsAsked,
        conversationHistory: updatedHistory,
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Demo tutor error:', error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : 'Unknown error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});

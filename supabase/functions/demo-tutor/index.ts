import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { question, sessionId } = await req.json();

    if (!question || !sessionId) {
      return new Response(
        JSON.stringify({ error: 'Question and sessionId are required' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const LOVABLE_API_KEY = Deno.env.get('LOVABLE_API_KEY');
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

    if (!LOVABLE_API_KEY) {
      throw new Error('LOVABLE_API_KEY not configured');
    }

    // Initialize Supabase client
    const supabase = createClient(supabaseUrl, supabaseKey);

    // Track demo session
    const { data: sessionData } = await supabase
      .from('demo_sessions')
      .select('*')
      .eq('session_id', sessionId)
      .maybeSingle();

    const questionsAsked = sessionData ? sessionData.questions_asked + 1 : 1;

    // Check if limit reached
    if (questionsAsked > 3) {
      return new Response(
        JSON.stringify({ 
          error: 'Demo limit reached',
          message: 'Sign up to continue learning with unlimited questions!',
          limitReached: true 
        }),
        { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Update or create demo session
    if (sessionData) {
      await supabase
        .from('demo_sessions')
        .update({
          questions_asked: questionsAsked,
          last_activity_at: new Date().toISOString(),
        })
        .eq('session_id', sessionId);
    } else {
      await supabase.from('demo_sessions').insert({
        session_id: sessionId,
        questions_asked: 1,
      });
    }

    // Call Lovable AI
    const aiResponse = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${LOVABLE_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'google/gemini-2.5-flash',
        messages: [
          {
            role: 'system',
            content: `You are a friendly AI tutor in DEMO MODE. Keep your responses:
- Concise (2-3 paragraphs maximum)
- Educational and encouraging
- Easy to understand
- Include one simple example

Since this is a demo, be extra engaging to show the value of the full tutoring experience!`
          },
          {
            role: 'user',
            content: question
          }
        ],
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

    return new Response(
      JSON.stringify({
        response: tutorResponse,
        questionsAsked,
        questionsRemaining: 3 - questionsAsked,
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

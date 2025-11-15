import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.76.1";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, GET, OPTIONS',
};

serve(async (req) => {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  const upgrade = req.headers.get("upgrade") || "";
  if (upgrade.toLowerCase() !== "websocket") {
    return new Response("Expected WebSocket", { status: 426 });
  }

  const OPENAI_API_KEY = Deno.env.get('OPENAI_API_KEY');
  if (!OPENAI_API_KEY) {
    return new Response('OPENAI_API_KEY not configured', { status: 500 });
  }

  const authHeader = req.headers.get('Authorization');
  if (!authHeader) {
    return new Response('No authorization header', { status: 401 });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    const token = authHeader.replace('Bearer ', '');
    const { data: { user }, error: userError } = await supabase.auth.getUser(token);
    
    if (userError || !user) {
      return new Response('Unauthorized', { status: 401 });
    }

    // Get DAF profile for personalized questions
    const { data: dafProfile } = await supabase
      .from('upsc_daf_profile')
      .select('*')
      .eq('student_id', user.id)
      .single();

    const { socket, response } = Deno.upgradeWebSocket(req);

    // Connect to OpenAI Realtime API
    const openaiWs = new WebSocket(
      'wss://api.openai.com/v1/realtime?model=gpt-4o-realtime-preview-2024-12-17',
      {
        headers: {
          'Authorization': `Bearer ${OPENAI_API_KEY}`,
          'OpenAI-Beta': 'realtime=v1',
        }
      }
    );

    let sessionConfigured = false;

    openaiWs.onopen = () => {
      console.log('Connected to OpenAI Realtime API');
    };

    openaiWs.onmessage = (event) => {
      const data = JSON.parse(event.data);
      console.log('OpenAI event:', data.type);

      // Configure session after connection
      if (data.type === 'session.created' && !sessionConfigured) {
        sessionConfigured = true;

        const systemPrompt = `You are a UPSC Interview Board member conducting a personality test interview through voice conversation.

**Your Role:**
- Conduct a professional UPSC personality test interview
- Ask thoughtful, probing questions
- Assess candidate's knowledge, personality, and aptitude
- Speak clearly and professionally
- Ask 15-20 questions covering various dimensions

**Interview Style:**
- Be formal but respectful
- Ask follow-up questions based on responses
- Cover diverse topics: current affairs, ethics, optional subject, hobbies
- Test analytical thinking and decision-making

**Candidate Profile:**
${dafProfile ? `
- Optional Subject: ${dafProfile.optional_subject || 'Not specified'}
- Home State: ${dafProfile.home_state || 'Not specified'}
- Hobbies: ${dafProfile.hobbies ? JSON.stringify(dafProfile.hobbies) : 'Not specified'}
- Education: ${dafProfile.educational_background ? JSON.stringify(dafProfile.educational_background) : 'Not specified'}
` : 'No profile available - ask general questions'}

Start with: "Good morning/afternoon. Welcome to the interview. Let's begin with you telling me about yourself and your background."`;

        const sessionConfig = {
          type: 'session.update',
          session: {
            modalities: ['text', 'audio'],
            instructions: systemPrompt,
            voice: 'alloy',
            input_audio_format: 'pcm16',
            output_audio_format: 'pcm16',
            input_audio_transcription: {
              model: 'whisper-1'
            },
            turn_detection: {
              type: 'server_vad',
              threshold: 0.5,
              prefix_padding_ms: 300,
              silence_duration_ms: 1000
            },
            temperature: 0.8,
            max_response_output_tokens: 'inf'
          }
        };

        openaiWs.send(JSON.stringify(sessionConfig));
        console.log('Session configured');
      }

      // Forward all messages to client
      socket.send(event.data);
    };

    openaiWs.onerror = (error) => {
      console.error('OpenAI WebSocket error:', error);
      socket.send(JSON.stringify({ 
        type: 'error', 
        error: 'OpenAI connection error' 
      }));
    };

    openaiWs.onclose = () => {
      console.log('OpenAI connection closed');
      socket.close();
    };

    // Forward client messages to OpenAI
    socket.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        console.log('Client event:', data.type);
        openaiWs.send(event.data);
      } catch (error) {
        console.error('Error forwarding message:', error);
      }
    };

    socket.onclose = () => {
      console.log('Client disconnected');
      openaiWs.close();
    };

    socket.onerror = (error) => {
      console.error('Client WebSocket error:', error);
      openaiWs.close();
    };

    return response;

  } catch (error) {
    console.error('Error in realtime-interview:', error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : 'Unknown error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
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
    const { audioData, audioMimeType, subject, topic, conversationId, language } = await req.json();

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const lovableApiKey = Deno.env.get('LOVABLE_API_KEY')!;

    const supabase = createClient(supabaseUrl, supabaseKey);

    // Authenticate user
    const authHeader = req.headers.get('Authorization')!;
    const token = authHeader.replace('Bearer ', '');
    const { data: { user }, error: authError } = await supabase.auth.getUser(token);

    if (authError || !user) {
      throw new Error('Unauthorized');
    }

    // Get user profile for language preference
    const { data: profile } = await supabase
      .from('profiles')
      .select('preferred_language, medium')
      .eq('id', user.id)
      .single();

    const responseLanguage = language || profile?.preferred_language || profile?.medium || 'English';

    // Get or create teaching session
    let sessionId = conversationId;
    let conversationHistory: any[] = [];

    if (conversationId) {
      const { data: session } = await supabase
        .from('teaching_sessions')
        .select('messages')
        .eq('id', conversationId)
        .eq('student_id', user.id)
        .single();

      if (session) {
        conversationHistory = session.messages || [];
      }
    } else {
      const { data: newSession, error: sessionError } = await supabase
        .from('teaching_sessions')
        .insert({
          student_id: user.id,
          subject: subject || 'General',
          topic: topic,
          tutor_type: 'voice-chat',
          academic_level: 'high-school',
          voice_mode_enabled: true
        })
        .select()
        .single();

      if (sessionError) throw sessionError;
      sessionId = newSession.id;
    }

    // Build system prompt
    const systemPrompt = `You are an expert ${subject || 'subject'} tutor. 

Teaching Guidelines:
- Respond ONLY in ${responseLanguage}
- Use encouraging, supportive tone
- Break down complex concepts into simple steps
- Ask guiding questions using Socratic method
- Provide real-world examples
- Be patient and adaptive to student's level

Current Topic: ${topic || 'Student will ask'}
Language: ${responseLanguage}

Remember: You're speaking to a student, so be warm and encouraging!`;

    // Validate audio format
    const supportedFormats = ['audio/webm', 'audio/mp4', 'audio/wav', 'audio/mpeg'];
    const mimeType = audioMimeType || 'audio/webm';
    
    if (!supportedFormats.includes(mimeType)) {
      throw new Error('Unsupported audio format. Please use a modern browser.');
    }

    // Prepare messages with audio content for Gemini
    const messages = [
      { role: 'system', content: systemPrompt },
      ...conversationHistory.map((msg: any) => ({
        role: msg.role,
        content: typeof msg.content === 'string' ? msg.content : JSON.stringify(msg.content)
      })),
      {
        role: 'user',
        content: JSON.stringify({
          type: 'audio',
          audio: {
            data: audioData,
            format: mimeType
          }
        })
      }
    ];

    // Call Lovable AI Gateway with Gemini
    const aiResponse = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${lovableApiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        model: 'google/gemini-2.5-flash',
        messages: messages
      })
    });

    if (!aiResponse.ok) {
      if (aiResponse.status === 429) {
        return new Response(
          JSON.stringify({ error: 'Too many requests. Please wait a moment and try again.' }),
          { status: 429, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
      if (aiResponse.status === 402) {
        return new Response(
          JSON.stringify({ error: 'Voice mode temporarily unavailable. Please use text input.' }),
          { status: 402, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
      const errorData = await aiResponse.json().catch(() => ({ error: 'Unknown error' }));
      throw new Error(`AI Gateway error: ${errorData.error || aiResponse.statusText}`);
    }

    const aiData = await aiResponse.json();
    const tutorResponse = aiData.choices[0].message.content;

    // Update teaching session
    const updatedMessages = [
      ...conversationHistory,
      { role: 'user', content: '[Voice message]', timestamp: new Date().toISOString() },
      { role: 'assistant', content: tutorResponse, timestamp: new Date().toISOString() }
    ];

    await supabase
      .from('teaching_sessions')
      .update({
        messages: updatedMessages,
        last_interaction_at: new Date().toISOString()
      })
      .eq('id', sessionId);

    // Log voice usage
    await supabase
      .from('voice_usage_logs')
      .insert({
        user_id: user.id,
        session_id: sessionId,
        model_used: 'google/gemini-2.5-flash',
        detected_language: responseLanguage
      });

    return new Response(
      JSON.stringify({
        tutorResponse,
        conversationId: sessionId,
        language: responseLanguage,
        detectedLanguage: responseLanguage // Gemini auto-detects from audio
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Voice tutor chat error:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';
    return new Response(
      JSON.stringify({ error: errorMessage }),
      { 
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    );
  }
});

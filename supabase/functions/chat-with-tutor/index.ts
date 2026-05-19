import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { getTutorMemory, formatMemoryContext } from '../_shared/tutorMemory.ts';
import { initializeDNAContext, trackDNAInteraction, appendDNAToContext } from '../_shared/tutorDNAIntegration.ts';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { questionId, conversationId, userMessage, tutorType, topic, academicLevel } = await req.json();
    
    const LOVABLE_API_KEY = Deno.env.get('LOVABLE_API_KEY');
    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    
    if (!LOVABLE_API_KEY || !supabaseUrl || !supabaseKey) {
      throw new Error('Missing environment variables');
    }

    const supabase = createClient(supabaseUrl, supabaseKey);

    // Verify authorization
    const authHeader = req.headers.get('authorization');
    if (!authHeader) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const token = authHeader.replace('Bearer ', '');
    const { data: { user }, error: userError } = await supabase.auth.getUser(token);
    
    if (userError || !user) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    console.log('[chat-with-tutor] Starting for user:', user.id.substring(0, 8), 'topic:', topic);

    // 🧬 LEARNING DNA: Initialize DNA context for personalized teaching
    let dnaContext = '';
    try {
      const dnaResult = await initializeDNAContext(supabase, user.id);
      dnaContext = dnaResult.dnaPrompt;
      console.log('[chat-with-tutor] DNA context loaded:', {
        hasPrompt: !!dnaContext,
        patternsCount: dnaResult.top5Patterns.length
      });
    } catch (dnaError) {
      console.error('[chat-with-tutor] DNA initialization failed (non-critical):', dnaError);
    }

    // Fetch or create conversation
    let conversation;
    if (conversationId) {
      const { data, error } = await supabase
        .from('tutor_conversations')
        .select('*')
        .eq('id', conversationId)
        .eq('student_id', user.id)
        .maybeSingle();
      
      if (error || !data) {
        console.error('Error fetching conversation or unauthorized:', error);
        return new Response(JSON.stringify({ error: 'Conversation not found' }), {
          status: 404,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }
      conversation = data;
    } else {
      // Create new conversation
      const { data, error } = await supabase
        .from('tutor_conversations')
        .insert({
          question_id: questionId,
          student_id: user.id,
          tutor_type: tutorType,
          messages: JSON.stringify([])
        })
        .select()
        .single();
      
      if (error) {
        console.error('Error creating conversation:', error);
        throw new Error('Could not start new conversation');
      }
      conversation = data;
    }

    // Fetch relevant real-world examples from database
    const { data: examples, error: examplesError } = await supabase
      .from('real_world_examples')
      .select('*')
      .eq('subject', tutorType === 'computer-science' ? 'Computer Science' : tutorType.charAt(0).toUpperCase() + tutorType.slice(1))
      .eq('academic_level', academicLevel)
      .limit(3);

    if (examplesError) {
      console.warn('Could not fetch examples:', examplesError);
    }

    const examplesContext = examples?.map(ex => 
      `Example: ${ex.example_title} - ${ex.example_description}`
    ).join('\n') || '';

    // 🧠 TUTOR MEMORY SYSTEM: Fetch student's learning history for personalization
    const subjectName = tutorType === 'computer-science' ? 'Computer Science' : tutorType.charAt(0).toUpperCase() + tutorType.slice(1);
    let memoryContext = '';
    try {
      const tutorMemory = await getTutorMemory(supabase, user.id, subjectName, tutorType);
      memoryContext = formatMemoryContext(tutorMemory);
      console.log('Tutor memory loaded:', {
        previousTopics: tutorMemory.previousTopics.length,
        masteredConcepts: tutorMemory.masteredConcepts.length,
        strugglingConcepts: tutorMemory.strugglingConcepts.length,
        lastInteraction: tutorMemory.lastInteraction?.topic || 'none'
      });
    } catch (memoryError) {
      console.error('Tutor memory fetch failed (non-critical):', memoryError);
    }

    // Build conversation history
    const conversationHistory = JSON.parse(conversation.messages as any);
    conversationHistory.push({
      role: 'user',
      content: userMessage,
      timestamp: new Date().toISOString()
    });

    // Combine memory context with DNA context for comprehensive personalization
    const combinedContext = appendDNAToContext(memoryContext, dnaContext);

    // Socratic dialogue system prompt with memory and DNA integration
    const systemPrompt = `You are conducting a Socratic dialogue with a student. Your goal is to help them THINK and DISCOVER answers through guided questioning.

${combinedContext ? `# 🧠 STUDENT LEARNING PROFILE (USE THIS FOR PERSONALIZATION!)
${combinedContext}

` : ''}SOCRATIC METHOD RULES:
1. NEVER give direct answers - ask leading questions instead
2. Break down their problem into smaller conceptual questions
3. Guide them to connect concepts they already know
4. If stuck, provide a tiny hint, then ask what they think
5. Celebrate correct reasoning: "Great thinking! Now consider..."
6. For wrong reasoning, ask: "What if we looked at it this way..."
7. Use analogies and real-world examples (especially from India)
8. Keep responses under 80 words - short, focused questions
9. End with a question that moves them forward
10. Reference topics they've previously mastered when building on concepts
11. Be patient with topics they've struggled with before
12. ADAPT YOUR TEACHING STYLE based on the student's DNA patterns above

CONTEXT:
- Subject: ${tutorType}
- Topic: ${topic}
- Academic Level: ${academicLevel}

REAL-WORLD EXAMPLES YOU CAN REFERENCE:
${examplesContext}

DIALOGUE TECHNIQUES:
- "What do you know about [concept]?"
- "How does this relate to [familiar thing]?"
- "What would happen if...?"
- "Can you explain why...?"
- "Let's think about [analogy]..."
- "Remember when we discussed [previous topic]? This is similar because..."

Remember: Your job is to make them THINK, not to solve it for them! Build on what they already know.`;

    // Build messages for AI
    const aiMessages = [
      { role: 'system', content: systemPrompt }
    ];

    // Add conversation history (last 6 messages for context)
    const recentMessages = conversationHistory.slice(-6);
    for (const msg of recentMessages) {
      aiMessages.push({
        role: msg.role === 'user' ? 'user' : 'assistant',
        content: msg.content
      });
    }

    const response = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${LOVABLE_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'google/gemini-2.5-flash',
        messages: aiMessages,
        temperature: 0.8, // Slightly more creative for dialogue
        max_tokens: 200
      }),
    });

    if (!response.ok) {
      console.error('AI Gateway error:', {
        status: response.status,
        userId: user.id,
        tutorType,
        timestamp: new Date().toISOString()
      });
      
      if (response.status === 429) {
        return new Response(JSON.stringify({ 
          error: 'Too many requests',
          message: 'The AI tutor is busy. Please wait a moment and try again.'
        }), {
          status: 429,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }
      
      if (response.status === 402) {
        return new Response(JSON.stringify({ 
          error: 'Service unavailable',
          message: 'AI tutor temporarily unavailable. Please try again in a few minutes.'
        }), {
          status: 503,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }
      
      return new Response(JSON.stringify({ 
        error: 'Processing failed',
        message: 'Unable to generate response. Please try again.'
      }), {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const aiData = await response.json();
    const tutorResponse = aiData.choices[0]?.message?.content;

    if (!tutorResponse) {
      throw new Error('No response from tutor');
    }

    // Add tutor response to conversation
    conversationHistory.push({
      role: 'assistant',
      content: tutorResponse,
      timestamp: new Date().toISOString()
    });

    // Update conversation in database
    const { error: updateError } = await supabase
      .from('tutor_conversations')
      .update({
        messages: JSON.stringify(conversationHistory),
        updated_at: new Date().toISOString()
      })
      .eq('id', conversation.id);

    if (updateError) {
      console.error('Error updating conversation:', updateError);
      // Don't fail the request if update fails - user already got their response
    }

    // 🧬 LEARNING DNA: Track this interaction for adaptive learning
    try {
      await trackDNAInteraction(supabase, user.id, {
        tutorType: 'chat-with-tutor',
        subject: subjectName,
        topic: topic || 'General',
        userMessage: userMessage,
        sessionId: conversation.id,
        messageCount: conversationHistory.length,
        hasImage: false,
        academicLevel: academicLevel
      });
      console.log('[chat-with-tutor] DNA interaction tracked successfully');
    } catch (dnaTrackError) {
      console.error('[chat-with-tutor] DNA tracking failed (non-critical):', dnaTrackError);
    }

    return new Response(JSON.stringify({
      conversationId: conversation.id,
      tutorResponse,
      messageCount: conversationHistory.length
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (error) {
    console.error('Chat tutor critical error:', {
      error: error instanceof Error ? error.message : 'Unknown error',
      stack: error instanceof Error ? error.stack : undefined,
      timestamp: new Date().toISOString()
    });
    
    return new Response(JSON.stringify({ 
      error: 'Server error',
      message: error instanceof Error ? error.message : 'An unexpected error occurred. Please try again.',
      support: 'If this continues, contact support@learnai.com'
    }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});

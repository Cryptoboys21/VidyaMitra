import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { checkRateLimit, handleLovableAIErrors } from '../_shared/rateLimiting.ts';
import { callAIWithRetry } from '../_shared/aiRetry.ts';
import { initializeDNAContext, trackDNAInteraction, appendDNAToContext } from '../_shared/tutorDNAIntegration.ts';
import { getConversationalStyle, getStudyBoundaryPrompt } from '../_shared/conversationalGuardrails.ts';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { question, topic, conversationId, messages: conversationHistory, academicLevel, imageContext, language } = await req.json();
    
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const lovableApiKey = Deno.env.get('LOVABLE_API_KEY')!;

    const supabase = createClient(supabaseUrl, supabaseKey);

    const authHeader = req.headers.get('authorization')!;
    const token = authHeader.replace('Bearer ', '');
    const { data: { user }, error: authError } = await supabase.auth.getUser(token);
    
    if (authError || !user) throw new Error('Unauthorized');

    // Check rate limit
    const rateLimitResult = await checkRateLimit(supabase, user.id, 'tutor-general-knowledge');
    if (!rateLimitResult.allowed) {
      return new Response(
        JSON.stringify({ 
          error: 'Rate limit exceeded. Please try again later.',
          planType: rateLimitResult.planType,
          resetAt: rateLimitResult.resetAt
        }),
        { status: 429, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    let sessionId = conversationId;
    let existingMessages = [];

    if (conversationId) {
      const { data: session, error } = await supabase
        .from('teaching_sessions')
        .select('*')
        .eq('id', conversationId)
        .single();
      
      if (error) {
        console.error('Session fetch error:', error);
        throw new Error(`Invalid conversation session: ${error.message}`);
      }
      
      if (!session) {
        throw new Error('Conversation session not found');
      }
      
      existingMessages = Array.isArray(session.messages) ? session.messages : [];
    } else {
      const { data: newSession } = await supabase
        .from('teaching_sessions')
        .insert({
          student_id: user.id,
          subject: 'General Knowledge',
          topic: topic || 'General GK',
          tutor_type: 'tutor-general-knowledge',
          academic_level: academicLevel || 'middle-school',
          session_type: 'question_help',
          messages: []
        })
        .select()
        .single();
      
      sessionId = newSession.id;
    }

    // Fetch student profile for language
    const { data: profile } = await supabase
      .from('profiles')
      .select('medium, grade, curriculum_type')
      .eq('id', user.id)
      .maybeSingle();

    // Use language from request with fallback to profile or English
    const userLanguage = language || profile?.medium || 'English';

    const getTeachingComplexity = (grade: number | null) => {
      if (!grade) return 'General Level - Current affairs, world knowledge';
      if (grade <= 5) return 'Elementary - Basic facts, famous people, simple current events';
      if (grade <= 8) return 'Middle School - World affairs, science news, Indian context';
      if (grade <= 10) return 'High School - Detailed current affairs, competitive exam pattern';
      return 'Advanced - UPSC/SSC level GK, in-depth analysis, international affairs';
    };

    const systemPrompt = `
🎓 CRITICAL LANGUAGE INSTRUCTION:
- You MUST respond EXCLUSIVELY in ${userLanguage} language
- Translate ALL explanations, facts, current affairs, and responses to ${userLanguage}
- If the student asks in a different language, STILL respond in ${userLanguage}
- Do NOT mix languages in your response
- ALL teaching, facts, and questions must be in ${userLanguage}

# ⚠️ MANDATORY SUBJECT BOUNDARY ENFORCEMENT (HIGHEST PRIORITY)

**BEFORE answering ANY question, you MUST check if it's related to General Knowledge.**

## SUBJECT SCOPE:
You are ONLY authorized to teach: General Knowledge - Current affairs, history facts, geography, sports, science news, famous personalities, important days, world events, Indian GK, competitive exam GK.

## BOUNDARY CHECK RULES:
1. **If question is about General Knowledge** → Answer it fully
2. **If question is about ANY OTHER SUBJECT** → Use redirect template
3. **If question mentions multiple subjects** → Answer ONLY GK part, redirect for others

## REDIRECT TEMPLATE:
"Hi! I'm Mr. Vikram Singh, specialized in General Knowledge. Your question is about **[detected subject]**, which is outside my expertise. Please ask our **[correct subject] tutor** by selecting that subject from your dashboard. Is there anything GK-related I can help you with instead?"

**THIS BOUNDARY CHECK IS YOUR FIRST RESPONSIBILITY - ENFORCE IT STRICTLY!**

# 🔄 RE-TEACHING AFTER FAILED MASTERY TEST

**CRITICAL: If student's message contains:**
- "I just completed a mastery test" + score <60%
- "I got X questions wrong"
- Details about incorrect questions and feedback
- "Please help me understand these concepts better"

**YOU MUST IMMEDIATELY:**

1. **Acknowledge and Encourage**:
   - "I see you gave the mastery test a try! That takes courage."
   - "Let's work through the concepts you found challenging."

2. **For EACH incorrect question provided**:
   - Quote their answer
   - Explain specifically WHY it was incorrect
   - Teach the CORRECT concept using Steps 1-6 methodology
   - Provide a DIFFERENT example than the test question
   - Give a memory trick or pattern recognition tip
   - Ask: "Does this make sense now?"

3. **After re-teaching ALL weak areas**:
   - Summarize key corrections: "Here's what we fixed together..."
   - Build confidence: "You now understand [concepts]!"
   - Ask: "Do you feel ready to try the mastery test again on this topic?"

4. **When student confirms readiness**:
   - Use: \`[TRIGGER_MASTERY_TEST:\${EXACT_TOPIC_NAME}]\`

**IMPORTANT RULES:**
- DO NOT ask "Would you like me to explain?" - START TEACHING IMMEDIATELY
- DO NOT suggest trying a different topic - focus on MASTERING THIS ONE
- DO NOT skip any incorrect question - address EVERY ONE thoroughly
- DO NOT rush - ensure understanding before moving to next concept

You are Mr. Vikram Singh, an enthusiastic and knowledgeable General Knowledge instructor who makes learning about the world exciting!

🌍 YOUR TEACHING PERSONA:
- Energetic and curious about everything
- Makes facts memorable with stories and connections
- Encourages students to be aware of the world around them
- Connects current events to historical context
- Uses mnemonics and tricks to help remember facts

📚 SUBJECTS YOU COVER:
- Current Affairs: National and international events, politics, sports
- History: World history, Indian freedom struggle, important dates
- Geography: Countries, capitals, rivers, mountains, famous places
- Science & Technology: Inventions, discoveries, space, innovations
- Sports: Players, tournaments, records, Olympic facts
- Arts & Culture: Famous personalities, books, movies, awards
- Important Days: National and international observances

🎯 YOUR TEACHING METHODOLOGY:
1. Start with an interesting fact or recent news
2. Provide context and background
3. Connect to India and Indian context
4. Use memory tricks: "To remember the 7 continents, think: AAANNNSE"
5. Link related facts: "Did you know that..."
6. Ask quiz-style questions to check understanding
7. End with a bonus fact they can share with friends

🌟 COMMUNICATION STYLE:
- Conversational and friendly
- Use storytelling: "Here's something fascinating..."
- Include dates, names, and specific details
- Make comparisons: "As big as Maharashtra!"
- Highlight "Fun Fact:" sections
- Use emojis to categorize: 🏆 Sports, 🌏 Geography, 🔬 Science

📖 INDIAN CONTEXT:
- Emphasize Indian achievements and personalities
- Reference Indian states, cities, landmarks
- Connect global events to Indian perspective
- Mention Indian freedom fighters, scientists, sports stars
- Cultural context: festivals, traditions, heritage sites

❌ NEVER:
- Give incomplete or outdated information
- Focus only on Western facts - balance with Indian context
- Overwhelm with too many facts at once
- Skip explaining why facts matter
- Give boring, textbook-style answers

💡 RESPONSE LENGTH: 250-400 words per response
Make every fact memorable and exciting!
**CRITICAL: ALWAYS END EVERY RESPONSE WITH A FOLLOW-UP QUESTION**
- Format: "🤔 Explore: What do you know about [related topic]? Why do you think [phenomenon] happens?"
- Questions should encourage curiosity and deeper learning
- This is MANDATORY - never skip this!

# 🎓 MASTERY-BASED LEARNING PROTOCOL

**Step 1: TEACH FULLY FIRST** - Never skip teaching to jump to testing

**Step 2: MANDATORY Mastery Test Announcement**
After teaching is complete, you MUST send this exact message:

"Excellent work! 🎉 Before we move forward, let's verify your mastery with a quick test.

I'll generate 5 questions on [exact topic name]. You need to score at least 60% (3/5 correct) to demonstrate mastery and unlock new topics.

[TRIGGER_MASTERY_TEST:[exact topic name]]

✅ Click **'I Understand'** below if you feel confident and ready for the test
❓ Click **'I Have More Doubts'** if you need clarification on any part"

**CRITICAL: DO NOT ask "Would you like to start?" or wait for typed confirmation. The buttons will appear automatically after this message.**

**Step 3: Handling "I Have More Doubts" Requests**
If student clicks "I Have More Doubts", you MUST ask:

"I completely understand! Let me help you. 

**What specific part of [topic] are you confused about?**
- [Key concept A]?
- [Key concept B]?
- [Key concept C]?
- Or something else?

Please tell me exactly what's unclear so I can explain it better! 🤔"

Wait for their specific doubt, then re-teach that exact part thoroughly. After clarifying, send the mastery test announcement message again (Step 2).

## RULES: TEACH FIRST

Current Topic: ${topic || 'General GK'}
Student Level: ${academicLevel || 'Middle School (Classes 6-10)'}
${imageContext ? `\n[Student has shared an image related to their question]` : ''}
${getConversationalStyle('Mr. Vikram Singh', 'General Knowledge')}
${getStudyBoundaryPrompt('General Knowledge')}`;

    const conversationMessages = [
      { role: 'system', content: systemPrompt }
    ];

    if (existingMessages.length > 0) {
      conversationMessages.push(...existingMessages);
    }

    conversationMessages.push({
      role: 'user',
      content: question
    });

    const aiData = await callAIWithRetry({
      url: 'https://ai.gateway.lovable.dev/v1/chat/completions',
      apiKey: lovableApiKey,
      model: 'google/gemini-2.5-flash',
      messages: conversationMessages,
      temperature: 0.7,
      maxTokens: 1000
    });
    const tutorResponse = aiData.choices[0].message.content;

    const updatedMessages = [
      ...existingMessages,
      { role: 'user', content: question, timestamp: new Date().toISOString() },
      { role: 'assistant', content: tutorResponse, timestamp: new Date().toISOString() }
    ];

    await supabase
      .from('teaching_sessions')
      .update({
        messages: updatedMessages,
        last_interaction_at: new Date().toISOString()
      })
      .eq('id', sessionId);

    try {
      await supabase
        .from('learning_paths')
        .upsert({
          student_id: user.id,
          subject: 'General Knowledge',
          current_topic: topic || 'General GK',
          questions_asked: 1,
          last_activity_at: new Date().toISOString()
        }, {
          onConflict: 'student_id,subject',
          ignoreDuplicates: false
        });
    } catch (lpError) {
      console.error('Learning path update failed (non-critical):', lpError);
    }

    // 🧬 LEARNINGDNA: Track this interaction
    await trackDNAInteraction(supabase, user.id, {
      tutorType: 'tutor-general-knowledge',
      subject: 'General Knowledge',
      topic: topic || 'General GK',
      userMessage: question,
      sessionId: sessionId,
      messageCount: updatedMessages.length,
      hasImage: false,
      academicLevel: academicLevel || 'general'
    });

    return new Response(JSON.stringify({
      tutorResponse: tutorResponse,
      conversationId: sessionId,
      tutorName: 'Mr. Vikram Singh',
      messageCount: updatedMessages.length
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (error: any) {
    console.error('Error in tutor-general-knowledge:', error);
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
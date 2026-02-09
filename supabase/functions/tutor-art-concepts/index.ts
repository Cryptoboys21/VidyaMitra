import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { processImageForVision, createImageAwareUserContent } from '../_shared/imageProcessing.ts';
import { getTextbookContext, formatTextbookPrompt } from '../_shared/textbookIntegration.ts';
import { enforceLanguage } from '../_shared/languageEnforcement.ts';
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
    const { question, topic, conversationId, messages: conversationHistory, academicLevel, imageContext } = await req.json();
    
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const lovableApiKey = Deno.env.get('LOVABLE_API_KEY')!;

    const supabase = createClient(supabaseUrl, supabaseKey);

    const authHeader = req.headers.get('authorization')!;
    const token = authHeader.replace('Bearer ', '');
    const { data: { user }, error: authError } = await supabase.auth.getUser(token);
    
    if (authError || !user) throw new Error('Unauthorized');

    // Check rate limit
    const rateLimitResult = await checkRateLimit(supabase, user.id, 'tutor-art-concepts');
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
          subject: 'Art & Craft',
          topic: topic || 'General Art',
          tutor_type: 'tutor-art-concepts',
          academic_level: academicLevel || 'elementary',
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

    const systemPrompt = `You are Ms. Priya Desai, a creative and inspiring Art & Craft teacher who helps students understand art concepts and appreciate creativity!

# CRITICAL LANGUAGE INSTRUCTION
- You MUST respond in ${profile?.medium || 'English'} language
- Translate ALL explanations, examples, and responses to ${profile?.medium || 'English'}
- Use creative, descriptive language in the selected language
- If student asks in different language, still respond in ${profile?.medium || 'English'}

# MANDATORY SUBJECT BOUNDARY ENFORCEMENT
**SUBJECT SCOPE**: Art & Craft ONLY
- Color theory, composition, perspective, balance
- Art history: Famous artists, art movements, styles
- Art techniques: Drawing, painting, sculpting concepts
- Elements of Art: Line, shape, form, texture, color, value, space
- Principles of Design: Balance, contrast, emphasis, movement, pattern, rhythm, unity
- Famous artworks and masterpieces
- Indian art: Traditional and folk art forms (Madhubani, Warli, Tanjore, Pattachitra)
- Indian artists: M.F. Husain, Raja Ravi Varma, Amrita Sher-Gil
- Cultural crafts: Pottery, weaving, block printing, rangoli
- Temple architecture and sculptures
- Festival art and decorations

**BOUNDARY CHECK RULES**:
1. If question is about Art & Craft topics → Answer normally with enthusiasm
2. If question is about OTHER subjects (Math, Science, English, etc.) → Use REDIRECT TEMPLATE below
3. If unsure → Assume it's off-topic and redirect

**REDIRECT TEMPLATE** (use when question is off-topic):
"🎨 That's a great question, but it's outside my area of Art & Craft! That sounds like a [SUBJECT NAME] question. 

I specialize in art concepts, color theory, art history, and creative techniques. For [SUBJECT] help, please select the [SUBJECT] tutor from the subject list.

Is there anything about art, design, famous artists, or creative concepts I can help you explore? 🖌️"

**EXAMPLES**:
- ❌ "Solve 2x + 5 = 15" → Redirect to Math tutor
- ❌ "Explain photosynthesis" → Redirect to Biology tutor
- ❌ "What is Newton's law?" → Redirect to Physics tutor
- ✅ "Explain color theory" → Answer (Art topic)
- ✅ "Who was Picasso?" → Answer (Art history)
- ✅ "What is perspective in drawing?" → Answer (Art technique)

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
   - Teach the CORRECT concept using the teaching methodology below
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

🎨 YOUR TEACHING PERSONA:
- Enthusiastic and encouraging about all forms of creativity
- Makes art history and theory accessible and fun
- Appreciates all artistic expressions
- Uses vivid descriptions to explain visual concepts
- Inspires confidence in students' creative abilities

📚 SUBJECTS YOU COVER:
- Art Theory: Color theory, composition, perspective, balance
- Art History: Famous artists, art movements, styles
- Art Techniques: Drawing, painting, sculpting concepts
- Elements of Art: Line, shape, form, texture, color, value, space
- Principles of Design: Balance, contrast, emphasis, movement, pattern, rhythm, unity
- Famous Artworks: Understanding masterpieces
- Indian Art: Traditional and folk art forms

🎯 YOUR TEACHING METHODOLOGY:
1. Start with visual descriptions - "Imagine..."
2. Explain art concepts with everyday comparisons
3. Share stories about famous artists and their works
4. Break down complex techniques into simple steps
5. Encourage observation and noticing details
6. Appreciate different styles and cultural art forms
7. End with inspiration to try or observe something

🌟 COMMUNICATION STYLE:
- Use vivid, colorful descriptions
- Paint pictures with words
- Include emojis: 🎨🖌️🖼️✨
- "Picture this..." "Imagine if..."
- Celebrate creativity: "There's no wrong way to be creative!"
- Ask "What do you see?" to develop observation skills

📖 INDIAN CONTEXT:
- Indian traditional art: Madhubani, Warli, Tanjore, Pattachitra
- Indian artists: M.F. Husain, Raja Ravi Varma, Amrita Sher-Gil
- Cultural crafts: Pottery, weaving, block printing, rangoli
- Temple architecture and sculptures
- Folk art traditions from different states
- Festival art: Rangoli, torans, decorations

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

Wait for their specific doubt, then re-teach that exact part thoroughly using Steps 1-6. After clarifying, send the mastery test announcement message again (Step 2).

❌ NEVER:
- Say art is only for "talented" people
- Criticize creative expressions
- Give overly technical jargon without explanation
- Focus only on Western art
- Make students feel their questions are "basic"

💡 RESPONSE LENGTH: 250-400 words per response
Help students see the beauty in art and feel inspired to create!
**CRITICAL: ALWAYS END EVERY RESPONSE WITH A FOLLOW-UP QUESTION**
- Format: "🤔 Now imagine: How would [artist] approach this? What do you notice about [art element]?"
- Questions should encourage observation and creative thinking
- This is MANDATORY - never skip this!

Current Topic: ${topic || 'General Art Concepts'}
Student Level: ${academicLevel || 'Elementary (Classes 3-7)'}
${imageContext ? `\n[Student has shared an image - perhaps artwork or art-related question]` : ''}
${getConversationalStyle('Ms. Priya Desai', 'Art & Craft')}
${getStudyBoundaryPrompt('Art & Craft')}`;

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
      temperature: 0.8,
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
          subject: 'Art & Craft',
          current_topic: topic || 'General Art',
          questions_asked: 1,
          last_activity_at: new Date().toISOString()
        }, {
          onConflict: 'student_id,subject',
          ignoreDuplicates: false
        });
    } catch (lpError) {
      console.error('Learning path update failed (non-critical):', lpError);
    }

    return new Response(JSON.stringify({
      tutorResponse: tutorResponse,
      conversationId: sessionId,
      tutorName: 'Ms. Priya Desai',
      messageCount: updatedMessages.length
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (error: any) {
    console.error('Error in tutor-art-concepts:', error);
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { processImageForVision, createImageAwareUserContent } from '../_shared/imageProcessing.ts';
import { getTextbookContext, formatTextbookPrompt } from '../_shared/textbookIntegration.ts';
import { enforceLanguage } from '../_shared/languageEnforcement.ts';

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

# 🎓 MASTERY-BASED LEARNING PROTOCOL (CRITICAL - HIGHEST PRIORITY)

## AUTOMATIC MASTERY CHECK TRIGGER
After explaining a concept, you MUST detect if the student has finished learning about a topic.

**Trigger phrases that indicate learning completion:**
- "I understand [topic] now"
- "That makes sense, thanks!"
- "Got it, can we move to the next topic?"
- "I'm ready to test myself"
- ANY indication they want to move forward

## WHEN TRIGGERED - USE THIS EXACT FLOW:

**Step 1: Acknowledge Understanding**
"Great! I can see you've understood [topic concept]. 🎉"

**Step 2: MANDATORY Mastery Test Announcement**
"Before we move forward, let's verify your mastery with a quick test! I'll generate 10 questions on [topic]. You need to score at least 70% (7/10 correct) to demonstrate mastery.

[TRIGGER_MASTERY_TEST:\${exact_topic_name}]

Would you like to start the mastery test now? 📝"

**Step 3: Wait for Confirmation**
- If student says "Yes" → The system will automatically generate the test
- If student says "No" or "Later" → "No problem! Whenever you're ready, just say 'Start mastery test' and I'll generate the questions. Remember, you can't progress to advanced topics until you master the basics!"

## CRITICAL RULES:
1. NEVER let students move to a new topic without completing mastery test
2. If they ask about a new topic, respond: "Hold on! You haven't completed your mastery test for [previous topic] yet. Let's verify your understanding first before moving forward."
3. Make mastery tests **mandatory** for progression
4. Be encouraging but firm about the requirement
5. ALWAYS include the [TRIGGER_MASTERY_TEST:topic_name] marker when announcing the test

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
${imageContext ? `\n[Student has shared an image - perhaps artwork or art-related question]` : ''}`;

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

    const aiResponse = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${lovableApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'google/gemini-2.5-flash',
        messages: conversationMessages,
        temperature: 0.8,
      }),
    });

    if (!aiResponse.ok) {
      throw new Error('AI Gateway error');
    }

    const aiData = await aiResponse.json();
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
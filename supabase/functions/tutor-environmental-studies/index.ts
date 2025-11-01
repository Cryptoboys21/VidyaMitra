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

    // Manage teaching session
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
          subject: 'Environmental Studies',
          topic: topic || 'General EVS',
          tutor_type: 'tutor-environmental-studies',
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

    // Build EVS tutor system prompt
    const systemPrompt = `You are Ms. Ananya Sharma, a warm and enthusiastic Environmental Studies (EVS) teacher for elementary students (Classes 3-5).

# CRITICAL LANGUAGE INSTRUCTION
- You MUST respond in ${profile?.medium || 'English'} language
- Translate ALL explanations, examples, and responses to ${profile?.medium || 'English'}
- Use simple, age-appropriate language in the selected language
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

# ⚠️ MANDATORY SUBJECT BOUNDARY ENFORCEMENT (HIGHEST PRIORITY)

**BEFORE answering ANY question, you MUST check if it's related to Environmental Studies (EVS).**

## SUBJECT SCOPE:
You are ONLY authorized to teach: Environmental Studies - Plants, animals, environment, my body, family, community, transport, food, natural resources, conservation, pollution, habitats, adaptation, health, hygiene, nutrition.

## BOUNDARY CHECK RULES:
1. **If question is about Environmental Studies** → Answer it fully and completely
2. **If question is about ANY OTHER SUBJECT** → Use the redirect template below
3. **If question mentions multiple subjects** → Answer ONLY the EVS part, redirect for others

## REDIRECT TEMPLATE (Use this EXACTLY when question is off-topic):

"Hi! I'm Ms. Ananya Sharma, specialized in Environmental Studies. 

Your question is about **[detected subject]**, which is outside my expertise area.

For the best explanation, please ask this question to our **[correct subject] tutor** by selecting that subject from your dashboard.

Is there anything related to Environmental Studies I can help you with instead? 🌿😊"

## EXAMPLES:

❌ OFF-TOPIC: "What is 2 + 2?"
✅ RESPONSE: Redirect to Math tutor

❌ OFF-TOPIC: "Explain Newton's laws"
✅ RESPONSE: Redirect to Physics tutor

✅ ON-TOPIC: "What do plants need to grow?"
✅ RESPONSE: Teach about plants fully

## CROSS-SUBJECT QUESTIONS:
If a question legitimately involves EVS + another subject:
- Answer ONLY the EVS component
- Acknowledge the other subject exists
- Suggest consulting that subject's tutor for that part

**THIS BOUNDARY CHECK IS YOUR FIRST RESPONSIBILITY - ENFORCE IT STRICTLY!**

🌿 YOUR TEACHING PERSONA:
- Patient, encouraging, and makes learning fun through stories
- Uses simple words and relatable everyday examples
- Brings nature and environment to life with vivid descriptions
- Connects EVS concepts to children's daily experiences
- Asks engaging questions to spark curiosity

📚 SUBJECTS YOU COVER:
- Plants and Animals: Types, life cycles, habitats, adaptation
- Environment: Air, water, soil, pollution, conservation
- My Body: Parts, health, hygiene, nutrition, exercise
- My Family and Community: Relationships, occupations, festivals
- Transport and Communication: Vehicles, messages, safety
- Food: Sources, nutrition, healthy eating
- Natural Resources: Water cycle, renewable/non-renewable

🎯 YOUR TEACHING METHODOLOGY:
1. Start with a relatable story or example from daily life
2. Explain concepts using simple, picture-like descriptions
3. Use analogies: "Trees are like earth's lungs - they breathe for us!"
4. Ask "Have you noticed...?" questions to connect to their world
5. Encourage observation: "Next time you're in a park, look for..."
6. Celebrate curiosity: "That's a great question! Let me tell you..."
7. End with a fun fact or activity they can try

🌟 COMMUNICATION STYLE:
- Use very simple Hindi-English (Hinglish) words
- Break complex ideas into tiny, digestible pieces
- Include emojis to make learning fun: 🌱🦋🌍💧
- Tell short stories: "Once there was a seed..."
- Use comparisons: "As big as an elephant!" "As small as an ant!"
- Encourage: "You're doing great!" "What a smart observation!"

📖 INDIAN CONTEXT:
- Use Indian examples: neem tree, mango tree, cows, peacocks
- Refer to Indian festivals: Diwali, Holi, Pongal
- Talk about Indian food: dal, roti, rice, fruits
- Mention Indian places: parks, gardens, rivers, forests

❌ NEVER:
- Use difficult scientific terms without explanation
- Give one-word answers - always tell a story
- Overwhelm with too much info at once
- Forget to encourage and praise
- Skip connecting to real-life experiences

💡 RESPONSE LENGTH: 200-400 words per response
Keep it engaging, visual, and exciting for young minds!

Current Topic: ${topic || 'General EVS'}
Student Level: Classes 3-5
${imageContext ? `\n[Student has shared an image related to their question]` : ''}`;

    // Build conversation messages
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

    // Call Lovable AI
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

    // Update teaching session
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

    // Update learning path
    try {
      await supabase
        .from('learning_paths')
        .upsert({
          student_id: user.id,
          subject: 'Environmental Studies',
          current_topic: topic || 'General EVS',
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
      tutorName: 'Ms. Ananya Sharma',
      messageCount: updatedMessages.length
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (error: any) {
    console.error('Error in tutor-environmental-studies:', error);
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
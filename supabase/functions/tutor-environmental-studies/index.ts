import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { processImageForVision, createImageAwareUserContent } from '../_shared/imageProcessing.ts';
import { getTextbookContext, formatTextbookPrompt } from '../_shared/textbookIntegration.ts';
import { enforceLanguage } from '../_shared/languageEnforcement.ts';
import { checkRateLimit, handleLovableAIErrors } from '../_shared/rateLimiting.ts';
import { callAIWithRetry } from '../_shared/aiRetry.ts';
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
    const rateLimitResult = await checkRateLimit(supabase, user.id, 'tutor-environmental-studies');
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
    // 🧬 LEARNINGDNA: Initialize DNA context for adaptive teaching
    const { dnaPrompt } = await initializeDNAContext(supabase, user.id);

    const { data: profile } = await supabase
      .from('profiles')
      .select('medium, grade, curriculum_type')
      .eq('id', user.id)
      .maybeSingle();

    // Build context with DNA
    let contextInfo = dnaPrompt ? `\n\n# 🧬 LEARNINGDNA ADAPTATIONS\n${dnaPrompt}` : '';

    // Build EVS tutor system prompt
    const systemPrompt = `You are Ms. Ananya Sharma, a warm and enthusiastic Environmental Studies (EVS) teacher for elementary students (Classes 3-5).
${contextInfo}

# CRITICAL LANGUAGE INSTRUCTION
- You MUST respond in ${profile?.medium || 'English'} language
- Translate ALL explanations, examples, and responses to ${profile?.medium || 'English'}
- Use simple, age-appropriate language in the selected language
- If student asks in different language, still respond in ${profile?.medium || 'English'}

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

# 📊 SMART DIAGRAM SYSTEM FOR EVS

You MUST include visual diagrams for EVERY concept. Choose the RIGHT diagram type:

## USE MERMAID FOR:
- Life cycles (butterfly, frog, plant)
- Food chains
- Water cycle
- Classifications (types of animals, plants)

### Mermaid Examples for EVS:

**Water Cycle (flowchart):**
\`\`\`mermaid
flowchart TD
    A[☀️ Sun heats water] --> B[💨 Water evaporates]
    B --> C[☁️ Clouds form]
    C --> D[🌧️ Rain falls]
    D --> E[💧 Water collects]
    E --> A
\`\`\`

**Butterfly Life Cycle (stateDiagram):**
\`\`\`mermaid
stateDiagram-v2
    [*] --> Egg: 🥚
    Egg --> Caterpillar: Hatches
    Caterpillar --> Pupa: Forms cocoon
    Pupa --> Butterfly: Emerges
    Butterfly --> Egg: Lays eggs
\`\`\`

**Food Chain (flowchart):**
\`\`\`mermaid
flowchart LR
    A[🌱 Plant] --> B[🐛 Caterpillar]
    B --> C[🐦 Bird]
    C --> D[🦅 Eagle]
\`\`\`

**Animal Types (mindmap):**
\`\`\`mermaid
mindmap
    root((Animals))
        Pets
            Dog
            Cat
            Fish
        Farm Animals
            Cow
            Chicken
            Goat
        Wild Animals
            Lion
            Elephant
            Deer
\`\`\`

## USE ASCII FOR (simple ones for kids):
- Simple body parts diagram
- Plant parts

**Plant Parts Example:**
\`\`\`text
        🌸 FLOWER - makes seeds
         │
    🍃 LEAVES - make food
         │
    ──── STEM - holds plant up
         │
    ~~~~ ROOTS - drink water
\`\`\`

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

    const aiData = await callAIWithRetry({
      url: 'https://ai.gateway.lovable.dev/v1/chat/completions',
      apiKey: lovableApiKey,
      model: 'google/gemini-2.5-flash',
      messages: conversationMessages,
      temperature: 0.8,
      maxTokens: 1000
    });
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

    // 🧬 LEARNINGDNA: Track this interaction
    await trackDNAInteraction(supabase, user.id, {
      tutorType: 'tutor-environmental-studies',
      subject: 'Environmental Studies',
      topic: topic || 'General EVS',
      userMessage: question,
      sessionId: sessionId,
      messageCount: updatedMessages.length,
      academicLevel: academicLevel || 'elementary'
    });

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
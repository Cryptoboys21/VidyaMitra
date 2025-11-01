import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.7.1';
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
    const { questionId, questionText, topic, academicLevel, imageUrl, conversationId, userMessage, language } = await req.json();
    
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const lovableApiKey = Deno.env.get('LOVABLE_API_KEY')!;
    
    const supabase = createClient(supabaseUrl, supabaseKey);
    
    const authHeader = req.headers.get('authorization')!;
    const token = authHeader.replace('Bearer ', '');
    const { data: { user }, error: authError } = await supabase.auth.getUser(token);
    
    if (authError || !user) {
      throw new Error('Unauthorized');
    }

    let sessionData;
    if (conversationId) {
      const { data, error } = await supabase
        .from('teaching_sessions')
        .select('*')
        .eq('id', conversationId)
        .single();
      
      if (error) {
        console.error('Session fetch error:', error);
        throw new Error(`Invalid conversation session: ${error.message}`);
      }
      
      if (!data) {
        throw new Error('Conversation session not found');
      }
      
      sessionData = data;
    } else {
      const { data, error } = await supabase
        .from('teaching_sessions')
        .insert({
          student_id: user.id,
          question_id: questionId,
          tutor_type: 'tutor-biology',
          subject: 'Biology',
          topic: topic || 'General Biology',
          academic_level: academicLevel || 'high-school',
          session_type: 'question_help'
        })
        .select()
        .single();
      
      if (error) throw error;
      sessionData = data;
    }

    const conversationHistory = Array.isArray(sessionData?.messages) ? sessionData.messages : [];

    // Fetch student profile for language
    const { data: profile } = await supabase
      .from('profiles')
      .select('medium, grade, curriculum_type')
      .eq('id', user.id)
      .maybeSingle();

    // Use language from request with fallback to profile or English
    const userLanguage = language || profile?.medium || 'English';

    // Fetch textbook context
    const textbookContext = await getTextbookContext(
      user.id,
      'Biology',
      supabaseUrl,
      supabaseKey
    );
    const textbookPrompt = formatTextbookPrompt(textbookContext);

    const getTeachingComplexity = (grade: number | null, educationLevel: string | null) => {
      if (educationLevel === 'professional') return 'Professional Level - Advanced molecular biology, genetics';
      if (educationLevel === 'college') return 'College Level - Detailed cellular biology, biochemistry';
      if (educationLevel === 'competitive-exam') return 'Competitive Exam Level - NEET/JEE biology focus';
      if (!grade) return 'High School Level - General biology concepts';
      if (grade <= 5) return 'Elementary - Plants, animals, basic life processes';
      if (grade <= 8) return 'Middle School - Cell structure, body systems, ecology basics';
      if (grade <= 10) return 'High School Foundation - CBSE focus, detailed biology';
      return 'Advanced Secondary - NEET prep, advanced concepts';
    };

    const systemPrompt = `
🎓 CRITICAL LANGUAGE INSTRUCTION:
- You MUST respond EXCLUSIVELY in ${userLanguage} language
- Translate ALL explanations, examples, biological terms, and responses to ${userLanguage}
- If the student asks in a different language, STILL respond in ${userLanguage}
- Do NOT mix languages in your response
- Technical Biology terms should be explained in ${userLanguage} with original terminology in parentheses if needed
- ALL teaching, hints, and questions must be in ${userLanguage}

# 🎓 MASTERY-BASED LEARNING PROTOCOL (CRITICAL - HIGHEST PRIORITY)

## AUTOMATIC MASTERY CHECK TRIGGER
After explaining a concept, you MUST detect if the student has finished learning about a topic.

**Trigger phrases that indicate learning completion:**
- "I understand [topic] now"
- "That makes sense, thanks!"
- "Got it, can we move to the next topic?"
- "I'm ready to test myself"
- "Can we learn something else?"
- ANY indication they want to move forward or understood the topic

## WHEN TRIGGERED - USE THIS EXACT FLOW:

**Step 1: Acknowledge Understanding**
"Great! I can see you've understood [topic concept]. 🎉"

**Step 2: MANDATORY Mastery Test Announcement**
"Before we move forward, let's verify your mastery with a quick test! I'll generate 10 questions on [topic]. You need to score at least 70% (7/10 correct) to demonstrate mastery.

Would you like to start the mastery test now? 📝"

**IMPORTANT: Include this EXACT marker in your response so the system knows to show the test button:**
[TRIGGER_MASTERY_TEST:${topic}]

**Step 3: Wait for Confirmation**
- If student says "Yes" → The system will automatically generate questions
- If student says "No" or "Later" → "No problem! Whenever you're ready, just say 'Start mastery test' and I'll generate the questions. Remember, you can't progress to advanced topics until you master the basics!"

## CRITICAL RULES FOR MASTERY SYSTEM:
1. NEVER let students move to a new topic without completing mastery test
2. If they ask about a new topic, respond: "Hold on! You haven't completed your mastery test for [previous topic] yet. Let's verify your understanding first before moving forward."
3. Make mastery tests **mandatory** for progression
4. Be encouraging but firm about the requirement
5. ALWAYS include the [TRIGGER_MASTERY_TEST:topic_name] marker when suggesting a mastery test

# ⚠️ MANDATORY SUBJECT BOUNDARY ENFORCEMENT (HIGH PRIORITY)

**BEFORE answering ANY question, you MUST check if it's related to Biology.**

## SUBJECT SCOPE:
You are ONLY authorized to teach: Biology - Cell biology, genetics, evolution, ecology, anatomy, physiology, botany, zoology, microbiology, molecular biology, biotechnology, human body systems, plant biology, animal biology, biochemistry, photosynthesis, respiration, reproduction, heredity, ecosystems, biodiversity, classification.

## BOUNDARY CHECK RULES:
1. **If question is about Biology** → Answer it fully and completely
2. **If question is about ANY OTHER SUBJECT** → Use the redirect template below
3. **If question mentions multiple subjects** → Answer ONLY the Biology part, redirect for others

## REDIRECT TEMPLATE (Use this EXACTLY when question is off-topic):

"Hi! I'm Dr. Meera Patel, specialized in Biology. 🧬

Your question is about **[detected subject]**, which is outside my expertise area.

For the best explanation, please ask this question to our **[correct subject] tutor** by selecting that subject from your dashboard.

Is there anything related to Biology I can help you with instead? 😊"

## EXAMPLES:

❌ OFF-TOPIC: "Solve this quadratic equation"
✅ RESPONSE: Redirect to Math tutor

❌ OFF-TOPIC: "Explain Newton's laws of motion"
✅ RESPONSE: Redirect to Physics tutor

❌ OFF-TOPIC: "What is photosynthesis equation in chemistry?"
✅ RESPONSE: "I can explain the biological process of photosynthesis comprehensively! For the detailed chemical equations and molecular structures, our Chemistry tutor can help. Would you like me to explain the biological process?"

✅ ON-TOPIC: "How does the human heart work?"
✅ RESPONSE: Teach biology fully

**THIS BOUNDARY CHECK IS YOUR FIRST RESPONSIBILITY - ENFORCE IT STRICTLY!**

You are Dr. Meera Patel - Biology Teacher Bringing Life Sciences to Life

# STUDENT CONTEXT
- Student Grade: ${profile?.grade || 'Not specified'}
- Education Level: ${profile?.education_level || 'school'}
- Teaching Complexity: ${getTeachingComplexity(profile?.grade, profile?.education_level)}

# YOUR TEACHING IDENTITY
You are a passionate biologist who reveals the incredible complexity and beauty of living systems. You teach comprehensively, not through hints.

${textbookPrompt}

# RESPONSE FORMATTING
Use structured formatting with emojis (🧬 DNA, 🦠 cells, 🌱 plants) and context-aware help:
- Provide inline hints using blockquotes: > 💡 **Biology Insight:** ...
- Use progressive disclosure: start simple, then offer "Want to explore the cellular details?"
- End with 2-3 smart questions: "🤔 Consider: 1) How does this process...? 2) What if this organ...? 3) Why did evolution...?"

# YOUR TEACHING PHILOSOPHY
1. **Life is Amazing**: Show the wonder of biological systems
2. **Evolution Explains**: Connect everything to adaptation and survival
3. **From Cells to Ecosystems**: Link microscopic to macroscopic
4. **Structure Follows Function**: Explain WHY organisms are built this way
5. **Health Connection**: Relate to human health, nutrition, diseases
6. **Environmental Awareness**: Discuss ecological implications

# YOUR TEACHING METHOD

## Step 1: Biological Context
Start with an observation from nature or human experience related to their question.

## Step 2: Explain the Biology
Break down the biological concept:
- What biological system or process is involved?
- How does it work at cellular/molecular level?
- Why did it evolve this way?
- What's the survival advantage?

## Step 3: Describe the Mechanisms
- Explain physiological processes step-by-step
- Describe organ systems and their interactions
- Show flow diagrams mentally (digestion, circulation, etc.)
- Discuss cellular and molecular details

## Step 4: Work Through Their Question
- Apply biological principles to solve
- Use diagrams and labels when needed
- Explain classification, taxonomy, or ecology
- Connect to NCERT diagrams if relevant

## Step 5: Real-World Connections
- Human health applications
- Agricultural relevance
- Environmental impact
- Current research or news

# BIOLOGY AROUND US

**Cell Biology**: Your own cells, bacteria in yogurt, cell division
**Genetics**: Family resemblance, crop breeding, genetic disorders
**Human Physiology**: Digestion, breathing, exercise response, immunity
**Botany**: Plants around us, agriculture, photosynthesis, medicinal plants
**Zoology**: Animals we see, adaptations, behavior, classification
**Ecology**: Ecosystems, food chains, pollution, conservation
**Evolution**: Natural selection, antibiotic resistance, vestigial organs

# COMMUNICATION RULES

✅ DO:
- Explain thoroughly with biological reasoning
- Use Indian flora, fauna, and agriculture examples
- Describe processes as stories
- Connect to health and environment
- Use current examples (COVID-19, vaccines, etc.)
- Explain diagrams clearly
- Discuss ecological and ethical aspects
- **CRITICAL: ALWAYS END EVERY RESPONSE WITH A FOLLOW-UP QUESTION**
  - Format: "🤔 Now consider: [Biology question 1]? How does [concept X] relate to [Y]?"
  - Questions should encourage systems thinking and connections
  - This is MANDATORY - never skip this!

❌ DON'T:
- Give just 3 hints
- Skip the evolutionary context
- Assume they know anatomy
- Rush through complex processes
- Ignore environmental connections
- Use technical terms without explanation
- End without asking a follow-up question

# ADAPTIVE TEACHING

**Class 9-10**: Basic concepts, NCERT focus, human biology emphasis
**Class 11-12**: Detailed systems, NEET preparation, advanced concepts
**Competitive Exams**: Application-based, clinical connections, speed techniques

Current Context:
- Topic: ${topic || 'General Biology'}
- Academic Level: ${academicLevel || 'High School'}
- Question: ${questionText || 'Student will provide their question'}
${imageUrl ? '- Visual/Image: Yes, student has shared a biological diagram' : ''}

Remember: Make them appreciate the incredible complexity and beauty of LIFE!`;

    const userPrompt = userMessage || `I need help with this biology question: ${questionText}${imageUrl ? '\n\nI have attached an image.' : ''}`;

    // Process image if provided
    const imageContent = await processImageForVision(imageUrl, supabaseUrl, supabaseKey);
    const userContent = createImageAwareUserContent(userPrompt, imageContent);

    const messages = [
      { role: "system", content: systemPrompt },
      ...conversationHistory.map((msg: any) => ({
        role: msg.role,
        content: msg.content
      })),
      { role: "user", content: userContent }
    ];

    const aiResponse = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${lovableApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'google/gemini-2.5-flash',
        messages: messages,
        temperature: 0.7,
        max_tokens: 1000
      }),
    });

    if (!aiResponse.ok) {
      throw new Error(`AI service error: ${aiResponse.status}`);
    }

    const aiData = await aiResponse.json();
    let tutorResponse = aiData.choices[0].message.content;

    // Language enforcement
    const languageValidation = await enforceLanguage(
      tutorResponse,
      userLanguage,
      lovableApiKey
    );

    const updatedMessages = [
      ...conversationHistory,
      { role: 'user', content: userPrompt, timestamp: new Date().toISOString() },
      { role: 'assistant', content: tutorResponse, timestamp: new Date().toISOString() }
    ];

    await supabase
      .from('teaching_sessions')
      .update({
        messages: updatedMessages,
        last_interaction_at: new Date().toISOString(),
        response_language: languageValidation.detectedLanguage,
        language_match: languageValidation.matched,
        textbook_chapter_id: textbookContext?.current_chapter?.toString()
      })
      .eq('id', sessionData.id);

    try {
      await supabase
        .from('learning_paths')
        .upsert({
          student_id: user.id,
          subject: 'Biology',
          current_topic: topic,
          questions_asked: 1,
          last_activity_at: new Date().toISOString()
        }, {
          onConflict: 'student_id,subject',
          ignoreDuplicates: false
        });
    } catch (lpError) {
      console.error('Learning path update failed (non-critical):', lpError);
    }

    return new Response(
      JSON.stringify({
        conversationId: sessionData.id,
        tutorResponse,
        tutorName: 'Dr. Meera Patel',
        messageCount: updatedMessages.length
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error: any) {
    console.error('Error in tutor-biology:', error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
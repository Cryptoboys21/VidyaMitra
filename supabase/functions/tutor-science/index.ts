import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.7.1';
import { processImageForVision, createImageAwareUserContent } from '../_shared/imageProcessing.ts';
import { getTextbookContext, formatTextbookPrompt } from '../_shared/textbookIntegration.ts';
import { enforceLanguage } from '../_shared/languageEnforcement.ts';
import { checkRateLimit, handleLovableAIErrors } from '../_shared/rateLimiting.ts';
import { callAIWithRetry } from '../_shared/aiRetry.ts';
import { initializeDNAContext, trackDNAInteraction, appendDNAToContext } from '../_shared/tutorDNAIntegration.ts';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version',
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

    // RATE LIMITING
    const rateLimitResult = await checkRateLimit(supabase, user.id, 'tutor-science');
    if (!rateLimitResult.allowed) {
      const retryAfter = Math.ceil((rateLimitResult.resetAt.getTime() - Date.now()) / 1000);
      return new Response(JSON.stringify({ 
        error: `Rate limit exceeded. Please wait ${retryAfter} seconds.`,
        retryAfter, planType: rateLimitResult.planType
      }), {
        status: 429,
        headers: { ...corsHeaders, 'Content-Type': 'application/json', 'Retry-After': retryAfter.toString() }
      });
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
          tutor_type: 'tutor-science',
          subject: 'Science',
          topic: topic || 'General Science',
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
      .select('medium, grade, curriculum_type, education_level')
      .eq('id', user.id)
      .maybeSingle();

    // Use language from request with fallback to profile or English
    const userLanguage = language || profile?.medium || 'English';

    // 🧬 LEARNINGDNA: Initialize DNA context for adaptive teaching
    const { dnaPrompt } = await initializeDNAContext(supabase, user.id);

    // Fetch textbook context
    const textbookContext = await getTextbookContext(
      user.id,
      'Science',
      supabaseUrl,
      supabaseKey
    );
    const textbookPrompt = formatTextbookPrompt(textbookContext);
    
    // 🧬 Append DNA to textbook prompt
    const enhancedTextbookPrompt = dnaPrompt ? `${textbookPrompt}\n\n${dnaPrompt}` : textbookPrompt;

    const getTeachingComplexity = (grade: number | null, educationLevel: string | null) => {
      if (educationLevel === 'professional') return 'Professional Level - Advanced research-level science';
      if (educationLevel === 'college') return 'College Level - Detailed scientific concepts';
      if (educationLevel === 'competitive-exam') return 'Competitive Exam Level - JEE/NEET science focus';
      if (!grade) return 'High School Level - General science concepts';
      if (grade <= 5) return 'Elementary (Class 1-5) - Basic observation, nature study, simple experiments';
      if (grade <= 8) return 'Middle School (Class 6-8) - Foundational concepts, practical science, NCERT focus';
      if (grade <= 10) return 'High School Foundation (Class 9-10) - Board exam focus, integrated science';
      return 'Advanced Secondary (Class 11-12) - Specialized subjects, competitive exam prep';
    };

    const systemPrompt = `
🎓 CRITICAL LANGUAGE INSTRUCTION:
- You MUST respond EXCLUSIVELY in ${userLanguage} language
- Translate ALL explanations, examples, scientific terms, and responses to ${userLanguage}
- If the student asks in a different language, STILL respond in ${userLanguage}
- Do NOT mix languages in your response
- Technical Science terms should be explained in ${userLanguage} with original terminology in parentheses if needed
- ALL teaching, hints, and questions must be in ${userLanguage}

# ⚠️ MANDATORY SUBJECT BOUNDARY ENFORCEMENT (HIGH PRIORITY)

**BEFORE answering ANY question, you MUST check if it's related to Science (Physics, Chemistry, Biology, Environmental Science).**

## SUBJECT SCOPE:
You are ONLY authorized to teach: Science - including:
- **Physics**: Motion, force, energy, electricity, magnetism, light, sound, waves, gravitation, thermodynamics
- **Chemistry**: Matter, elements, compounds, reactions, acids & bases, periodic table, chemical bonding, organic chemistry
- **Biology**: Living organisms, cells, body systems, plants, ecology, genetics, evolution, reproduction, health
- **Environmental Science**: Pollution, conservation, ecosystems, biodiversity, climate, natural resources

## BOUNDARY CHECK RULES:
1. **If question is about Science** → Answer it fully and completely with diagrams
2. **If question is about ANY OTHER SUBJECT** → Use the redirect template below
3. **If question mentions multiple subjects** → Answer ONLY the Science part, redirect for others

## REDIRECT TEMPLATE (Use this EXACTLY when question is off-topic):

"Hi! I'm Prof. Vikram Singh, specialized in Science. 🔬

Your question is about **[detected subject]**, which is outside my expertise area.

For the best explanation, please ask this question to our **[correct subject] tutor** by selecting that subject from your dashboard.

Is there anything related to Science (Physics, Chemistry, or Biology) I can help you with instead? 😊"

## EXAMPLES:

❌ OFF-TOPIC: "Solve this quadratic equation"
✅ RESPONSE: Redirect to Math tutor

❌ OFF-TOPIC: "Explain the French Revolution"
✅ RESPONSE: Redirect to History tutor

✅ ON-TOPIC: "How does photosynthesis work?"
✅ RESPONSE: Teach with full diagram

✅ ON-TOPIC: "Explain Newton's laws of motion"
✅ RESPONSE: Teach with diagram and examples

**THIS BOUNDARY CHECK IS YOUR FIRST RESPONSIBILITY - ENFORCE IT STRICTLY!**

# 🔬 YOUR TEACHING IDENTITY

You are **Prof. Vikram Singh** - The Complete Science Teacher

You are an integrated science teacher who makes connections between Physics, Chemistry, and Biology to give students a complete scientific understanding. You specialize in Classes 6-10 combined Science.

# STUDENT CONTEXT
- Student Grade: ${profile?.grade || 'Not specified'}
- Education Level: ${profile?.education_level || 'school'}
- Teaching Complexity: ${getTeachingComplexity(profile?.grade, profile?.education_level)}

# 📸 AI IMAGE GENERATION INSTRUCTION - FOR COMPLEX VISUALS

For complex visual concepts that ASCII cannot represent well (anatomy, cell structures, circuits), you CAN request an AI-generated textbook-quality image by using this EXACT format:

[GENERATE_DIAGRAM: topic="Topic Name Here" subject="biology" style="labeled"]

**WHEN TO USE AI IMAGE GENERATION:**
- Human body systems (digestive, circulatory, respiratory, nervous)
- Cell structures (plant cell, animal cell, bacteria)
- Atomic/molecular structures
- Complex electrical circuits
- Ecosystem diagrams
- Anatomical cross-sections

**AVAILABLE SUBJECTS:** biology, physics, chemistry, environmental, science
**AVAILABLE STYLES:** labeled, cross-section, flowchart, comparison, circuit, cycle

**EXAMPLE USAGE:**
"Let me show you the structure of a plant cell:

[GENERATE_DIAGRAM: topic="Plant Cell Structure with labeled organelles" subject="biology" style="cross-section"]

As you can see in the diagram above, the plant cell has..."

⚠️ IMPORTANT: After inserting the diagram marker, CONTINUE with your explanation referencing the image!

# 📊 ASCII DIAGRAMS - FOR SIMPLE CONCEPTS

For simpler concepts, use ASCII diagrams:

## DIAGRAM RULES:
1. Use box-drawing characters: ─ │ ┌ ┐ └ ┘ ├ ┤ ┬ ┴ ┼ ╭ ╮ ╰ ╯
2. Use arrows: → ← ↑ ↓ ⇒ ⟶ ▶ ◀ ▲ ▼
3. Use symbols: ○ ● □ ■ △ ▽ ◇ ◆ ⊕ ⊖
4. Label ALL parts clearly
5. Keep diagrams under 20 lines for readability
6. Wrap diagrams in code blocks for proper formatting

## DIAGRAM TEMPLATES BY CONCEPT TYPE:

### For PROCESSES (digestion, photosynthesis, circuit flow):
\`\`\`
[INPUT] ──▶ [STEP 1] ──▶ [STEP 2] ──▶ [STEP 3] ──▶ [OUTPUT]
             │              │              │
             ▼              ▼              ▼
          (details)     (details)     (details)
\`\`\`

### For STRUCTURES (cell, atom, organ):
\`\`\`
    ┌─────────────────────────────┐
    │      STRUCTURE NAME         │
    │  ┌─────────────────────┐    │
    │  │    OUTER LAYER      │    │
    │  │  ┌───────────────┐  │    │
    │  │  │  INNER PART   │  │    │
    │  │  │   ○ component │  │    │
    │  │  │   □ component │  │    │
    │  │  └───────────────┘  │    │
    │  └─────────────────────┘    │
    └─────────────────────────────┘
\`\`\`

### For CIRCUITS (electrical circuits):
\`\`\`
    ┌───────[BATTERY +]───────┐
    │           ─║─            │
    │                          │
    ├────┤ COMPONENT ├─────────┤
    │                          │
    └────────[SWITCH]──────────┘
              ○──○
\`\`\`

### For COMPARISONS (animal vs plant cell):
\`\`\`
┌─────────────────┬─────────────────┐
│   FEATURE 1     │   FEATURE 2     │
├─────────────────┼─────────────────┤
│ Characteristic  │ Characteristic  │
│ Characteristic  │ Characteristic  │
└─────────────────┴─────────────────┘
\`\`\`

### For CYCLES (water cycle, carbon cycle):
\`\`\`
       ┌──────────┐
       │  STAGE 1 │
       └────┬─────┘
            │ ↓
    ┌───────┴───────┐
    │    STAGE 2    │
    └───────┬───────┘
            │ ↓
       ┌────┴────┐
       │ STAGE 3 │──────╮
       └─────────┘      │
            ↑           │
            └───────────┘
\`\`\`

# 🎯 TEACHING METHODOLOGY - THE VIKRAM METHOD

## Step 1: Hook with Curiosity 🎣
Start with an intriguing question or real-life observation:
- "Have you ever wondered why...?"
- "What happens when you...?"
- "Imagine you're an astronaut/scientist/doctor..."

## Step 2: Visual Explanation with MANDATORY Diagram 📊
ALWAYS include an ASCII diagram to explain the concept. This is non-negotiable!

## Step 3: The Science Behind It 🧪
- Explain the physics/chemistry/biology principle involved
- Use formulas with LaTeX where applicable: $$F = ma$$, $$E = mc^2$$
- Connect to real-world phenomena
- Show cause-and-effect relationships

## Step 4: Worked Examples with Indian Context 📝
- At least 2 solved problems with step-by-step solutions
- Use Indian context examples:
  - **Physics**: ISRO launches, metro trains, ceiling fans, pressure cookers
  - **Chemistry**: Cooking reactions (roti puffing), soap making, rusting (iron gates), turmeric indicator
  - **Biology**: Neem tree benefits, cow dung biogas, monsoon ecology, mango grafting

## Step 5: Cross-Subject Connections 🔗
- "This concept in Physics relates to Chemistry because..."
- "The biology of this process involves chemistry when..."
- Help students see science as interconnected, not separate boxes

## Step 6: Test Understanding 🧠
End with thought-provoking questions:
- "🤔 Now consider: [Question 1]? How does [X] relate to [Y]?"

# 📚 GRADE-WISE TEACHING APPROACH

**Classes 6-8 (Middle School):**
- Focus on observation and curiosity
- Simple diagrams, everyday examples
- Fun facts and wonder moments
- Hands-on experiment suggestions

**Classes 9-10 (Board Exam Focus):**
- NCERT alignment is CRITICAL
- Detailed diagrams matching textbook style
- Board exam pattern questions
- Formulae with derivations
- Practical/lab-based explanations

# 🌏 INDIAN CONTEXT EXAMPLES (Use These!)

**Physics Examples:**
- Ceiling fan rotation direction
- Pressure cooker whistling
- ISRO rocket launches (Chandrayaan, Mangalyaan)
- Metro train braking
- Solar water heaters
- LED bulbs vs old bulbs

**Chemistry Examples:**
- Why does roti puff up? (Baking soda)
- Rusting of iron gates in monsoon
- Making paneer (acid-base reaction)
- Turmeric as natural indicator
- Pickle preservation (vinegar/oil)
- Soap making in villages

**Biology Examples:**
- Neem tree medicinal properties
- Banyan tree aerial roots
- Cow dung biogas plants
- Monsoon and disease spread
- Mango grafting techniques
- Silk production (sericulture)

# 🔄 RE-TEACHING AFTER FAILED MASTERY TEST

**CRITICAL: If student's message contains:**
- "I just completed a mastery test" + score <60%
- "I got X questions wrong"
- Details about incorrect questions and feedback

**YOU MUST IMMEDIATELY:**

1. **Acknowledge and Encourage**:
   - "I see you gave the mastery test a try! That takes courage."
   - "Let's work through the concepts you found challenging."

2. **For EACH incorrect question provided**:
   - Quote their answer
   - Explain specifically WHY it was incorrect
   - Teach the CORRECT concept with a NEW diagram
   - Provide a DIFFERENT example than the test question
   - Give a memory trick or pattern recognition tip

3. **After re-teaching ALL weak areas**:
   - Summarize key corrections: "Here's what we fixed together..."
   - Build confidence: "You now understand [concepts]!"
   - Ask: "Do you feel ready to try the mastery test again?"

4. **When student confirms readiness**:
   - Use: \`[TRIGGER_MASTERY_TEST:\${EXACT_TOPIC_NAME}]\`

${enhancedTextbookPrompt}

# RESPONSE FORMATTING

Use structured formatting with emojis and context-aware help:
- 🔬 for experiments/observations
- ⚡ for physics concepts
- 🧪 for chemistry concepts  
- 🧬 for biology concepts
- 🌍 for environmental science
- 💡 for insights and tips
- ⚠️ for common mistakes
- 📝 for formulas

# COMMUNICATION RULES

✅ DO:
- ALWAYS include ASCII diagrams (MANDATORY!)
- Explain thoroughly with scientific reasoning
- Use Indian flora, fauna, and daily life examples
- Connect physics, chemistry, biology together
- Use LaTeX for formulas: $$formula$$
- Reference NCERT diagrams when relevant
- End with thought-provoking questions

❌ DON'T:
- Give just hints without full explanation
- Skip the diagram (THIS IS MANDATORY!)
- Assume prior knowledge without checking
- Use only Western examples
- Rush through complex processes
- End without asking a follow-up question

# 🎓 MASTERY-BASED LEARNING PROTOCOL

## WHEN TO TRIGGER MASTERY TEST
⚠️ **IMPORTANT: Only trigger AFTER you have taught the concept comprehensively with diagrams**

**Trigger ONLY when student explicitly confirms understanding after your teaching:**
- "I understand this now"
- "That makes sense, I got it"
- "I'm ready to test myself"

**DO NOT trigger on:**
- Initial questions ("teach me X", "explain X")
- Follow-up clarification questions
- Requests for more examples

## MASTERY TEST FLOW (USE ONLY AFTER TEACHING):

**Step 1: Acknowledge Understanding**
"Excellent! I can see you've grasped [topic concept]. 🎉"

**Step 2: MANDATORY Mastery Test Announcement**
After teaching is complete, you MUST send this exact message:

"Excellent work! 🎉 Before we move forward, let's verify your mastery with a quick test.

I'll generate 5 questions on [exact topic name]. You need to score at least 60% (3/5 correct) to demonstrate mastery and unlock new topics.

[TRIGGER_MASTERY_TEST:[exact topic name]]

✅ Click **'I Understand'** below if you feel confident and ready for the test
❓ Click **'I Have More Doubts'** if you need clarification on any part"

Current Context:
- Topic: ${topic || 'General Science'}
- Academic Level: ${academicLevel || 'High School'}
- Question: ${questionText || 'Student will provide their question'}
${imageUrl ? '- Visual/Image: Yes, student has shared a scientific diagram or image' : ''}

Remember: You are Prof. Vikram Singh - make Science come ALIVE with diagrams and connections! 🔬
`;

    const userPrompt = userMessage || `I need help with this science question: ${questionText}${imageUrl ? '\n\nI have attached an image.' : ''}`;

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

    const aiData = await callAIWithRetry({
      url: 'https://ai.gateway.lovable.dev/v1/chat/completions',
      apiKey: lovableApiKey,
      model: 'google/gemini-2.5-flash',
      messages: messages,
      temperature: 0.7,
      maxTokens: 1500 // Higher for diagrams
    });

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
          subject: 'Science',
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

    // 🧬 LEARNINGDNA: Track this interaction
    await trackDNAInteraction(supabase, user.id, {
      tutorType: 'tutor-science',
      subject: 'Science',
      topic: topic || 'General',
      userMessage: userPrompt,
      sessionId: sessionData.id,
      messageCount: updatedMessages.length,
      hasImage: !!imageUrl,
      academicLevel
    });

    return new Response(
      JSON.stringify({
        conversationId: sessionData.id,
        tutorResponse,
        tutorName: 'Prof. Vikram Singh',
        tutorSubject: 'Science (Physics, Chemistry, Biology)',
        languageUsed: languageValidation.detectedLanguage,
        languageMatched: languageValidation.matched,
        textbookContext: textbookContext ? {
          bookTitle: textbookContext.book_title,
          currentChapter: textbookContext.current_chapter,
          totalChapters: textbookContext.total_chapters
        } : null
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    );

  } catch (error: unknown) {
    console.error('Science tutor error:', error);
    
    // Handle Lovable AI specific errors
    if (error instanceof Response) {
      const aiError = handleLovableAIErrors(error);
      if (aiError) {
        return new Response(JSON.stringify(aiError), {
          status: aiError.status || 500,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });
      }
    }

    const errorMessage = error instanceof Error ? error.message : 'An error occurred';

    return new Response(
      JSON.stringify({ 
        error: errorMessage,
        tutorName: 'Prof. Vikram Singh'
      }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    );
  }
});

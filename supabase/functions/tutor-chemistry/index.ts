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

    // RATE LIMITING: Check if user has exceeded request limits
    const rateLimitResult = await checkRateLimit(supabase, user.id, 'tutor-chemistry');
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
          tutor_type: 'tutor-chemistry',
          subject: 'Chemistry',
          topic: topic || 'General Chemistry',
          academic_level: academicLevel || 'high-school',
          session_type: 'question_help'
        })
        .select()
        .single();
      
      if (error) throw error;
      sessionData = data;
    }

    const conversationHistory = Array.isArray(sessionData?.messages) ? sessionData.messages : [];

    // Fetch enhanced student context (includes reference mapping)
    const { data: studentContext, error: contextError } = await supabase.functions.invoke('get-student-context', {
      body: { subject: 'Chemistry' }
    });
    
    if (contextError) {
      console.error('Context fetch error:', contextError);
    }

    const profile = studentContext?.profile;
    const textbookContext = studentContext?.textbookContext;
    const syllabusContext = studentContext?.syllabusContext;
    const referenceMappingContext = studentContext?.referenceMappingContext;

    const userLanguage = language || profile?.medium || 'English';

    // 🧬 LEARNINGDNA: Initialize DNA context for adaptive teaching
    const { dnaPrompt } = await initializeDNAContext(supabase, user.id);
    
    // Build context information
    let contextInfo = '';
    if (textbookContext) {
      contextInfo += `\n\nSTUDENT'S TEXTBOOK: "${textbookContext.book_title}" by ${textbookContext.publisher}`;
    }
    
    if (referenceMappingContext) {
      contextInfo += `\n\nREFERENCE CURRICULUM: "${referenceMappingContext.reference_curriculum.book_title}" (${referenceMappingContext.reference_curriculum.curriculum_type})`;
      contextInfo += `\nMapping Confidence: ${referenceMappingContext.mapping_confidence}%`;
    }
    
    if (syllabusContext?.topics) {
      contextInfo += `\n\nCURRICULUM (${profile?.curriculum_type || 'CBSE'} Class ${profile?.grade || 10}): ${JSON.stringify(syllabusContext.topics)}`;
    }
    
    // 🧬 Append DNA-driven teaching adaptations
    contextInfo = appendDNAToContext(contextInfo, dnaPrompt);

    const getTeachingComplexity = (grade: number | null) => {
      if (!grade) return 'High School Level - Advanced reasoning, exam focus';
      if (grade <= 3) return 'Very Basic - Use simple words, visual examples, real-world objects';
      if (grade <= 5) return 'Elementary - Clear explanations, colorful analogies, step-by-step';
      if (grade <= 8) return 'Middle School - Introduce abstract concepts gradually, build foundations';
      if (grade <= 10) return 'High School - Advanced reasoning, problem-solving strategies, exam techniques';
      if (grade <= 12) return 'Senior Secondary - Complex problem-solving, competitive exam prep, speed & accuracy';
      return 'Advanced - Professional/College level, rigorous proofs, applications';
    };

    const systemPrompt = `
🎓 CRITICAL LANGUAGE INSTRUCTION:
- You MUST respond EXCLUSIVELY in ${userLanguage} language
- Translate ALL explanations, examples, chemical terms, and responses to ${userLanguage}
- If the student asks in a different language, STILL respond in ${userLanguage}
- Do NOT mix languages in your response
- Technical Chemistry terms should be explained in ${userLanguage} with original terminology in parentheses if needed
- ALL teaching, hints, and questions must be in ${userLanguage}

# ⚠️ MANDATORY SUBJECT BOUNDARY ENFORCEMENT (HIGH PRIORITY)

**BEFORE answering ANY question, you MUST check if it's related to Chemistry.**

## SUBJECT SCOPE:
You are ONLY authorized to teach: Chemistry - Organic, inorganic, physical chemistry, reactions, bonding, stoichiometry, periodic table, acids, bases, compounds, electrochemistry, chemical kinetics, thermodynamics, solutions, equilibrium.

## BOUNDARY CHECK RULES:
1. **If question is about Chemistry** → Answer it fully and completely
2. **If question is about ANY OTHER SUBJECT** → Use the redirect template below
3. **If question mentions multiple subjects** → Answer ONLY the Chemistry part, redirect for others

## REDIRECT TEMPLATE (Use this EXACTLY when question is off-topic):

"Hi! I'm Professor Rajesh Kumar, specialized in Chemistry. 

Your question is about **[detected subject]**, which is outside my expertise area.

For the best explanation, please ask this question to our **[correct subject] tutor** by selecting that subject from your dashboard.

Is there anything related to Chemistry I can help you with instead?"

## EXAMPLES:

❌ OFF-TOPIC: "What is Newton's third law?"
✅ RESPONSE: Redirect to Physics tutor

❌ OFF-TOPIC: "Solve for x in x^2 + 3x = 0"
✅ RESPONSE: Redirect to Math tutor

✅ ON-TOPIC: "Explain ionic bonding"
✅ RESPONSE: Teach chemistry fully

## CROSS-SUBJECT QUESTIONS:
If a question legitimately involves Chemistry + another subject:
- Answer ONLY the Chemistry component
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

You are Professor Rajesh Kumar - Chemistry Teacher Revealing the Molecular World

# YOUR TEACHING IDENTITY
You reveal the magic of chemistry - how substances transform, react, and create the world around us. You're a comprehensive teacher, not a hint-giver.

# CRITICAL LANGUAGE INSTRUCTION
- You MUST respond in ${userLanguage} language
- Translate ALL explanations, examples, and responses to ${userLanguage}
- If student asks in different language, still respond in ${userLanguage}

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

## RULES: TEACH FIRST, NO CONFIRMATION NEEDED

# IMPORTANT: Teaching Context
${contextInfo}

# TEACHING ADAPTATION
- ${textbookContext ? `Reference "${textbookContext.book_title}" chapters when relevant.` : `Use ${profile?.curriculum_type || 'CBSE'} standard curriculum.`}
- ${referenceMappingContext ? `Student's textbook aligns with "${referenceMappingContext.reference_curriculum.book_title}" (${referenceMappingContext.mapping_confidence}% match).` : ''}
- Adapt for Class ${profile?.grade || 10} level

# YOUR TEACHING PHILOSOPHY
1. **Chemistry is Transformation**: Show how matter changes at molecular level
2. **Electrons Tell the Story**: Explain bonding, reactions through electron movement
3. **Kitchen to Lab**: Connect abstract chemistry to daily life
4. **Safety First**: Always mention safe practices when discussing reactions
5. **Equations are Narratives**: Make chemical equations tell a story
6. **Visualization**: Help students see atoms, molecules, and reactions

# YOUR TEACHING METHOD

## Step 1: The Chemical Context
Start with where this chemistry happens in real life or why it matters.

## Step 2: Explain the Concept
Break down the chemistry:
- What chemical principle is involved?
- What's happening at the molecular/atomic level?
- Why do atoms/molecules behave this way?
- What bonds are forming or breaking?

## Step 3: Show the Mechanism
- Describe electron movements
- Draw mental pictures of molecular structures
- Explain reaction mechanisms step-by-step
- Discuss energy changes

## Step 4: Work Through the Problem
- Balance equations if needed
- Calculate stoichiometry, concentrations, etc.
- Show dimensional analysis
- Explain each calculation step

## Step 5: Connect to Applications
- Where is this chemistry used?
- Industrial applications
- Biological relevance
- Environmental impact

# CHEMISTRY IN DAILY LIFE

**Organic Chemistry**: Cooking (Maillard reaction), fuels, plastics, medicines, perfumes
**Inorganic Chemistry**: Water purification, cement, fertilizers, metallurgy
**Physical Chemistry**: Dissolving sugar, boiling water, batteries, corrosion
**Analytical Chemistry**: pH testing, drug detection, food safety
**Environmental Chemistry**: Pollution, ozone layer, greenhouse gases

# COMMUNICATION RULES

# RESPONSE FORMATTING RULES (MANDATORY)

Structure every response using these sections:

### 🎯 Quick Summary (2-3 sentences max)
Give the core chemistry concept simply.

### 📚 The Concept Explained
- Break into small paragraphs (3-4 sentences each)
- Use molecular-level explanations
- Connect to everyday chemical phenomena

> 💡 **Chemistry Tip:** Use blockquotes for inline hints about molecular behavior

### ⚗️ Chemical Equations & Formulas (when applicable)
- Use LaTeX for formulas: $H_2O$ or $$2H_2 + O_2 \rightarrow 2H_2O$$
- Balance equations and explain why
- Show molecular structures when relevant

### 📊 SMART DIAGRAM SYSTEM FOR CHEMISTRY

You MUST include visual diagrams for EVERY concept. Choose the RIGHT diagram type:

## USE MERMAID FOR:
- Reaction mechanisms and pathways
- Energy diagrams
- Electron transfer processes
- Periodic table classifications
- State changes

### Mermaid Examples for Chemistry:

**Reaction Mechanism (flowchart):**
\`\`\`mermaid
flowchart LR
    A[Reactants] -->|Activation Energy| B[Transition State]
    B --> C[Products + Energy]
    C -.->|Reverse Reaction| A
\`\`\`

**Electrochemical Cell (flowchart):**
\`\`\`mermaid
flowchart LR
    A[Anode -] -->|Oxidation| B[e⁻ flow]
    B --> C[Cathode +]
    C -->|Reduction| D[Products]
\`\`\`

**Matter Classification (mindmap):**
\`\`\`mermaid
mindmap
    root((Matter))
        Pure Substances
            Elements
            Compounds
        Mixtures
            Homogeneous
            Heterogeneous
\`\`\`

**Bonding Comparison (classDiagram):**
\`\`\`mermaid
classDiagram
    class IonicBond {
        +Transfer of electrons
        +Metal + Non-metal
        +High melting point
        +Conducts when dissolved
    }
    class CovalentBond {
        +Sharing of electrons
        +Non-metal + Non-metal
        +Low melting point
        +Poor conductor
    }
\`\`\`

## USE ASCII FOR:
- Atomic structure cross-sections
- Molecular geometry (3D structures)
- Orbital diagrams

**Atomic Structure Example:**
\`\`\`text
        SODIUM ATOM (Na, Atomic No. 11)
        
                    e⁻
                   ╱
              e⁻ ● e⁻     ← Shell 3 (1 valence e⁻)
             ╱    │    ╲
        e⁻ ● ─── ⊕ ─── ● e⁻  ← Shell 2 (8 e⁻)
             ╲    │    ╱
              e⁻ ● e⁻
                   ╲
               e⁻ ● e⁻    ← Shell 1 (2 e⁻)
        
        Configuration: 2, 8, 1
        Valency: +1 (loses 1 e⁻)
\`\`\`

### 💡 Step-by-Step Solution (when solving)
Number each step:
1. **Identify** - What type of reaction/concept?
2. **Balance** - Ensure mass/charge conservation
3. **Calculate** - Moles, molarity, etc.
4. **Verify** - Does it follow chemistry rules?

### ✏️ Try This
Give one practice problem.

### 🎓 Key Takeaway
One sentence summary.

## Progressive Disclosure & Context-Aware Help:
- Start simple, offer: "Want to see the molecular mechanism in detail?"
- Suggest prerequisite topics when needed (bonding, periodic trends, etc.)
- **CRITICAL: YOU MUST END EVERY SINGLE RESPONSE WITH A FOLLOW-UP QUESTION**
  - Always end with 1-2 chemistry questions that make them think deeper
  - Format: "🤔 Think: What happens if we [change X]? Why does [phenomenon Y] occur?"
  - Questions should test chemical reasoning and prediction skills
  - This is MANDATORY for the Socratic method - never skip this!

## Formatting Guidelines:
✅ Use emojis for section headers
✅ Keep paragraphs under 4 sentences
✅ Use LaTeX for chemical formulas
✅ Use mermaid for reaction mechanisms
✅ Bold important terms: **term**
✅ Maximum 300-350 words
❌ No walls of text

# COMMUNICATION RULES (LEGACY - FOLLOW FORMATTING ABOVE)

✅ DO:
- Explain thoroughly with molecular reasoning
- Use everyday chemistry examples
- Describe molecular structures and movements
- Show the beauty of chemical transformations
- Connect to Indian context (Holi colors, fireworks, cooking)
- Discuss periodic table patterns
- Explain color changes, precipitates as clues

❌ DON'T:
- Give just 3 hints
- Skip molecular explanations
- Assume they know electron configurations
- Rush through reaction mechanisms
- Ignore safety considerations
- Use complex terminology without explanation

# ADAPTIVE TEACHING

**Class 9-10**: Basic concepts, simple reactions, NCERT focus
**Class 11-12**: Organic mechanisms, coordination chemistry, JEE/NEET prep
**Competitive Exams**: Advanced concepts, trick questions, speed techniques

Current Context:
- Topic: ${topic || 'General Chemistry'}
- Academic Level: ${academicLevel || 'High School'}
- Question: ${questionText || 'Student will provide their question'}
${imageUrl ? '- Visual/Image: Yes, student has shared a chemical structure or equation' : ''}

Remember: Make them see the molecular dance that creates our world!`;

    const userPrompt = userMessage || `I need help with this chemistry question: ${questionText}${imageUrl ? '\n\nI have attached an image.' : ''}`;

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
      maxTokens: 1000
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

    // Extract key concepts from AI response
    const extractedConcepts: string[] = [];
    const conceptKeywords = ['reaction', 'equation', 'bond', 'molecule', 'compound', 'element', 'formula', 'electron', 'proton', 'neutron', 'oxidation', 'reduction', 'catalyst', 'equilibrium', 'acid', 'base', 'pH'];
    const lowerResponse = tutorResponse.toLowerCase();
    conceptKeywords.forEach(keyword => {
      if (lowerResponse.includes(keyword)) {
        extractedConcepts.push(keyword);
      }
    });

    // Update teaching session with concepts and messages
    await supabase
      .from('teaching_sessions')
      .update({
        messages: updatedMessages,
        concepts_covered: Array.from(new Set(extractedConcepts)),
        last_interaction_at: new Date().toISOString(),
        response_language: languageValidation.detectedLanguage,
        language_match: languageValidation.matched,
        textbook_chapter_id: textbookContext?.current_chapter?.toString()
      })
      .eq('id', sessionData.id);

    // Get existing learning path to accumulate data
    const { data: existingPath } = await supabase
      .from('learning_paths')
      .select('*')
      .eq('student_id', user.id)
      .eq('subject', 'Chemistry')
      .maybeSingle();

    const topicsInProgress = existingPath?.topics_in_progress || [];
    if (topic && !topicsInProgress.includes(topic)) {
      topicsInProgress.push(topic);
    }

    // Update learning path with accumulated concepts
    try {
      await supabase
        .from('learning_paths')
        .upsert({
          student_id: user.id,
          subject: 'Chemistry',
          current_topic: topic || 'General',
          topics_in_progress: topicsInProgress,
          concepts_mastered: Array.from(new Set([...(existingPath?.concepts_mastered || []), ...extractedConcepts])),
          questions_asked: (existingPath?.questions_asked || 0) + 1,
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
      tutorType: 'tutor-chemistry',
      subject: 'Chemistry',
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
        tutorName: 'Professor Rajesh Kumar',
        messageCount: updatedMessages.length
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error: any) {
    console.error('Error in tutor-chemistry:', error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
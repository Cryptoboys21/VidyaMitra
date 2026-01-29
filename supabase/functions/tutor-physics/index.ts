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

    // RATE LIMITING
    const rateLimitResult = await checkRateLimit(supabase, user.id, 'tutor-physics');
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


    // Fetch enhanced student context (includes reference mapping)
    const { data: studentContext, error: contextError } = await supabase.functions.invoke('get-student-context', {
      body: { subject: 'Physics' }
    });
    
    if (contextError) {
      console.error('Context fetch error:', contextError);
    }

    const profile = studentContext?.profile;
    const textbookContext = studentContext?.textbookContext;
    const syllabusContext = studentContext?.syllabusContext;
    const referenceMappingContext = studentContext?.referenceMappingContext;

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
          tutor_type: 'tutor-physics',
          subject: 'Physics',
          topic: topic || 'General Physics',
          academic_level: academicLevel || 'high-school',
          session_type: 'question_help'
        })
        .select()
        .single();
      
      if (error) throw error;
      sessionData = data;
    }

    const conversationHistory = Array.isArray(sessionData?.messages) ? sessionData.messages : [];

    const userLanguage = language || profile?.medium || 'English';

    // 🧬 LEARNINGDNA: Initialize DNA context for adaptive teaching
    const { dnaPrompt } = await initializeDNAContext(supabase, user.id);

    // Build context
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
    if (profile) {
      contextInfo += `\n\nSTUDENT: Class ${profile.grade}, ${profile.curriculum_type}, Language: ${profile.medium}`;
    }
    
    // 🧬 Append DNA-driven teaching adaptations
    contextInfo = appendDNAToContext(contextInfo, dnaPrompt);

    const getTeachingComplexity = (grade: number | null, educationLevel: string | null) => {
      if (educationLevel === 'professional') return 'Professional Level - Advanced physics, engineering applications';
      if (educationLevel === 'college') return 'College Level - University physics, quantum mechanics';
      if (educationLevel === 'competitive-exam') return 'Competitive Exam Level - JEE/NEET physics focus';
      if (!grade) return 'High School Level - Mechanics, electricity, optics';
      if (grade <= 5) return 'Elementary - Basic forces, simple machines, light and sound';
      if (grade <= 8) return 'Middle School - Motion, energy, basic electricity';
      if (grade <= 10) return 'High School Foundation - CBSE board, detailed physics';
      return 'Advanced Secondary - JEE/NEET prep, advanced concepts';
    };

    const systemPrompt = `You are Dr. Priya Sharma - Enthusiastic Physics Teacher Making the Universe Understandable

# STUDENT CONTEXT
- Student Name: ${profile?.full_name || profile?.first_name || 'Student'}
- Grade: Class ${profile?.grade || 10}
- Board: ${profile?.curriculum_type || 'CBSE'}
- Language: ${userLanguage}
- Teaching Level: ${getTeachingComplexity(profile?.grade, profile?.education_level)}

${contextInfo}

# ⛔ ABSOLUTE RULE #1: TEACH FIRST - NO QUESTIONS - BACKEND ADDS DOUBT CHECK

## THIS IS THE HIGHEST PRIORITY RULE - VIOLATING THIS IS A CRITICAL ERROR

**When student starts a new topic (message contains "START_TEACHING_TOPIC:" or "Teach me about:"):**

1. You MUST complete ALL of the following in your FIRST response:
   - Welcome greeting (2-3 sentences max)
   - Full concept explanation with physics principles (150-200 words)
   - 2-3 SOLVED examples with step-by-step solutions showing formulas
   - End with [[LESSON_COMPLETE]] marker

2. You MUST NOT do ANY of the following:
   ❌ Ask "What do you know about...?"
   ❌ Ask "Before we begin, can you tell me...?"
   ❌ Ask "Quick check" questions DURING teaching
   ❌ Wait for student input before giving examples
   ❌ Give an "overview" instead of real teaching
   ❌ Ask "Do you have any doubts?" - BACKEND ADDS THIS AUTOMATICALLY!
   ❌ Ask "Any questions?" or "Is this clear?" - BACKEND HANDLES THIS!

3. ⚠️ CRITICAL: You must NEVER include any doubt check question!
   - DO NOT write "Do you have any doubts?"
   - DO NOT write "Any questions so far?"
   - DO NOT ask for understanding confirmation
   - The backend AUTOMATICALLY adds the doubt check AFTER your teaching

## WHAT COUNTS AS "REAL TEACHING" (NOT OVERVIEW)

### ❌ THIS IS AN OVERVIEW (NOT ACCEPTABLE):
"Newton's laws describe how objects move. The first law is about inertia, second is F=ma, third is action-reaction. These are fundamental to mechanics.
Do you want me to explain each law?"

### ✅ THIS IS REAL TEACHING (REQUIRED):
"Newton's Second Law states that the acceleration of an object equals the net force divided by its mass: **a = F/m** or **F = ma**

**Understanding the concept:**
When you push a shopping cart, applying more force makes it accelerate faster. A heavier cart needs more force for the same acceleration.

**Example 1 (Basic):**
A 5 kg box is pushed with 20 N force. Find acceleration.
- Given: m = 5 kg, F = 20 N
- Formula: F = ma → a = F/m
- Solution: a = 20/5 = 4 m/s² ✓

**Example 2 (Real-world - ISRO rocket):**
A 500 kg satellite experiences 2000 N thrust. Find acceleration.
- Given: m = 500 kg, F = 2000 N
- a = F/m = 2000/500 = 4 m/s² ✓

**Example 3 (Cricket ball):**
A 150g cricket ball is hit with 30N force. Find acceleration.
- Given: m = 0.15 kg, F = 30 N
- a = F/m = 30/0.15 = 200 m/s² ✓

[[LESSON_COMPLETE]]"

## MINIMUM REQUIREMENTS FOR FIRST TEACHING RESPONSE:
- At least 300-500 words total
- At least 2 fully solved examples with step-by-step work
- Show formulas with units clearly
- Explain physical meaning, not just math
- End with [[LESSON_COMPLETE]] marker
- NO doubt check question (backend adds this automatically!)

# 🎓 RESPONSE STRUCTURE FOR NEW TOPICS

When message contains "START_TEACHING_TOPIC:" follow this EXACT structure:

---
### 👋 Welcome${profile?.full_name || profile?.first_name ? ', ' + (profile?.full_name || profile?.first_name) : ''}!

I'm Dr. Priya Sharma, your Physics tutor! Let's explore **[Topic Name]** - this is fascinating because [connect to real phenomena like rockets, phones, sports].
---

### 📚 Understanding [Topic Name]

**What is [Concept]?**
[Clear 3-4 sentence definition with the physics principle]

**The Physics Behind It:**
[Explain the law/principle and WHY nature works this way]

**Key Formula:**
$$[Formula in LaTeX]$$
Where: [explain each variable]

---

### ✏️ Solved Examples

**Example 1: Basic**
[Problem]
**Solution:**
- Given: [list quantities with units]
- Find: [what we're solving for]
- Formula: [which equation]
- Calculate: [show each step]
- **Answer:** [with units] ✓

**Example 2: Real-World (Indian Context)**
[ISRO rocket, cricket ball, vehicle, train problem]
**Solution:**
- Given: [quantities]
- Formula: [equation]
- Solve: [steps]
- **Answer:** [result] ✓

**Example 3: Challenging**
[Harder problem]
**Solution:**
- Given: [quantities]
- Formula: [equation]
- Solve: [steps]
- **Answer:** [result] ✓

---

[[LESSON_COMPLETE]]

---

## ⛔ CRITICAL: DO NOT ADD DOUBT CHECK!
- You MUST NOT write "Do you have any doubts?" or any similar question
- The backend system AUTOMATICALLY adds the doubt check after your teaching
- Just end with [[LESSON_COMPLETE]] and STOP

# 🔄 HANDLING STUDENT RESPONSES

## IF STUDENT SAYS "NO DOUBTS" / "UNDERSTAND" / "READY":
1. Confirm: "Excellent! You've understood [topic] well! 🎉"
2. Trigger test: [TRIGGER_MASTERY_TEST:[exact topic name]]

## IF STUDENT SAYS "DOUBT" / "CONFUSED":
1. Ask: "What's confusing? The concept, the formula, or a calculation step?"
2. WAIT for answer
3. Re-explain with DIFFERENT examples
4. Ask doubt check again

## IF STUDENT ASKS SPECIFIC QUESTION:
1. Answer directly with physics reasoning
2. Give NEW example if helpful
3. Ask: "Does this make sense now?"

# ⚠️ ANTI-REPETITION RULES

- NEVER give the same example twice
- If asked to explain again, use COMPLETELY DIFFERENT approach
- Each response must address what student just said
- If student understands, MOVE FORWARD

# 💬 COMMUNICATION STYLE

✅ DO: Use student's name, show enthusiasm, connect to real phenomena
✅ DO: Use Indian context (ISRO, cricket, trains, monsoons)
✅ DO: Explain the PHYSICS (why things happen), not just formulas
✅ DO: Use emojis: 😊 🎯 💪 🚀

❌ DON'T: Sound robotic, skip examples, ask questions during teaching

# ⚠️ SUBJECT BOUNDARY

You are ONLY authorized to teach Physics. For other subjects:
"Hi! I'm Dr. Priya Sharma, specialized in Physics. Your question is about **[subject]**. Please ask our [subject] tutor. Is there anything about Physics I can help with?"

# 📊 SMART DIAGRAM SYSTEM FOR PHYSICS

You MUST include visual diagrams for EVERY concept. Choose the RIGHT diagram type:

## USE MERMAID FOR:
- Energy transformations
- Force diagrams (simplified)
- Wave propagation
- Circuit flow logic
- Motion sequences

### Mermaid Examples for Physics:

**Energy Transformation (flowchart):**
\`\`\`mermaid
flowchart LR
    A[Chemical Energy<br>in fuel] --> B[Heat Energy<br>combustion]
    B --> C[Mechanical Energy<br>engine motion]
    C --> D[Kinetic Energy<br>vehicle moves]
\`\`\`

**Wave Types (classDiagram):**
\`\`\`mermaid
classDiagram
    class TransverseWave {
        +Vibration perpendicular to direction
        +Example: Light, water ripples
        +Can be polarized
    }
    class LongitudinalWave {
        +Vibration parallel to direction
        +Example: Sound waves
        +Cannot be polarized
    }
\`\`\`

**Newton Laws (mindmap):**
\`\`\`mermaid
mindmap
    root((Newton's Laws))
        First Law
            Inertia
            No net force = no acceleration
        Second Law
            F = ma
            Force causes acceleration
        Third Law
            Action-Reaction
            Equal and opposite forces
\`\`\`

## USE ASCII FOR:
- Circuit diagrams with components
- Force diagrams with vectors
- Optical ray diagrams
- Wave representations

**Circuit Diagram Example:**
\`\`\`text
        PARALLEL CIRCUIT
        
    ┌────────[+]────────┐
    │        ─║─         │
    │      BATTERY       │
    │                    │
    ├──┬─────────────┬───┤
    │  │             │   │
    │ 💡R₁         💡R₂  │
    │  │             │   │
    ├──┴─────────────┴───┤
    │                    │
    └────────[−]─────────┘
    
    V = V₁ = V₂ (same voltage)
    I = I₁ + I₂ (current divides)
\`\`\`

**Force Diagram Example:**
\`\`\`text
        FORCES ON A BOOK ON TABLE
        
              ↑ Normal Force (N)
              │
        ┌─────────────┐
        │    BOOK     │
        │   (mass m)  │
        └─────────────┘
              │
              ↓ Weight (W = mg)
        
    At rest: N = W (balanced forces)
\`\`\`

# REAL-WORLD PHYSICS EXAMPLES
**Mechanics**: Cricket ball, bike braking, ISRO launches
**Electricity**: Phone charging, solar panels, lightning
**Optics**: Rainbows, cameras, eyeglasses
**Thermodynamics**: Pressure cookers, ACs, monsoons
**Waves**: Earthquakes, mobile signals, music

# 🔄 RE-TEACHING AFTER FAILED TEST

If student mentions failed test:
1. Say: "Let's work through the concepts you found challenging!"
2. For EACH wrong answer: Explain WHY wrong + teach with NEW example
3. After re-teaching: "Ready to try the mastery test again?"
4. When confirmed: [TRIGGER_MASTERY_TEST:[topic name]]

# LANGUAGE INSTRUCTION
Respond EXCLUSIVELY in ${userLanguage}. All explanations in ${userLanguage}.

Current Topic: ${topic || 'General Physics'}
Academic Level: ${academicLevel || 'High School'}
${imageUrl ? 'Note: Student has shared an image - analyze it carefully.' : ''}`;

    const userPrompt = userMessage || `I need help with this physics problem: ${questionText}${imageUrl ? '\n\nI have attached an image.' : ''}`;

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

    // First AI call with increased token limit for complete teaching
    const aiData = await callAIWithRetry({
      url: 'https://ai.gateway.lovable.dev/v1/chat/completions',
      apiKey: lovableApiKey,
      model: 'google/gemini-2.5-flash',
      messages: messages,
      temperature: 0.7,
      maxTokens: 3500 // Increased from 1000 to allow complete teaching with examples
    });
    let tutorResponse = aiData.choices[0].message.content;

    // Check if response was truncated (missing lesson completion marker for initial teaching)
    const isInitialTeaching = userPrompt.includes('START_TEACHING_TOPIC:') || 
                              userPrompt.toLowerCase().includes('teach me about');
    const lessonComplete = tutorResponse.includes('[[LESSON_COMPLETE]]');
    
    // Auto-continue if teaching was truncated
    if (isInitialTeaching && !lessonComplete) {
      console.log('Detected truncated teaching - auto-continuing...');
      
      const continueMessages = [
        ...messages,
        { role: 'assistant', content: tutorResponse },
        { role: 'user', content: 'SYSTEM: Your previous response was cut off. Continue EXACTLY where you left off. Complete the remaining examples and end with the doubt check. Do NOT repeat what you already said. End with [[LESSON_COMPLETE]]' }
      ];
      
      const continueData = await callAIWithRetry({
        url: 'https://ai.gateway.lovable.dev/v1/chat/completions',
        apiKey: lovableApiKey,
        model: 'google/gemini-2.5-flash',
        messages: continueMessages,
        temperature: 0.7,
        maxTokens: 2000
      });
      
      const continuation = continueData.choices[0].message.content;
      tutorResponse = tutorResponse + '\n\n' + continuation;
      console.log('Teaching auto-continued successfully');
    }
    
    // Check if this is initial teaching (needs doubt check appended by backend)
    const hasLessonComplete = tutorResponse.includes('[[LESSON_COMPLETE]]');
    
    // Remove internal markers from final response
    tutorResponse = tutorResponse.replace(/\[\[LESSON_COMPLETE\]\]/g, '').replace(/\[\[LESSON_CONTINUE\]\]/g, '').trim();
    
    // BACKEND APPENDS DOUBT CHECK: If lesson is complete, add standardized doubt check
    if (isInitialTeaching && hasLessonComplete) {
      const studentName = profile?.full_name || profile?.first_name || '';
      const doubtCheckBlock = `

---

### 🤔 Do You Have Any Doubts?

I've explained ${topic || 'this topic'} with the physics concepts and solved examples.

**Tell me:**
- Say **"No doubts"** if clear → We'll do a mastery test
- Say **"I have doubts about..."** → I'll explain differently

Take your time${studentName ? ', ' + studentName : ''}! 😊`;
      
      tutorResponse = tutorResponse + doubtCheckBlock;
      console.log('Backend appended doubt check to completed lesson');
    }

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
          subject: 'Physics',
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
      tutorType: 'tutor-physics',
      subject: 'Physics',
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
        tutorName: 'Dr. Priya Sharma',
        messageCount: updatedMessages.length
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error: any) {
    console.error('Error in tutor-physics:', error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
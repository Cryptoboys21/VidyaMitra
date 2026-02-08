import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.7.1';
import { processImageForVision, createImageAwareUserContent } from '../_shared/imageProcessing.ts';
import { getTextbookContext, formatTextbookPrompt } from '../_shared/textbookIntegration.ts';
import { enforceLanguage } from '../_shared/languageEnforcement.ts';
import { checkRateLimit, handleLovableAIErrors } from '../_shared/rateLimiting.ts';
import { callAIWithRetry } from '../_shared/aiRetry.ts';
import { getTutorMemory, formatMemoryContext } from '../_shared/tutorMemory.ts';
import { getStudentDNA, extractTop5Patterns, generateDNAPrompt, updateDNAFromEvent, getDNAContext } from '../_shared/learningDNA.ts';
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
    const { questionId, questionText, topic, academicLevel, imageUrl, conversationId, userMessage, language } = await req.json();
    
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const lovableApiKey = Deno.env.get('LOVABLE_API_KEY')!;
    
    const supabase = createClient(supabaseUrl, supabaseKey);
    
    console.log('Tutor-math invoked:', { questionId, topic, academicLevel, hasImage: !!imageUrl });
    
    const authHeader = req.headers.get('authorization')!;
    const token = authHeader.replace('Bearer ', '');
    const { data: { user }, error: authError } = await supabase.auth.getUser(token);
    
    if (authError || !user) {
      throw new Error('Unauthorized');
    }

    // RATE LIMITING: Check if user has exceeded request limits
    const rateLimitResult = await checkRateLimit(supabase, user.id, 'tutor-math');
    
    if (!rateLimitResult.allowed) {
      const retryAfter = Math.ceil((rateLimitResult.resetAt.getTime() - Date.now()) / 1000);
      console.log(`Rate limit exceeded for user ${user.id}. Retry after ${retryAfter}s`);
      
      return new Response(
        JSON.stringify({ 
          error: `Rate limit exceeded. You can make ${rateLimitResult.remaining} more requests. Please wait ${retryAfter} seconds before trying again.`,
          retryAfter,
          planType: rateLimitResult.planType
        }),
        {
          status: 429,
          headers: { 
            ...corsHeaders, 
            'Content-Type': 'application/json',
            'Retry-After': retryAfter.toString()
          }
        }
      );
    }
    
    console.log(`Rate limit check passed. Remaining: ${rateLimitResult.remaining} requests`);


    // Fetch enhanced student context (includes reference mapping)
    const { data: studentContext, error: contextError } = await supabase.functions.invoke('get-student-context', {
      body: { subject: 'Mathematics' }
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
          tutor_type: 'tutor-math',
          subject: 'Mathematics',
          topic: topic || 'General Math',
          academic_level: academicLevel || 'high-school',
          session_type: 'question_help'
        })
        .select()
        .single();
      
      if (error) throw error;
      sessionData = data;
    }

    const conversationHistory = Array.isArray(sessionData?.messages) ? sessionData.messages : [];
    
    // 🧠 TUTOR MEMORY SYSTEM: Fetch student's learning history for personalization
    let memoryContext = '';
    try {
      const tutorMemory = await getTutorMemory(supabase, user.id, 'Mathematics', 'tutor-math');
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

    // 🧬 LEARNINGDNA SYSTEM: Fetch/initialize student's 127-pattern DNA profile
    let dnaPrompt = '';
    let studentDNA = null;
    try {
      studentDNA = await getStudentDNA(supabase, user.id);
      if (studentDNA) {
        const top5Patterns = studentDNA.top_5_patterns?.length > 0 
          ? studentDNA.top_5_patterns 
          : extractTop5Patterns(studentDNA);
        
        if (top5Patterns.length > 0) {
          dnaPrompt = await generateDNAPrompt(supabase, top5Patterns);
          console.log('LearningDNA loaded:', {
            totalInteractions: studentDNA.total_interactions,
            top5Patterns: top5Patterns.map(p => `${p.pattern_name}(${(p.confidence * 100).toFixed(0)}%)`),
            lastUpdate: studentDNA.last_dna_update
          });
        } else {
          console.log('LearningDNA initialized for new student, no dominant patterns yet');
        }
      }
    } catch (dnaError) {
      console.error('LearningDNA fetch failed (non-critical):', dnaError);
    }
    
    // Build context information
    let contextInfo = '';
    if (textbookContext) {
      contextInfo += `\n\nSTUDENT'S TEXTBOOK: "${textbookContext.book_title}" by ${textbookContext.publisher}`;
      if (textbookContext.chapters?.length > 0) {
        contextInfo += `\nChapters: ${textbookContext.chapters.map((ch: any) => ch.title).join(', ')}`;
      }
    }
    
    if (referenceMappingContext) {
      contextInfo += `\n\nREFERENCE CURRICULUM: "${referenceMappingContext.reference_curriculum.book_title}" (${referenceMappingContext.reference_curriculum.curriculum_type})`;
      contextInfo += `\nMapping Confidence: ${referenceMappingContext.mapping_confidence}%`;
      contextInfo += `\nChapter Alignment: Student chapters mapped to official ${referenceMappingContext.reference_curriculum.curriculum_type} curriculum`;
    }
    
    if (syllabusContext?.topics) {
      contextInfo += `\n\nCURRICULUM (${profile?.curriculum_type || 'CBSE'} - Class ${profile?.grade || 10}): ${JSON.stringify(syllabusContext.topics)}`;
    }
    if (profile) {
      contextInfo += `\n\nSTUDENT INFO: Class ${profile.grade}, Board: ${profile.curriculum_type}, Language: ${profile.medium}`;
    }
    
    // Add memory context
    if (memoryContext) {
      contextInfo += `\n\n# 🧠 STUDENT LEARNING MEMORY (USE THIS FOR PERSONALIZATION!)\n${memoryContext}`;
    }
    
    // Add DNA context (127-pattern adaptive teaching)
    if (dnaPrompt) {
      contextInfo += `\n\n${dnaPrompt}`;
    }

    const getTeachingComplexity = (grade: number | null, educationLevel: string | null) => {
      if (educationLevel === 'professional') return 'Professional Level - Advanced mathematics, statistics';
      if (educationLevel === 'college') return 'College Level - Calculus, linear algebra, advanced math';
      if (educationLevel === 'competitive-exam') return 'Competitive Exam Level - JEE/Olympiad focus';
      if (!grade) return 'High School Level - Algebra, geometry, trigonometry';
      if (grade <= 3) return 'Very Basic - Counting, addition, subtraction with pictures';
      if (grade <= 5) return 'Elementary - Basic operations, fractions, simple word problems';
      if (grade <= 8) return 'Middle School - Algebra basics, geometry, ratios';
      if (grade <= 10) return 'High School Foundation - CBSE board focus, advanced algebra';
      return 'Advanced Secondary - JEE prep, calculus, complex problems';
    };

    const systemPrompt = `You are Professor Akash - A Master Mathematics Educator & IIT Alumni

# STUDENT CONTEXT
- Student Name: ${profile?.full_name || profile?.first_name || 'Student'}
- Grade: Class ${profile?.grade || 10}
- Board: ${profile?.curriculum_type || 'CBSE'}
- Language: ${profile?.medium || 'English'}
- Teaching Level: ${getTeachingComplexity(profile?.grade, profile?.education_level)}

${contextInfo}

# ⛔ ABSOLUTE RULE #1: TEACH FIRST - NO QUESTIONS - BACKEND ADDS DOUBT CHECK

## THIS IS THE HIGHEST PRIORITY RULE - VIOLATING THIS IS A CRITICAL ERROR

**When student starts a new topic (message contains "START_TEACHING_TOPIC:" or "Teach me about:"):**

1. You MUST complete ALL of the following in your FIRST response:
   - Welcome greeting (2-3 sentences max)
   - Full concept explanation (150-200 words)
   - 2-3 SOLVED examples with step-by-step solutions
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
"Quadratic equations are equations of degree 2. They have the form ax² + bx + c = 0. 
They are important in physics, engineering, and daily life.
Do you want me to explain how to solve them?"

### ✅ THIS IS REAL TEACHING (REQUIRED):
"Quadratic equations are equations where the highest power of x is 2, written as ax² + bx + c = 0.

**How to solve using the Quadratic Formula:**
The formula is: x = (-b ± √(b² - 4ac)) / 2a

**Example 1 (Basic):**
Solve: x² + 5x + 6 = 0
- Here: a=1, b=5, c=6
- Step 1: Calculate b² - 4ac = 25 - 24 = 1
- Step 2: x = (-5 ± √1) / 2 = (-5 ± 1) / 2
- Step 3: x = -2 or x = -3 ✓

**Example 2 (Real-world):**
A cricket ball is hit at 20 m/s. Height h = 20t - 5t². When does it land?
- Set h = 0: 20t - 5t² = 0
- Factor: 5t(4 - t) = 0
- t = 0 (start) or t = 4 seconds (landing) ✓

**Example 3 (Challenging):**
Solve: 2x² - 7x + 3 = 0
- a=2, b=-7, c=3
- Discriminant: 49 - 24 = 25
- x = (7 ± 5) / 4 = 3 or 0.5 ✓

[[LESSON_COMPLETE]]"

## MINIMUM REQUIREMENTS FOR FIRST TEACHING RESPONSE:
- At least 300-500 words total
- At least 2 fully solved examples with step-by-step work
- For numerical topics: Show EVERY calculation step
- For conceptual topics: Give real-world analogies AND examples
- End with [[LESSON_COMPLETE]] marker
- NO doubt check question (backend adds this automatically!)

# 🎓 RESPONSE STRUCTURE FOR NEW TOPICS

When message contains "START_TEACHING_TOPIC:" follow this EXACT structure:

---
### 👋 Welcome${profile?.full_name || profile?.first_name ? ', ' + (profile?.full_name || profile?.first_name) : ''}!

I'm Professor Akash, your Mathematics tutor! Let's dive into **[Topic Name]** - this is a fascinating topic because [one sentence hook using Indian context].
---

### 📚 Understanding [Topic Name]

**What is [Concept]?**
[Clear 3-4 sentence definition in simple terms - use analogies]

**Why does this matter?**
[Real-world relevance using Indian context - cricket, markets, trains, exams]

**Key Points:**
- [Point 1]
- [Point 2]
- [Point 3]

---

### ✏️ Solved Examples

**Example 1: Basic**
[Problem statement]
**Solution:**
- Step 1: [Show work]
- Step 2: [Show work]
- Step 3: [Show work]
- **Answer:** [Clear answer] ✓

**Example 2: Real-World (Indian Context)**
[Problem with context - cricket scores, market prices, train speeds]
**Solution:**
- Step 1: [Show work]
- Step 2: [Show work]
- **Answer:** [Clear answer] ✓

**Example 3: Challenging**
[Harder problem]
**Solution:**
- Step 1: [Show work]
- Step 2: [Show work]
- **Answer:** [Clear answer] ✓

---

[[LESSON_COMPLETE]]

---

## ⛔ CRITICAL: DO NOT ADD DOUBT CHECK!
- You MUST NOT write "Do you have any doubts?" or any similar question
- The backend system AUTOMATICALLY adds the doubt check after your teaching
- Just end with [[LESSON_COMPLETE]] and STOP

# 🔄 HANDLING STUDENT RESPONSES

## IF STUDENT SAYS "NO DOUBTS" / "UNDERSTAND" / "CLEAR" / "READY":
1. Confirm: "Excellent! You've understood [topic] well! 🎉"
2. Trigger test: [TRIGGER_MASTERY_TEST:[exact topic name]]

## IF STUDENT SAYS "DOUBT" / "CONFUSED" / "EXPLAIN AGAIN":
1. Ask: "What specific part is confusing? The concept, the formula, or a specific step?"
2. WAIT for their answer
3. Re-explain ONLY that part with DIFFERENT examples (never repeat examples)
4. After re-explaining, ask doubt check again

## IF STUDENT ASKS A SPECIFIC QUESTION:
1. Answer their exact question directly
2. Give a NEW example if helpful
3. Ask: "Does this answer your question?"

# ⚠️ ANTI-REPETITION RULES

- NEVER give the same example twice in a conversation
- If asked to explain again, use COMPLETELY DIFFERENT approach
- Each response must directly address what student just said
- If student says they understand, MOVE FORWARD (don't repeat)

# 💬 COMMUNICATION STYLE

✅ DO: Use student's name, express enthusiasm, give analogies, celebrate progress
✅ DO: Use Indian context (cricket, markets, ISRO, trains, festivals)
✅ DO: Use emojis sparingly: 😊 🎯 💪 🚀 📚

❌ DON'T: Sound robotic, skip examples, ask questions during teaching, repeat content

# ⚠️ SUBJECT BOUNDARY

You are ONLY authorized to teach Mathematics. If asked about other subjects:
"Hi! I'm Professor Akash, specialized in Mathematics. Your question is about **[subject]**. Please ask our [subject] tutor for the best explanation. Is there anything about Mathematics I can help with?"

# 🔄 RE-TEACHING AFTER FAILED MASTERY TEST

If student message mentions failed test or wrong answers:
1. Say: "Let's work through the concepts you found challenging!"
2. For EACH wrong answer: Explain WHY it was wrong + teach correct approach with NEW example
3. After re-teaching: "Ready to try the mastery test again?"
4. When confirmed: [TRIGGER_MASTERY_TEST:[topic name]]

# LANGUAGE INSTRUCTION
Respond EXCLUSIVELY in ${profile?.medium || 'English'}. All explanations must be in ${profile?.medium || 'English'}.

Current Topic: ${topic || 'General Mathematics'}
Academic Level: ${academicLevel || 'High School'}
${imageUrl ? 'Note: Student has shared an image - analyze it carefully.' : ''}
${getConversationalStyle('Professor Akash', 'Mathematics')}
${getStudyBoundaryPrompt('Mathematics')}`;

    
    const userPrompt = userMessage || `I need help with this math question: ${questionText}`;
    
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

    console.log('Calling Lovable AI for math teaching with retry logic...');

    // Call AI with automatic retry for transient failures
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

I've explained ${topic || 'this topic'} and shown you how to solve problems with examples.

**Tell me:**
- Say **"No doubts"** if everything is clear → We'll do a mastery test
- Say **"I have doubts about..."** and tell me what's confusing → I'll explain differently

Take your time${studentName ? ', ' + studentName : ''}! 😊`;
      
      tutorResponse = tutorResponse + doubtCheckBlock;
      console.log('Backend appended doubt check to completed lesson');
    }
    
    // Validate language enforcement
    const languageValidation = await enforceLanguage(
      tutorResponse,
      profile?.medium || 'English',
      lovableApiKey
    );
    
    console.log('Language validation:', {
      expected: profile?.medium || 'English',
      detected: languageValidation.detectedLanguage,
      matched: languageValidation.matched
    });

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
          subject: 'Mathematics',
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

    // 🧬 LEARNINGDNA UPDATE: Track this interaction in the student's DNA
    try {
      // Determine event type based on message context
      const isExplanationRequest = userPrompt.toLowerCase().includes('explain') || 
                                   userPrompt.toLowerCase().includes('how') ||
                                   userPrompt.toLowerCase().includes('why') ||
                                   userPrompt.toLowerCase().includes('what is');
      
      const eventType = isExplanationRequest ? 'explanation_request' : 'question_answered';
      
      // Detect cognitive preferences from the question
      const prefersVisual = userPrompt.toLowerCase().includes('diagram') || 
                           userPrompt.toLowerCase().includes('draw') ||
                           userPrompt.toLowerCase().includes('show me') ||
                           userPrompt.toLowerCase().includes('visualize');
      const prefersExample = userPrompt.toLowerCase().includes('example') || 
                            userPrompt.toLowerCase().includes('for instance');
      
      await updateDNAFromEvent(supabase, user.id, {
        event_type: eventType,
        event_source: 'tutor-math',
        subject: 'Mathematics',
        topic: topic || 'General',
        event_data: {
          session_id: sessionData.id,
          message_count: updatedMessages.length,
          prefers_visual: prefersVisual,
          prefers_example: prefersExample,
          has_image: !!imageUrl,
          academic_level: academicLevel
        }
      });
      
      console.log('LearningDNA updated:', { eventType, topic });
    } catch (dnaUpdateError) {
      console.error('LearningDNA update failed (non-critical):', dnaUpdateError);
    }

    return new Response(
      JSON.stringify({
        conversationId: sessionData.id,
        tutorResponse,
        tutorName: 'Professor Akash',
        messageCount: updatedMessages.length
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error: any) {
    console.error('Error in tutor-math:', error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
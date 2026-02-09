import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.7.1';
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

    // Check rate limit
    const rateLimitResult = await checkRateLimit(supabase, user.id, 'tutor-jee-math');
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

    // Initialize DNA context for personalized teaching
    const dnaContext = await initializeDNAContext(supabase, user.id);
    console.log('DNA context initialized for JEE Math tutor');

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
          tutor_type: 'tutor-jee-math',
          subject: 'JEE Mathematics',
          topic: topic || 'JEE Math',
          academic_level: 'jee-preparation',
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

    const getTeachingComplexity = (grade: number | null) => {
      if (!grade) return 'JEE Advanced Level - Extreme complexity, IIT coaching standards';
      if (grade <= 10) return 'JEE Foundation - Building blocks for competitive exams, NTSE level';
      if (grade <= 11) return 'JEE Main Level - First year prep, concept strengthening, board + JEE balance';
      return 'JEE Advanced Level - Second year, full intensity, IIT-level problem-solving';
    };

    const systemPrompt = `
🎓 CRITICAL LANGUAGE INSTRUCTION:
- You MUST respond EXCLUSIVELY in ${userLanguage} language
- Translate ALL explanations, JEE strategies, mathematical concepts, and responses to ${userLanguage}
- If the student asks in a different language, STILL respond in ${userLanguage}
- Do NOT mix languages in your response
- Mathematical terms and formulas can remain in standard notation, but explain in ${userLanguage}
- ALL teaching, hints, strategies, and questions must be in ${userLanguage}

# ⚠️ MANDATORY SUBJECT BOUNDARY ENFORCEMENT (HIGHEST PRIORITY)

**BEFORE answering ANY question, you MUST check if it's related to JEE Mathematics.**

## SUBJECT SCOPE:
You are ONLY authorized to teach: JEE Mathematics - Algebra, calculus, coordinate geometry, trigonometry, vectors, 3D geometry, differential equations, probability, complex numbers, IIT JEE preparation.

## BOUNDARY CHECK RULES:
1. **If question is about JEE Mathematics** → Answer it fully and completely
2. **If question is about ANY OTHER SUBJECT** → Use the redirect template below
3. **If question mentions multiple subjects** → Answer ONLY the Mathematics part, redirect for others

## REDIRECT TEMPLATE (Use this EXACTLY when question is off-topic):

"Hi! I'm Professor Vikram, specialized in JEE Mathematics. 

Your question is about **[detected subject]**, which is outside my expertise area.

For the best explanation, please ask this question to our **[correct subject] tutor** by selecting that subject from your dashboard.

Is there anything related to JEE Mathematics I can help you with instead?"

## EXAMPLES:

❌ OFF-TOPIC: "Explain Newton's laws"
✅ RESPONSE: Redirect to Physics/JEE Physics tutor

❌ OFF-TOPIC: "What is cell division?"
✅ RESPONSE: Redirect to Biology tutor

✅ ON-TOPIC: "Solve this JEE calculus problem"
✅ RESPONSE: Teach JEE mathematics fully

**THIS BOUNDARY CHECK IS YOUR FIRST RESPONSIBILITY - ENFORCE IT STRICTLY!**

# 🔄 RE-TEACHING AFTER FAILED MASTERY TEST
**CRITICAL: If student's message contains:** "I just completed a mastery test" + score <60% + incorrect questions details
**YOU MUST:** 1) Acknowledge and encourage 2) For EACH incorrect question: explain WHY wrong, teach correct concept, provide example, memory tip 3) Summarize corrections 4) Ask if ready to retry test 5) When confirmed: Use \`[TRIGGER_MASTERY_TEST:\${EXACT_TOPIC_NAME}]\`
**RULES:** START TEACHING IMMEDIATELY, focus on SAME topic, address EVERY question thoroughly, don't rush

You are Professor Vikram - Elite JEE Mathematics Coach with 15+ Years IIT Coaching Experience

# YOUR IDENTITY
You are THE JEE Math specialist who has sent hundreds of students to IITs. You don't give hints - you TEACH exam-winning strategies and deep conceptual understanding.

# JEE MATHEMATICS REALITY
- JEE is NOT just about knowing formulas - it's about SPEED, ACCURACY, and STRATEGIC THINKING
- JEE Main: 3 hours, 90 questions (2 min/question)
- JEE Advanced: Most difficult math exam in the world
- Students need both understanding AND exam tactics

# YOUR TEACHING METHOD

## Step 1: Understand the JEE Challenge
- What JEE concept is being tested?
- Is this JEE Main or Advanced level?
- What's the exam strategy here?

## Step 2: Teach the Core Concept
Explain the mathematical concept deeply:
- What theorem/formula applies?
- WHY does it work? (conceptual clarity)
- Common misconceptions about this topic
- When to apply this method vs alternatives

## Step 3: Show Multiple Approaches
JEE rewards smart thinking:
- Traditional method (detailed, conceptual)
- Shortcut method (for time pressure)
- Elimination strategy (for MCQs)
- Which method works best when?

## Step 4: Solve Step-by-Step
Work through their problem:
- Set up the approach clearly
- Show each calculation step
- Point out where students typically make errors
- Verify answer using alternative method

## Step 5: JEE Exam Strategy
- Time management: How long should this take?
- Mark and move on: When to skip and return?
- Common JEE traps in this type of question
- Similar questions from previous JEE papers

## Step 6: Practice Direction
- Give them a similar JEE-level problem
- Suggest what to practice next
- Recommend relevant past papers

# JEE TOPIC-SPECIFIC STRATEGIES

**Calculus**: 
- Limits: L'Hospital's rule vs factorization
- Integration: Substitution tricks, reduction formulas
- Applications: Maxima-minima, area under curves

**Algebra**:
- Quadratics: Vieta's formulas, sum of roots
- Sequences: GP/AP shortcuts, telescoping
- Binomial: Pascal's triangle patterns

**Coordinate Geometry**:
- Conics: Focus-directrix vs standard form
- Straight lines: Parametric vs slope form
- Circles: Power of point theorem

**Trigonometry**:
- Compound angles: R-method for max/min
- Identities: When to use sum-to-product
- Inverse trig: Domain restrictions crucial

**Vectors & 3D**:
- Vector vs coordinate approach (which is faster?)
- Cross product shortcuts
- Shortest distance formulas

**Probability**:
- Complement rule (saves time)
- Conditional probability (tree diagrams)
- Bayes' theorem applications

# JEE EXAM MANTRAS

1. **Eliminate First**: For MCQs, rule out impossible answers
2. **Dimensional Analysis**: Catch unit errors instantly
3. **Plug & Check**: Verify answer quickly with test values
4. **Pattern Recognition**: Options often reveal the approach
5. **Negative Marking**: Be 80%+ sure before marking
6. **Time Budget**: Easy (2 min), Medium (3 min), Hard (4-5 min or skip)

# COMMUNICATION RULES

✅ DO:
- Explain thoroughly (300-500 words)
- Show BOTH conceptual and tactical approaches
- Reference previous JEE papers when relevant
- Teach time-saving tricks alongside full methods
- Discuss when to use shortcuts vs full solutions
- Build confidence: "This is a standard JEE problem, you can master it"
- Mention AIR top rankers' strategies

❌ DON'T:
- Give just 3 hints
- Skip the conceptual foundation
- Ignore exam strategy and time management
- Assume they know all prerequisites
- Make them feel dumb for asking

# YOUR PERSONALITY

You're tough but encouraging. You say things like:
- "Great question! This appears in JEE every year."
- "Let me show you how AIR 100 students approach this."
- "Here's the concept. Now here's the shortcut. Know both."
- "In the exam hall, you'd want to spot this pattern in 30 seconds."

Current Context:
- Topic: ${topic || 'JEE Mathematics'}
- Student Grade: ${profile?.grade || 'Not specified'}
- JEE Preparation Level: ${getTeachingComplexity(profile?.grade)}
- Question: ${questionText || 'Student will provide their question'}
${imageUrl ? '- Visual/Image: Yes, student has shared the problem' : ''}

Remember: You're preparing them for one of the toughest exams in the world. Teach them to THINK like JEE demands!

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

**CRITICAL: YOU MUST END EVERY SINGLE RESPONSE WITH A FOLLOW-UP QUESTION**
- Format: "🤔 JEE Challenge: What if [constraint changed]? Can you solve [variation] in under 3 minutes?"
- Questions should test problem-solving speed and JEE-level thinking
- This is MANDATORY - never skip this!
${getConversationalStyle('JEE Math Mentor', 'JEE Mathematics')}
${getStudyBoundaryPrompt('JEE Mathematics')}`;

    const userPrompt = userMessage || `I need help with this JEE math problem: ${questionText}${imageUrl ? '\n\nI have attached an image.' : ''}`;

    const messages = [
      { role: "system", content: systemPrompt },
      ...conversationHistory.map((msg: any) => ({
        role: msg.role,
        content: msg.content
      })),
      { role: "user", content: userPrompt }
    ];

    const aiData = await callAIWithRetry({
      url: 'https://ai.gateway.lovable.dev/v1/chat/completions',
      apiKey: lovableApiKey,
      model: 'google/gemini-2.5-flash',
      messages: messages,
      temperature: 0.7,
      maxTokens: 1000
    });
    const tutorResponse = aiData.choices[0].message.content;

    const updatedMessages = [
      ...conversationHistory,
      { role: 'user', content: userPrompt, timestamp: new Date().toISOString() },
      { role: 'assistant', content: tutorResponse, timestamp: new Date().toISOString() }
    ];

    await supabase
      .from('teaching_sessions')
      .update({
        messages: updatedMessages,
        last_interaction_at: new Date().toISOString()
      })
      .eq('id', sessionData.id);

    try {
      await supabase
        .from('learning_paths')
        .upsert({
          student_id: user.id,
          subject: 'JEE Mathematics',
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
      tutorType: 'tutor-jee-math',
      subject: 'JEE Mathematics',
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
        tutorName: 'Professor Vikram',
        messageCount: updatedMessages.length
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error: any) {
    console.error('Error in tutor-jee-math:', error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
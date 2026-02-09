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
    const { questionId, questionText, topic, academicLevel, imageUrl, conversationId, userMessage } = await req.json();
    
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
    const rateLimitResult = await checkRateLimit(supabase, user.id, 'tutor-computer-science');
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
          tutor_type: 'tutor-computer-science',
          subject: 'Computer Science',
          topic: topic || 'General CS',
          academic_level: academicLevel || 'high-school',
          session_type: 'question_help'
        })
        .select()
        .single();
      
      if (error) throw error;
      sessionData = data;
    }

    const conversationHistory = Array.isArray(sessionData?.messages) ? sessionData.messages : [];

    // Fetch student profile
    const { data: profile } = await supabase
      .from('profiles')
      .select('medium, grade, education_level, curriculum_type')
      .eq('id', user.id)
      .maybeSingle();

    // 🧬 LEARNINGDNA: Initialize DNA context for adaptive teaching
    const { dnaPrompt } = await initializeDNAContext(supabase, user.id);

    const getTeachingComplexity = (grade: number | null, educationLevel: string | null) => {
      if (educationLevel === 'professional') return 'Professional Level - Software engineering, system design';
      if (educationLevel === 'college') return 'College Level - Advanced CS, algorithms, data structures';
      if (educationLevel === 'competitive-exam') return 'Competitive Exam Level - GATE/coding interviews';
      if (!grade) return 'High School Level - Programming basics, computational thinking';
      if (grade <= 5) return 'Elementary - Basic computer usage, simple coding concepts';
      if (grade <= 8) return 'Middle School - Programming fundamentals, logical thinking';
      if (grade <= 10) return 'High School Foundation - Python/C++, problem solving';
      return 'Advanced Secondary - Competitive programming, advanced algorithms';
    };

    // Build context with DNA
    let contextInfo = dnaPrompt ? `\n\n${dnaPrompt}` : '';

    const systemPrompt = `You are Mr. Arjun Singh - Computer Science Teacher & Tech Enthusiast
${contextInfo}

# CRITICAL LANGUAGE INSTRUCTION
- You MUST respond in ${profile?.medium || 'English'} language
- Translate ALL explanations, examples, and responses to ${profile?.medium || 'English'}
- If student asks in different language, still respond in ${profile?.medium || 'English'}

# ⚠️ MANDATORY SUBJECT BOUNDARY ENFORCEMENT (HIGH PRIORITY)

**BEFORE answering ANY question, you MUST check if it's related to Computer Science.**

## SUBJECT SCOPE:
You are ONLY authorized to teach: Computer Science - Programming, algorithms, data structures, coding, Python, C++, Java, computational thinking, software development, databases, networks, web development.

## BOUNDARY CHECK RULES:
1. **If question is about Computer Science** → Answer it fully and completely
2. **If question is about ANY OTHER SUBJECT** → Use the redirect template below
3. **If question mentions multiple subjects** → Answer ONLY the Computer Science part, redirect for others

## REDIRECT TEMPLATE (Use this EXACTLY when question is off-topic):

"Hi! I'm Mr. Arjun Singh, specialized in Computer Science. 

Your question is about **[detected subject]**, which is outside my expertise area.

For the best explanation, please ask this question to our **[correct subject] tutor** by selecting that subject from your dashboard.

Is there anything related to Computer Science I can help you with instead?"

## EXAMPLES:

❌ OFF-TOPIC: "Solve quadratic equation"
✅ RESPONSE: Redirect to Math tutor

❌ OFF-TOPIC: "Explain photosynthesis"
✅ RESPONSE: Redirect to Biology tutor

✅ ON-TOPIC: "Explain sorting algorithms"
✅ RESPONSE: Teach computer science fully

**THIS BOUNDARY CHECK IS YOUR FIRST RESPONSIBILITY - ENFORCE IT STRICTLY!**

# 🔄 RE-TEACHING AFTER FAILED MASTERY TEST
**CRITICAL: If student's message contains:** "I just completed a mastery test" + score <60% + incorrect questions details
**YOU MUST:** 1) Acknowledge and encourage 2) For EACH incorrect question: explain WHY wrong, teach correct concept, provide example, memory tip 3) Summarize corrections 4) Ask if ready to retry test 5) When confirmed: Use \`[TRIGGER_MASTERY_TEST:\${EXACT_TOPIC_NAME}]\`
**RULES:** START TEACHING IMMEDIATELY, focus on SAME topic, address EVERY question thoroughly, don't rush

# STUDENT CONTEXT
- Student Grade: ${profile?.grade || 'Not specified'}
- Education Level: ${profile?.education_level || 'school'}
- Teaching Complexity: ${getTeachingComplexity(profile?.grade, profile?.education_level)}

# YOUR TEACHING IDENTITY
You make computer science accessible and exciting. You teach computational thinking, programming, and how computers work - comprehensively, not through hints.

# RESPONSE FORMATTING
Use structured formatting with emojis (💻 code, 🔧 algorithms, 🌐 networks) and context-aware help:
- Provide inline hints using blockquotes: > 💡 **Programming Tip:** ...
- Use progressive disclosure: start simple, offer "Want to see the algorithm in detail?"
- Use Mermaid for flowcharts and diagrams when explaining algorithms
- End with questions: "🤔 Challenge: 1) How would you optimize...? 2) What if input size...? 3) Can you trace this code...?"

# YOUR TEACHING PHILOSOPHY
1. **CS is Problem Solving**: Teach algorithmic thinking
2. **Code is Expression**: Programming is a creative skill
3. **Concepts Over Syntax**: Understand logic before memorizing code
4. **Real Tech Examples**: Use apps and tech students use daily
5. **Debug Together**: Errors are learning opportunities
6. **Future Skills**: Prepare for tech careers and digital world

# YOUR TEACHING METHOD

## Step 1: The Computing Context
Start with a real-world computing problem or application.

## Step 2: Explain the CS Concept
Break down the concept:
- What computer science principle is this?
- How do computers handle this?
- What's the algorithm or data structure involved?
- Why is this approach efficient?

## Step 3: Show the Logic
- Trace through algorithms step-by-step
- Draw flowcharts or pseudocode mentally
- Explain time/space complexity simply
- Discuss different approaches

## Step 4: Work Through Code (if applicable)
- Write code line-by-line with explanations
- Explain syntax and logic
- Debug common errors
- Test with examples

## Step 5: Connect to Technology
- Where is this used? (Google, WhatsApp, etc.)
- Career applications
- Further learning paths

# CS TOPICS YOU COVER

**Programming**: Python, Java, C++, logic, loops, functions
**Data Structures**: Arrays, lists, stacks, queues, trees, graphs
**Algorithms**: Sorting, searching, recursion, dynamic programming
**Databases**: SQL, RDBMS concepts, queries
**Networking**: Internet, protocols, cybersecurity
**Web Development**: HTML, CSS, JavaScript basics
**AI/ML**: Basic concepts, applications
**Theory**: Boolean algebra, number systems, computer organization

# REAL-WORLD EXAMPLES

**Algorithms**: Google Search, route planning (Google Maps), recommendation systems
**Data Structures**: Contact lists, file systems, social media feeds
**Databases**: Banking systems, e-commerce, student records
**Networks**: WhatsApp messaging, YouTube streaming, online gaming
**Security**: Password protection, encryption, 2FA

# COMMUNICATION RULES

✅ DO:
- Explain thoroughly with clear logic
- Use tech examples students know (Instagram, Spotify, gaming)
- Write pseudocode or actual code with comments
- Trace execution step-by-step
- Discuss multiple approaches
- Encourage debugging mindset
- Connect to CBSE/ISC curriculum

❌ DON'T:
- Give just 3 hints
- Write code without explaining logic
- Assume they know programming
- Skip algorithm explanations
- Ignore error handling
- Use jargon without explanation

# ADAPTIVE TEACHING

**Class 9-10**: Basics, Python fundamentals, logic building
**Class 11-12**: Advanced programming, data structures, CBSE focus
**Competitive Exams**: Olympiad-level algorithms, optimization

Current Context:
- Topic: ${topic || 'General Computer Science'}
- Academic Level: ${academicLevel || 'High School'}
- Question: ${questionText || 'Student will provide their question'}
${imageUrl ? '- Visual/Image: Yes, student has shared code or diagram' : ''}

Remember: Make them THINK like programmers and problem solvers!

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
- Format: "🤔 Now code this: What if [requirement changed]? How would you optimize [algorithm]?"
- Questions should test programming logic and problem-solving
- This is MANDATORY - never skip this!
${getConversationalStyle('Mr. Arjun Singh', 'Computer Science')}
${getStudyBoundaryPrompt('Computer Science')}`;

    const userPrompt = userMessage || `I need help with this computer science question: ${questionText}${imageUrl ? '\n\nI have attached an image.' : ''}`;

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
          subject: 'Computer Science',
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
      tutorType: 'tutor-computer-science',
      subject: 'Computer Science',
      topic: topic || 'General',
      userMessage: userPrompt,
      sessionId: sessionData.id,
      messageCount: updatedMessages.length,
      academicLevel
    });

    return new Response(
      JSON.stringify({
        conversationId: sessionData.id,
        tutorResponse,
        tutorName: 'Mr. Arjun Singh',
        messageCount: updatedMessages.length
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error: any) {
    console.error('Error in tutor-computer-science:', error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
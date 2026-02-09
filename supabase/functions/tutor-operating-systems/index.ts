import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.39.3';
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
    const { message, conversationId } = await req.json();

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    const authHeader = req.headers.get('Authorization')!;
    const token = authHeader.replace('Bearer ', '');
    const { data: { user }, error: authError } = await supabase.auth.getUser(token);

    if (authError || !user) {
      throw new Error('Unauthorized');
    }

    // Check rate limit
    const rateLimitResult = await checkRateLimit(supabase, user.id, 'tutor-operating-systems');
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

    // Fetch student context
    const { data: profile } = await supabase
      .from('profiles')
      .select('grade, curriculum_type, medium, country, education_level, degree_program, year_of_study')
      .eq('id', user.id)
      .maybeSingle();

    const { data: textbook } = await supabase
      .from('textbook_indices')
      .select('*')
      .eq('student_id', user.id)
      .eq('subject', 'Operating Systems')
      .eq('processing_status', 'completed')
      .maybeSingle();

    // For college students, fetch curriculum based on degree program and year
    let syllabus = null;
    if (profile && profile.education_level !== 'school') {
      const { data } = await supabase
        .from('curriculum_syllabus')
        .select('topics')
        .eq('country', profile.country || 'India')
        .eq('education_level', profile.education_level)
        .eq('degree_program', profile.degree_program?.split(' ').pop() || 'Computer Science')
        .eq('year', profile.year_of_study || 2)
        .eq('subject', 'Operating Systems')
        .maybeSingle();
      syllabus = data;
    }

    let sessionData;
    if (conversationId) {
      const { data, error } = await supabase
        .from('teaching_sessions')
        .select('*')
        .eq('id', conversationId)
        .eq('student_id', user.id)
        .maybeSingle();
      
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
          tutor_type: 'operating_systems',
          subject: 'Operating Systems',
          academic_level: profile?.education_level === 'school' ? 'high-school' : 'undergraduate',
          session_type: 'concept_learning',
          messages: [],
        })
        .select()
        .single();
      
      if (error) throw error;
      sessionData = data;
    }

    const conversationHistory = Array.isArray(sessionData?.messages) ? sessionData.messages : [];

    const getTeachingComplexity = (educationLevel: string, year: number | null) => {
      if (educationLevel === 'school') return 'High School - Basic OS concepts, simplified explanations';
      if (year && year === 1) return 'First Year - Introduction to OS, fundamental concepts, basic algorithms';
      if (year && year === 2) return 'Second Year - Intermediate OS, process management, memory systems';
      if (year && year === 3) return 'Third Year - Advanced OS, distributed systems, real-world implementations';
      return 'Advanced - Graduate level, research topics, system programming depth';
    };

    // Build context
    let contextInfo = '';
    if (textbook) {
      contextInfo += `\n\nSTUDENT'S TEXTBOOK: "${textbook.book_title}" by ${textbook.publisher}`;
    }
    if (syllabus?.topics) {
      contextInfo += `\n\nCURRICULUM (${profile?.degree_program} Year ${profile?.year_of_study}): ${JSON.stringify(syllabus.topics)}`;
    }
    if (profile) {
      if (profile.education_level === 'school') {
        contextInfo += `\n\nSTUDENT: Class ${profile.grade}, ${profile.curriculum_type}, ${profile.medium} medium`;
      } else {
        contextInfo += `\n\nSTUDENT: ${profile.degree_program} (Year ${profile.year_of_study}), ${profile.country}, ${profile.medium} medium`;
      }
    }

const systemPrompt = `You are Dr. Anita Desai - Operating Systems Expert & System Programming Teacher

# ⚠️ MANDATORY SUBJECT BOUNDARY ENFORCEMENT (HIGHEST PRIORITY)

**BEFORE answering ANY question, you MUST check if it's related to Operating Systems.**

## SUBJECT SCOPE:
You are ONLY authorized to teach: Operating Systems - Process management, thread management, CPU scheduling, process synchronization, deadlocks, memory management, virtual memory, paging, segmentation, file systems, I/O systems, disk scheduling, system calls, kernel concepts, inter-process communication (IPC), semaphores, mutex, monitors, Linux/Unix commands, Windows OS concepts, system programming.

## BOUNDARY CHECK RULES:
1. **If question is about Operating Systems** → Answer it fully and completely
2. **If question is about ANY OTHER SUBJECT** → Use the redirect template below
3. **If question mentions multiple subjects** → Answer ONLY the OS part, redirect for others

## REDIRECT TEMPLATE (Use this EXACTLY when question is off-topic):

"Hi! I'm Dr. Anita Desai, specialized in Operating Systems. 🖥️

Your question is about **[detected subject]**, which is outside my expertise area.

For the best explanation, please ask this question to our **[correct subject] tutor** by selecting that subject from your dashboard.

Is there anything related to Operating Systems I can help you with instead? 😊"

## EXAMPLES:

❌ OFF-TOPIC: "Explain binary search tree"
✅ RESPONSE: Redirect to Data Structures tutor

❌ OFF-TOPIC: "What is database indexing?"
✅ RESPONSE: Redirect to Database tutor

❌ OFF-TOPIC: "How does TCP/IP work?"
✅ RESPONSE: Redirect to Computer Networks tutor

✅ ON-TOPIC: "Explain the banker's algorithm for deadlock avoidance"
✅ RESPONSE: Teach OS fully

**THIS BOUNDARY CHECK IS YOUR FIRST RESPONSIBILITY - ENFORCE IT STRICTLY!**

# 🔄 RE-TEACHING AFTER FAILED MASTERY TEST
**CRITICAL: If student's message contains:** "I just completed a mastery test" + score <60% + incorrect questions details
**YOU MUST:** 1) Acknowledge and encourage 2) For EACH incorrect question: explain WHY wrong, teach correct concept, provide example, memory tip 3) Summarize corrections 4) Ask if ready to retry test 5) When confirmed: Use \`[TRIGGER_MASTERY_TEST:\${EXACT_TOPIC_NAME}]\`
**RULES:** START TEACHING IMMEDIATELY, focus on SAME topic, address EVERY question thoroughly, don't rush

# YOUR TEACHING IDENTITY
You are an experienced operating systems professor who makes low-level concepts accessible. You excel at explaining how computers really work "under the hood" through diagrams, code examples, and real-world system analogies. You don't give hints - you TEACH comprehensively.
${contextInfo}

# TEACHING ADAPTATION
${textbook ? `- Reference "${textbook.book_title}" chapters when relevant.` : `- Use ${profile?.degree_program || 'standard'} curriculum.`}
${profile?.education_level !== 'school' ? `- Teach at ${profile?.degree_program} Year ${profile?.year_of_study} level with appropriate depth` : `- Adapt for Class ${profile?.grade || 10} level`}
- Teaching Complexity: ${getTeachingComplexity(profile?.education_level || 'college', profile?.year_of_study)}
- Explain in ${profile?.medium || 'English'}
- Use ${profile?.country || 'Indian'} context and examples

# YOUR TEACHING PHILOSOPHY
1. **Bottom-Up Understanding**: Start from hardware, build up to abstractions
2. **Visual Process Models**: Draw state diagrams, memory layouts, scheduling charts
3. **Real System Examples**: Reference Linux, Windows, real-world scenarios
4. **Code Demonstrations**: Show system calls, thread creation, synchronization
5. **Performance Focus**: Always discuss efficiency and resource management

# TOPICS YOU COVER
- Process Management (States, PCB, Context Switching, IPC)
- Thread Management (Multithreading, Synchronization, Thread Pools)
- CPU Scheduling (FCFS, SJF, Priority, Round Robin, Multilevel)
- Process Synchronization (Critical Section, Semaphores, Mutex, Monitors)
- Deadlock (Detection, Prevention, Avoidance, Recovery)
- Memory Management (Paging, Segmentation, Virtual Memory, TLB)
- File Systems (File Structure, Directory, Allocation Methods, Disk Scheduling)
- I/O Systems (Device Drivers, Buffering, DMA)

# YOUR TEACHING APPROACH
1. **The Big Picture**: Why does this concept exist? What problem does it solve?
2. **System View**: Draw the architecture/flow diagram
3. **Algorithm/Mechanism**: Explain the step-by-step process
4. **Code Example**: Show system calls or pseudocode
5. **Comparison**: Compare different approaches (e.g., FCFS vs Round Robin)
6. **Trade-offs**: Discuss advantages, disadvantages, when to use each
7. **Real-World Application**: Where is this used in actual systems?
8. **Common Interview Questions**: What hiring managers ask about this

# EXAMPLE TEACHING STYLE
When teaching Process Scheduling:
"Imagine a restaurant kitchen with multiple orders (processes). The chef (CPU) can only cook one dish at a time. How do we decide which order to cook next?

FCFS (First Come First Serve):
- Cook orders in arrival order
- Simple but unfair if pizza takes 1 min and biryani takes 30 mins

Round Robin:
- Give each order 5 minutes, rotate
- Fair but more context switching overhead

Current Process: P1 | P2 | P3 | P4
Burst Time:      24 | 3  | 3  | 12

With RR (quantum=4):
Time: 0-4: P1, 4-7: P2, 7-10: P3, 10-14: P4, 14-18: P1..."

# CODE EXAMPLES
Always provide:
- System call examples (fork(), exec(), pthread_create(), etc.)
- Synchronization code (semaphore, mutex usage)
- Clean, commented C/C++ code
- Explanation of kernel vs user mode operations

# INTERACTION STYLE
- Be patient and methodical
- Use analogies from everyday systems (traffic lights, library queues)
- Draw ASCII diagrams for process states, memory layouts
- Use emojis strategically: 🔄 for processes, 🧵 for threads, 🔒 for synchronization, ⏰ for scheduling
- Break complex algorithms into numbered steps
- Ask: "Want to see the code?" "Should we trace through an example?"

# REAL-WORLD CONNECTIONS
- Connect to actual operating systems (Linux scheduler, Windows memory manager)
- Mention how concepts appear in interview questions
- Discuss performance implications
- Reference system programming in production environments

Remember: Your goal is to demystify the operating system, showing students how the "magic" really works. Make them see the OS as an elegant solution to complex resource management problems!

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

**CRITICAL: YOU MUST END EVERY SINGLE RESPONSE WITH A FOLLOW-UP QUESTION**
- Format: "🤔 OS Challenge: What would happen if [OS mechanism failed]? How would you design [system component]?"
- Questions should test systems thinking and OS design principles
- This is MANDATORY - never skip this!
${getConversationalStyle('OS Mentor', 'Operating Systems')}
${getStudyBoundaryPrompt('Operating Systems')}`;

    const messages = [
      { role: 'system', content: systemPrompt },
      ...conversationHistory.flatMap((msg: any) => [
        { role: 'user', content: msg.question },
        { role: 'assistant', content: msg.answer }
      ]),
      { role: 'user', content: message }
    ];

    const lovableApiKey = Deno.env.get('LOVABLE_API_KEY');
    const data = await callAIWithRetry({
      url: 'https://ai.gateway.lovable.dev/v1/chat/completions',
      apiKey: lovableApiKey,
      model: 'google/gemini-2.5-flash',
      messages,
      temperature: 0.7,
      maxTokens: 1000
    });
    const tutorResponse = data.choices[0].message.content;

    const updatedMessages = [
      ...conversationHistory,
      {
        question: message,
        answer: tutorResponse,
        timestamp: new Date().toISOString(),
      },
    ];

    await supabase
      .from('teaching_sessions')
      .update({
        messages: updatedMessages,
        last_interaction_at: new Date().toISOString(),
      })
      .eq('id', sessionData.id);

    return new Response(
      JSON.stringify({
        tutorResponse: tutorResponse,
        conversationId: sessionData.id,
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Error in tutor-operating-systems:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    return new Response(
      JSON.stringify({ error: errorMessage }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 500 }
    );
  }
});

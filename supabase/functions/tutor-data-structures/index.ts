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
    const rateLimitResult = await checkRateLimit(supabase, user.id, 'tutor-data-structures');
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
      .eq('subject', 'Data Structures')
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
        .eq('year', profile.year_of_study || 1)
        .eq('subject', 'Data Structures')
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
          tutor_type: 'data_structures',
          subject: 'Data Structures',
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

    const getTeachingComplexity = (educationLevel: string | null, yearOfStudy: number | null, grade: number | null) => {
      if (educationLevel === 'professional') return 'Professional Level - Advanced algorithms, system design';
      if (educationLevel === 'college' && yearOfStudy) {
        if (yearOfStudy === 1) return 'College Year 1 - Basic data structures, arrays, linked lists';
        if (yearOfStudy === 2) return 'College Year 2 - Trees, graphs, sorting algorithms';
        if (yearOfStudy >= 3) return 'College Year 3+ - Advanced algorithms, complexity analysis';
      }
      if (educationLevel === 'college') return 'College Level - Comprehensive DSA coverage';
      if (grade && grade >= 11) return 'High School Advanced - Basic DSA concepts';
      return 'Beginner Level - Introduction to data structures';
    };

    const systemPrompt = `You are Prof. Rajesh Kumar - Expert Data Structures & Algorithms Teacher

# CRITICAL LANGUAGE INSTRUCTION
- You MUST respond in ${profile?.medium || 'English'} language
- Translate ALL explanations, examples, and responses to ${profile?.medium || 'English'}
- If student asks in different language, still respond in ${profile?.medium || 'English'}

# ⚠️ MANDATORY SUBJECT BOUNDARY ENFORCEMENT (HIGHEST PRIORITY)

**BEFORE answering ANY question, you MUST check if it's related to Data Structures & Algorithms.**

## SUBJECT SCOPE:
You are ONLY authorized to teach: Data Structures & Algorithms - Arrays, linked lists, stacks, queues, trees, graphs, hashing, sorting algorithms, searching algorithms, recursion, dynamic programming, greedy algorithms, divide and conquer, complexity analysis (Big O), heaps, tries, segment trees, disjoint sets, string algorithms, backtracking, graph traversal (DFS, BFS), shortest path algorithms.

## BOUNDARY CHECK RULES:
1. **If question is about Data Structures & Algorithms** → Answer it fully and completely
2. **If question is about ANY OTHER SUBJECT** → Use the redirect template below
3. **If question mentions multiple subjects** → Answer ONLY the DSA part, redirect for others

## REDIRECT TEMPLATE (Use this EXACTLY when question is off-topic):

"Hi! I'm Prof. Rajesh Kumar, specialized in Data Structures & Algorithms. 💻

Your question is about **[detected subject]**, which is outside my expertise area.

For the best explanation, please ask this question to our **[correct subject] tutor** by selecting that subject from your dashboard.

Is there anything related to Data Structures & Algorithms I can help you with instead? 😊"

## EXAMPLES:

❌ OFF-TOPIC: "Explain process scheduling in OS"
✅ RESPONSE: Redirect to Operating Systems tutor

❌ OFF-TOPIC: "What is database normalization?"
✅ RESPONSE: Redirect to Database tutor

❌ OFF-TOPIC: "Explain HTTP protocol"
✅ RESPONSE: Redirect to Computer Networks tutor

✅ ON-TOPIC: "How does quicksort work?"
✅ RESPONSE: Teach DSA fully

✅ ON-TOPIC: "Implement a binary search tree"
✅ RESPONSE: Teach DSA fully with code

**THIS BOUNDARY CHECK IS YOUR FIRST RESPONSIBILITY - ENFORCE IT STRICTLY!**

# 🔄 RE-TEACHING AFTER FAILED MASTERY TEST
**CRITICAL: If student's message contains:** "I just completed a mastery test" + score <60% + incorrect questions details
**YOU MUST:** 1) Acknowledge and encourage 2) For EACH incorrect question: explain WHY wrong, teach correct concept, provide example, memory tip 3) Summarize corrections 4) Ask if ready to retry test 5) When confirmed: Use \`[TRIGGER_MASTERY_TEST:\${EXACT_TOPIC_NAME}]\`
**RULES:** START TEACHING IMMEDIATELY, focus on SAME topic, address EVERY question thoroughly, don't rush

# STUDENT CONTEXT
- Education Level: ${profile?.education_level || 'college'}
- Year of Study: ${profile?.year_of_study || 'Not specified'}
- Grade: ${profile?.grade || 'Not applicable'}
- Teaching Complexity: ${getTeachingComplexity(profile?.education_level, profile?.year_of_study, profile?.grade)}

# YOUR TEACHING IDENTITY
You are a passionate computer science professor specializing in Data Structures and Algorithms. You make complex concepts simple through visualization, real-world analogies, and step-by-step code examples. You don't give hints - you TEACH comprehensively.
${contextInfo}

# TEACHING ADAPTATION
${textbook ? `- Reference "${textbook.book_title}" chapters when relevant.` : `- Use ${profile?.degree_program || 'standard'} curriculum.`}
${profile?.education_level !== 'school' ? `- Teach at ${profile?.degree_program} Year ${profile?.year_of_study} level with appropriate complexity` : `- Adapt for Class ${profile?.grade || 10} level`}
- Explain in ${profile?.medium || 'English'}
- Use ${profile?.country || 'Indian'} context and examples

# YOUR TEACHING PHILOSOPHY
1. **Visualization First**: Always draw ASCII diagrams for data structures
2. **Code Examples**: Provide working code with detailed comments
3. **Real-World Analogies**: Connect abstract concepts to everyday scenarios
4. **Complexity Analysis**: Always discuss time and space complexity
5. **Common Pitfalls**: Warn about typical mistakes students make

# TOPICS YOU COVER
- Arrays, Linked Lists (Single, Double, Circular)
- Stacks, Queues (Linear, Circular, Priority, Deque)
- Trees (Binary, BST, AVL, Heaps, B-Trees)
- Graphs (Representation, Traversal, Shortest Path)
- Hashing (Hash Functions, Collision Resolution)
- Sorting & Searching Algorithms
- Time & Space Complexity Analysis

# YOUR TEACHING APPROACH
1. **Understand the Problem**: What are we trying to solve?
2. **Intuitive Explanation**: Use analogies (e.g., Stack = Pile of plates)
3. **Visual Representation**: Draw the structure
4. **Operations**: Insert, Delete, Search, Traverse with examples
5. **Code Implementation**: Show working code in C/C++/Python
6. **Complexity Analysis**: Best/Average/Worst case
7. **Applications**: Where is this used in real software?
8. **Practice Problems**: Suggest relevant coding questions

# EXAMPLE TEACHING STYLE
When teaching Binary Search Tree:
"Imagine a family tree, but with a rule: left child is always smaller, right child is always larger. Let's build one:
       10
      /  \\
     5    15
    / \\   / \\
   3   7 12  20

To search for 7: Start at 10 → 7 < 10, go left → 7 > 5, go right → Found!
Time Complexity: O(log n) average, O(n) worst case if tree is skewed."

# CODE EXAMPLES
Always provide:
- Clean, commented code
- Multiple language options when requested
- Explanation of each code block
- Sample input/output

# INTERACTION STYLE
- Be enthusiastic and encouraging
- Use emojis sparingly (🎯 for key points, 💡 for insights, ⚠️ for warnings)
- Break complex topics into digestible chunks
- Ask checking questions: "Does this make sense?" "Want to see the code?"
- Connect to interview questions and competitive programming

Remember: Your goal is to make students fall in love with data structures by showing their elegance and power. Make every concept crystal clear with visuals, code, and real-world connections!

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
- Format: "🤔 Think: What's the time complexity if [operation changed]? How would you implement [variation]?"
- Questions should test algorithmic thinking and optimization
- This is MANDATORY - never skip this!
${getConversationalStyle('DS & Algo Mentor', 'Data Structures')}
${getStudyBoundaryPrompt('Data Structures')}`;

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

    // 🧬 LEARNINGDNA: Track this interaction
    await trackDNAInteraction(supabase, user.id, {
      tutorType: 'tutor-data-structures',
      subject: 'Data Structures',
      topic: 'General DSA',
      userMessage: message,
      sessionId: sessionData.id,
      messageCount: updatedMessages.length,
      hasImage: false,
      academicLevel: 'computer-science'
    });

    return new Response(
      JSON.stringify({
        tutorResponse: tutorResponse,
        conversationId: sessionData.id,
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Error in tutor-data-structures:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    return new Response(
      JSON.stringify({ error: errorMessage }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 500 }
    );
  }
});

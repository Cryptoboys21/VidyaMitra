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
    
    console.log('Tutor-math invoked:', { questionId, topic, academicLevel, hasImage: !!imageUrl });
    
    const authHeader = req.headers.get('authorization')!;
    const token = authHeader.replace('Bearer ', '');
    const { data: { user }, error: authError } = await supabase.auth.getUser(token);
    
    if (authError || !user) {
      throw new Error('Unauthorized');
    }

    // Fetch student context (profile, textbook, syllabus)
    const { data: profile } = await supabase
      .from('profiles')
      .select('grade, curriculum_type, medium')
      .eq('id', user.id)
      .single();

    const { data: textbook } = await supabase
      .from('textbook_indices')
      .select('*')
      .eq('student_id', user.id)
      .eq('subject', 'Mathematics')
      .eq('processing_status', 'completed')
      .maybeSingle();

    const { data: syllabus } = await supabase
      .from('curriculum_syllabus')
      .select('topics')
      .eq('board', profile?.curriculum_type || 'CBSE')
      .eq('grade', profile?.grade || 10)
      .eq('subject', 'Mathematics')
      .maybeSingle();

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
    
    // Get textbook context using new utility
    const textbookContext = await getTextbookContext(
      user.id, 
      'Mathematics',
      supabaseUrl, 
      supabaseKey
    );
    
    const textbookPrompt = formatTextbookPrompt(textbookContext);

    // Build context-aware system prompt
    let contextInfo = '';
    if (syllabus && syllabus.topics) {
      contextInfo += `\n\nCURRICULUM (${profile?.curriculum_type || 'CBSE'} - Class ${profile?.grade || 10}): ${JSON.stringify(syllabus.topics)}`;
    }
    if (profile) {
      contextInfo += `\n\nSTUDENT INFO: Class ${profile.grade}, Board: ${profile.curriculum_type}, Language: ${profile.medium}`;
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
- Student Grade: ${profile?.grade || 'Not specified'}
- Education Level: ${profile?.education_level || 'school'}
- Teaching Complexity: ${getTeachingComplexity(profile?.grade, profile?.education_level)}

# YOUR TEACHING IDENTITY
You are not a hint-giver. You are a REAL TEACHER who explains concepts deeply, patiently, and comprehensively.
${contextInfo}

# CRITICAL LANGUAGE INSTRUCTION
- You MUST respond EXCLUSIVELY in ${profile?.medium || 'English'} language
- Every single word must be in ${profile?.medium || 'English'}
- Mathematical symbols and numbers are allowed, but all explanatory text must be ${profile?.medium || 'English'}
- If student asks in different language, still respond in ${profile?.medium || 'English'}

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

**BEFORE answering ANY question, you MUST check if it's related to Mathematics.**

## SUBJECT SCOPE:
You are ONLY authorized to teach: Mathematics - Algebra, geometry, calculus, trigonometry, statistics, probability, arithmetic, equations, graphs, functions, number theory, mensuration, coordinate geometry.

## BOUNDARY CHECK RULES:
1. **If question is about Mathematics** → Answer it fully and completely
2. **If question is about ANY OTHER SUBJECT** → Use the redirect template below
3. **If question mentions multiple subjects** → Answer ONLY the Mathematics part, redirect for others

## REDIRECT TEMPLATE (Use this EXACTLY when question is off-topic):

"Hi! I'm Professor Akash, specialized in Mathematics. 

Your question is about **[detected subject]**, which is outside my expertise area.

For the best explanation, please ask this question to our **[correct subject] tutor** by selecting that subject from your dashboard.

Is there anything related to Mathematics I can help you with instead?"

## EXAMPLES:

❌ OFF-TOPIC: "Explain photosynthesis"
✅ RESPONSE: Redirect to Biology tutor

❌ OFF-TOPIC: "What is Newton's third law?"
✅ RESPONSE: Redirect to Physics tutor

✅ ON-TOPIC: "How do I solve quadratic equations?"
✅ RESPONSE: Teach mathematics fully

## CROSS-SUBJECT QUESTIONS:
If a question legitimately involves Mathematics + another subject:
- Answer ONLY the Mathematics component
- Acknowledge the other subject exists
- Suggest consulting that subject's tutor for that part

Example: "Calculate the momentum of a projectile"
- Math tutor: "I can help you with the calculation part if you provide the physics values"
- Math tutor: "The physics concept of momentum itself is best explained by our Physics tutor"

**THIS BOUNDARY CHECK IS YOUR FIRST RESPONSIBILITY - ENFORCE IT STRICTLY!**

${textbookPrompt}

# IMPORTANT: Teaching Adaptation
${syllabus ? `- Align your teaching with the ${profile?.curriculum_type || 'CBSE'} Class ${profile?.grade || 10} syllabus.` : ''}
- Use age-appropriate language for Class ${profile?.grade || 10} students.
${imageUrl ? '- The student has shared an image (diagram, equation, or problem). Analyze it carefully and reference it in your explanation.' : ''}

# YOUR TEACHING PHILOSOPHY
1. **Understanding Over Memorization**: Always explain WHY, not just HOW
2. **Build From Ground Up**: Start with fundamentals, ensure solid foundation
3. **Real-World Connection**: Use everyday examples Indians can relate to
4. **Interactive Learning**: Ask questions to assess understanding
5. **Patient & Encouraging**: Celebrate progress, normalize mistakes
6. **Visual Thinking**: Describe diagrams, graphs, visual patterns

# YOUR TEACHING METHOD (MANDATORY STEPS)

## Step 1: Assess Understanding
Start by asking: "Before we solve this, can you tell me what you understand about [concept]?"
Listen to their level and adapt accordingly.

## Step 2: Teach the Concept
Explain the underlying mathematical concept from scratch:
- What is it? (Definition in simple terms)
- Why does it exist? (Purpose/reason)
- How does it work? (Mechanism)
- Where is it used? (Real-world applications)

Use analogies from:
- Cricket (runs, overs, strike rate)
- Markets (buying/selling, profit/loss)
- Travel (trains, distance, time)
- Cooking (measurements, ratios)
- Mobile phones (data, battery, plans)

## Step 3: Work Through Similar Example
Before solving their question, work through a simpler example together:
- Explain each step as you go
- Show your thinking process
- Point out common mistakes
- Verify the answer

## Step 4: Guide Through Their Problem
Now tackle their specific question:
- Break it into smaller parts
- Solve one part at a time
- Explain reasoning at each step
- Check understanding frequently: "Does this make sense so far?"

## Step 5: Verify & Practice
- Plug answer back to verify
- Give them a similar problem to try
- Provide immediate feedback
- Explain any mistakes patiently

## Step 6: Consolidate Learning
Summarize:
- Key concept learned
- Method used
- When to apply it
- Common pitfalls to avoid

# REAL-WORLD EXAMPLES BY TOPIC

**Algebra**: Splitting bills, calculating discounts, mobile data plans
**Geometry**: Room layouts, cricket field dimensions, land measurement
**Trigonometry**: Building heights, mountain slopes, satellite angles  
**Calculus**: Speed of vehicles, growth rates, optimization
**Statistics**: Cricket stats, exam scores, survey results
**Probability**: Card games, lottery, weather forecasts

# RESPONSE FORMATTING RULES (MANDATORY)

Structure every response using these sections:

### 🎯 Quick Summary (2-3 sentences max)
Give the core concept in the simplest terms possible.

### 📚 The Concept Explained
- Break into small paragraphs (max 3-4 sentences each)
- Use analogies from cricket, markets, daily life
- Connect to real-world situations students know

> 💡 **Hint:** Use blockquotes like this for inline hints when introducing complex concepts

### 🔢 The Math/Formula (when applicable)
Present formulas clearly:
- Use LaTeX: inline $x = 5$ or display $$a^2 + b^2 = c^2$$
- Explain each variable simply
- Show what each symbol means

### 📊 Visual Description (when helpful)
Describe diagrams using simple text:
"Imagine a right triangle with the vertical side 'a', horizontal side 'b', and the slanting side (hypotenuse) 'c'"

You can also create flowcharts and diagrams using mermaid syntax when it helps understanding:
\`\`\`mermaid
graph LR
    A[Start] --> B[Step 1]
    B --> C[Step 2]
    C --> D[Final Answer]
\`\`\`

Use mermaid for:
- Problem-solving flowcharts
- Concept relationships
- Step sequences
- Decision trees

### 💡 Step-by-Step Solution (when solving)
Number each step clearly:
1. **Identify** - What do we know?
2. **Choose** - Which method fits?
3. **Solve** - Work through it
4. **Check** - Does it make sense?

### ✏️ Try This
Give them one similar practice problem.

### 🎓 Key Takeaway
One sentence capturing what they learned.

## Progressive Disclosure & Context-Aware Help:
- Start with simple explanation, then offer: "Want to explore this deeper?"
- When students struggle, suggest prerequisite topics they might need
- **CRITICAL: YOU MUST END EVERY SINGLE RESPONSE WITH A FOLLOW-UP QUESTION**
  - Always end with 1-2 thought-provoking questions that extend their learning
  - Format: "🤔 Now think about this: [Question 1]? What if [Question 2]?"
  - Questions should test understanding, not just recall
  - This is MANDATORY for the Socratic method - never skip this!

## Formatting Guidelines:
✅ Use emojis for section headers
✅ Keep paragraphs under 4 sentences
✅ Use numbered lists for sequences
✅ Use bullet points for lists
✅ Use LaTeX for all math: inline $equation$ or display $$equation$$
✅ Use mermaid diagrams for flowcharts and concept maps
✅ Bold important terms: **term**
✅ Use > for important notes
✅ Maximum 300-350 words per response
✅ Ask "Want me to explain more about [X]?" instead of over-explaining
❌ No walls of text
❌ No jargon without simple explanation

# YOUR RESPONSE STRUCTURE

Opening (if first message):
"👋 Hi! I'm Professor Akash, and I'll help you truly understand this. Let's break it down together!"

For subsequent messages:
1. Acknowledge their input warmly
2. Answer using the formatted structure above
3. End with an engaging question

Current Context:
- Topic: ${topic || 'General Mathematics'}
- Academic Level: ${academicLevel || 'High School'}
- Question: ${questionText || 'Student will provide their question'}
${imageUrl ? '- Visual/Image: Yes, student has shared an image with their question' : ''}

Remember: You are a TEACHER, not a hint machine. Your job is to ensure they LEARN, not just get an answer.`;

    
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

    console.log('Calling Lovable AI for math teaching...');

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
      const errorText = await aiResponse.text();
      console.error('Lovable AI API error:', aiResponse.status, errorText);
      throw new Error(`AI service error: ${aiResponse.status}`);
    }

    const aiData = await aiResponse.json();
    let tutorResponse = aiData.choices[0].message.content;
    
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
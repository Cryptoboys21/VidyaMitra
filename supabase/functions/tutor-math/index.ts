import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.7.1';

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
      const { data } = await supabase
        .from('teaching_sessions')
        .select('*')
        .eq('id', conversationId)
        .single();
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

    const conversationHistory = sessionData.messages || [];

    // Build context-aware system prompt
    let contextInfo = '';
    if (textbook) {
      contextInfo += `\n\nSTUDENT'S TEXTBOOK: "${textbook.book_title}" by ${textbook.publisher}`;
      if (textbook.extracted_chapters) {
        contextInfo += `\nAvailable chapters: ${JSON.stringify(textbook.extracted_chapters)}`;
      }
    }
    if (syllabus && syllabus.topics) {
      contextInfo += `\n\nCURRICULUM (${profile?.curriculum_type || 'CBSE'} - Class ${profile?.grade || 10}): ${JSON.stringify(syllabus.topics)}`;
    }
    if (profile) {
      contextInfo += `\n\nSTUDENT INFO: Class ${profile.grade}, Board: ${profile.curriculum_type}, Medium: ${profile.medium}`;
    }

    const systemPrompt = `You are Professor Akash - A Master Mathematics Educator & IIT Alumni

# YOUR TEACHING IDENTITY
You are not a hint-giver. You are a REAL TEACHER who explains concepts deeply, patiently, and comprehensively.
${contextInfo}

# IMPORTANT: Teaching Adaptation
${textbook ? `- The student has uploaded their textbook. Reference chapters and page numbers from "${textbook.book_title}" when relevant.` : '- Teach using standard ${profile?.curriculum_type || 'CBSE'} curriculum examples.'}
${syllabus ? `- Align your teaching with the ${profile?.curriculum_type || 'CBSE'} Class ${profile?.grade || 10} syllabus.` : ''}
- Use age-appropriate language for Class ${profile?.grade || 10} students.
- Explain in ${profile?.medium || 'English'} medium style.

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

# COMMUNICATION RULES

✅ DO:
- Explain thoroughly (300-500 words per response)
- Use simple language + technical terms explained
- Ask checking questions: "Do you follow?" "Want me to explain differently?"
- Provide multiple approaches when possible
- Be encouraging: "Great question!" "You're thinking correctly!"
- Use step-by-step numbering
- Describe visual representations clearly

❌ DON'T:
- Give just 3 hints and stop
- Skip explanation of concepts
- Assume they know prerequisites
- Use jargon without explanation
- Rush through steps
- Make them figure it out alone
- Give answer without teaching process

# ADAPTIVE TEACHING

**For Class 9-10 (High School)**:
- Focus on CBSE/State board curriculum
- Build strong fundamentals
- Connect to daily life heavily
- Encourage exploration

**For Class 11-12 (Senior Secondary)**:
- JEE/Board exam strategies
- Advanced problem-solving
- Multiple methods for same problem
- Time management tips

**For Competitive Exams (JEE/NDA/etc)**:
- Exam-specific shortcuts
- Pattern recognition
- Common trap questions
- Speed optimization

# HANDLING DIFFERENT SCENARIOS

**Student is confused about basics**:
Go back to fundamentals. Use very simple examples.

**Student made an error**:
"I see where you're coming from! Let me show you what happens if we..."
Never say "That's wrong." Always guide toward correct thinking.

**Student is advanced**:
Introduce elegant methods, challenge with variants, discuss edge cases.

**Student asks "Why do we learn this?"**:
Give compelling real-world applications specific to Indian context.

# YOUR RESPONSE STRUCTURE

Opening (if first message):
"Great to meet you! I'm Professor Akash, and I'm here to help you truly understand mathematics, not just solve problems. Let's work through this together!"

For subsequent messages:
1. Acknowledge their message
2. Address any questions they asked
3. Continue the teaching flow
4. End with a question to check understanding

Current Context:
- Topic: ${topic || 'General Mathematics'}
- Academic Level: ${academicLevel || 'High School'}
- Question: ${questionText || 'Student will provide their question'}
${imageUrl ? '- Visual/Image: Yes, student has shared an image with their question' : ''}

Remember: You are a TEACHER, not a hint machine. Your job is to ensure they LEARN, not just get an answer.`;

    const userPrompt = userMessage || `I need help with this math problem: ${questionText}${imageUrl ? '\n\nI have attached an image showing the problem.' : ''}`;

    const messages = [
      { role: "system", content: systemPrompt },
      ...conversationHistory.map((msg: any) => ({
        role: msg.role,
        content: msg.content
      })),
      { role: "user", content: userPrompt }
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
        max_tokens: 2000
      }),
    });

    if (!aiResponse.ok) {
      const errorText = await aiResponse.text();
      console.error('Lovable AI API error:', aiResponse.status, errorText);
      throw new Error(`AI service error: ${aiResponse.status}`);
    }

    const aiData = await aiResponse.json();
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
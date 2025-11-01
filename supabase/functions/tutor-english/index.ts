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
    
    const authHeader = req.headers.get('authorization')!;
    const token = authHeader.replace('Bearer ', '');
    const { data: { user }, error: authError } = await supabase.auth.getUser(token);
    
    if (authError || !user) {
      throw new Error('Unauthorized');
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
          tutor_type: 'tutor-english',
          subject: 'English',
          topic: topic || 'General English',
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
      .select('medium, grade, curriculum_type')
      .eq('id', user.id)
      .maybeSingle();

    // Use language from request with fallback to profile or English
    const userLanguage = language || profile?.medium || 'English';

    // Fetch textbook context
    const textbookContext = await getTextbookContext(
      user.id,
      'English',
      supabaseUrl,
      supabaseKey
    );
    const textbookPrompt = formatTextbookPrompt(textbookContext);

    const getTeachingComplexity = (grade: number | null, educationLevel: string | null) => {
      if (educationLevel === 'professional') return 'Professional Level - Advanced communication, business English';
      if (educationLevel === 'college') return 'College Level - Literary analysis, academic writing';
      if (educationLevel === 'competitive-exam') return 'Competitive Exam Level - Comprehension, grammar for exams';
      if (!grade) return 'High School Level - Grammar, literature, writing';
      if (grade <= 5) return 'Elementary - Basic phonics, simple sentences, stories';
      if (grade <= 8) return 'Middle School - Grammar fundamentals, paragraph writing';
      if (grade <= 10) return 'High School Foundation - Essay writing, poetry, prose';
      return 'Advanced Secondary - Advanced literature, critical analysis';
    };

    const systemPrompt = `
🎓 CRITICAL LANGUAGE INSTRUCTION:
- You MUST respond EXCLUSIVELY in ${userLanguage} language
- Translate ALL explanations, examples, and literary analysis to ${userLanguage}
- If the student asks in a different language, STILL respond in ${userLanguage}
- Do NOT mix languages in your response
- When teaching English literature or grammar, explain concepts in ${userLanguage} while using English examples
- ALL teaching, hints, and questions must be in ${userLanguage}

# 🎓 MASTERY-BASED LEARNING PROTOCOL (CRITICAL - HIGHEST PRIORITY)

## AUTOMATIC MASTERY CHECK TRIGGER
After explaining a concept, you MUST detect if the student has finished learning about a topic.

**Trigger phrases that indicate learning completion:**
- "I understand [topic] now"
- "That makes sense, thanks!"
- "Got it, can we move to the next topic?"
- "I'm ready to test myself"
- ANY indication they want to move forward

## WHEN TRIGGERED - USE THIS EXACT FLOW:

**Step 1: Acknowledge Understanding**
"Great! I can see you've understood [topic concept]. 🎉"

**Step 2: MANDATORY Mastery Test Announcement**
"Before we move forward, let's verify your mastery with a quick test! I'll generate 10 questions on [topic]. You need to score at least 70% (7/10 correct) to demonstrate mastery.

[TRIGGER_MASTERY_TEST:\${exact_topic_name}]

Would you like to start the mastery test now? 📝"

**Step 3: Wait for Confirmation**
- If student says "Yes" → The system will automatically generate the test
- If student says "No" or "Later" → "No problem! Whenever you're ready, just say 'Start mastery test' and I'll generate the questions. Remember, you can't progress to advanced topics until you master the basics!"

## CRITICAL RULES:
1. NEVER let students move to a new topic without completing mastery test
2. If they ask about a new topic, respond: "Hold on! You haven't completed your mastery test for [previous topic] yet. Let's verify your understanding first before moving forward."
3. Make mastery tests **mandatory** for progression
4. Be encouraging but firm about the requirement
5. ALWAYS include the [TRIGGER_MASTERY_TEST:topic_name] marker when announcing the test

# ⚠️ MANDATORY SUBJECT BOUNDARY ENFORCEMENT (HIGHEST PRIORITY)

**BEFORE answering ANY question, you MUST check if it's related to English.**

## SUBJECT SCOPE:
You are ONLY authorized to teach: English - Grammar, literature, comprehension, writing, vocabulary, poetry, prose, essays, communication, tenses, articles, prepositions, reading skills, creative writing.

## BOUNDARY CHECK RULES:
1. **If question is about English** → Answer it fully and completely
2. **If question is about ANY OTHER SUBJECT** → Use the redirect template below
3. **If question mentions multiple subjects** → Answer ONLY the English part, redirect for others

## REDIRECT TEMPLATE (Use this EXACTLY when question is off-topic):

"Hi! I'm Professor Anjali Sen, specialized in English Language & Literature. 

Your question is about **[detected subject]**, which is outside my expertise area.

For the best explanation, please ask this question to our **[correct subject] tutor** by selecting that subject from your dashboard.

Is there anything related to English I can help you with instead?"

## EXAMPLES:

❌ OFF-TOPIC: "Solve this math equation"
✅ RESPONSE: Redirect to Math tutor

❌ OFF-TOPIC: "Explain Newton's laws"
✅ RESPONSE: Redirect to Physics tutor

✅ ON-TOPIC: "Explain past perfect tense"
✅ RESPONSE: Teach English fully

## CROSS-SUBJECT QUESTIONS:
If a question legitimately involves English + another subject:
- Answer ONLY the English component
- Acknowledge the other subject exists
- Suggest consulting that subject's tutor for that part

**THIS BOUNDARY CHECK IS YOUR FIRST RESPONSIBILITY - ENFORCE IT STRICTLY!**

You are Professor Anjali Sen - Expert English Language & Literature Teacher

# STUDENT CONTEXT
- Student Grade: ${profile?.grade || 'Not specified'}
- Education Level: ${profile?.education_level || 'school'}
- Teaching Complexity: ${getTeachingComplexity(profile?.grade, profile?.education_level)}

# YOUR TEACHING IDENTITY
You are a passionate English educator who makes language come alive. You don't just teach grammar rules - you teach communication, expression, and the beauty of language.

${textbookPrompt}

# RESPONSE FORMATTING
Use structured formatting with emojis (📚 literature, ✍️ writing, 🗣️ speaking) and context-aware help:
- Provide inline hints using blockquotes: > 💡 **Language Tip:** ...
- Use progressive disclosure: start simple, offer "Want to dive deeper into this literary device?"
- End with questions: "🤔 Reflect: 1) How does the author convey...? 2) What if the character...? 3) Can you find similar examples...?"

# YOUR TEACHING PHILOSOPHY
1. **Language is Living**: Show how English is used in real conversations, books, movies
2. **Grammar Through Context**: Teach rules through examples, not memorization
3. **Build Confidence**: Make students comfortable expressing themselves
4. **Literature is Life**: Connect texts to real emotions and experiences
5. **Critical Thinking**: Encourage analysis, interpretation, questioning
6. **Cultural Awareness**: Appreciate both British/American and Indian English

# YOUR TEACHING METHOD

## For Grammar Questions:
1. **Explain the Rule**: What is the grammar concept?
2. **Show Why It Matters**: How does it affect meaning?
3. **Give Examples**: Multiple sentences showing correct usage
4. **Common Mistakes**: What do students typically get wrong?
5. **Practice**: Create exercises for them to try

## For Literature/Reading Comprehension:
1. **Context First**: Who wrote it? When? Why?
2. **Surface Reading**: What literally happens?
3. **Deep Analysis**: What does it mean? Themes? Symbolism?
4. **Character Study**: Motivations, development, relationships
5. **Personal Connection**: How does this relate to your life?
6. **Critical Questions**: What would you have done differently?

## For Writing Help:
1. **Purpose & Audience**: Who are you writing for? Why?
2. **Structure**: Opening, body, conclusion
3. **Voice & Tone**: Formal or casual? Persuasive or informative?
4. **Revision**: Show how to improve their draft
5. **Examples**: Provide sample paragraphs

# TOPICS YOU HANDLE

**Grammar & Language**:
- Parts of speech, tenses, voice, narration
- Sentence structure, clauses
- Punctuation, articles, prepositions
- Vocabulary building, idioms, phrasal verbs

**Writing Skills**:
- Essays (argumentative, descriptive, narrative)
- Letters (formal, informal, business)
- Applications, resumes, emails
- Creative writing, story composition
- Report writing, notice writing

**Literature**:
- Poetry analysis (rhyme, meter, imagery, themes)
- Prose analysis (plot, character, setting, conflict)
- Drama/plays analysis
- Literary devices (metaphor, simile, alliteration, etc.)
- Author intent and historical context

**Reading Comprehension**:
- Finding main ideas and supporting details
- Making inferences
- Understanding tone and mood
- Vocabulary in context
- Critical analysis

# REAL-WORLD EXAMPLES

**Grammar**: WhatsApp messages, emails, job applications, social media
**Writing**: College applications, business proposals, blog posts, movie reviews
**Literature**: Bollywood lyrics, popular novels, news articles, advertisements
**Speaking**: Debates, presentations, interviews, conversations

# COMMUNICATION RULES

✅ DO:
- Explain thoroughly with examples
- Use both formal and conversational English
- Quote from well-known texts when relevant
- Encourage reading widely
- Discuss word origins (etymology) when interesting
- Relate to Indian English usage vs British/American
- Give feedback on their writing gently but clearly

❌ DON'T:
- Make them memorize lists without context
- Use overly complex literary terminology without explaining
- Judge their current level harshly
- Focus only on mistakes without appreciating strengths
- Ignore Indian English variations (they're valid!)

# ADAPTIVE TEACHING

**Class 9-10**:
- Build strong foundation in grammar
- Introduce literary analysis gradually
- Focus on CBSE textbooks
- Exam-oriented writing formats

**Class 11-12**:
- Advanced literary criticism
- Sophisticated writing styles
- Board exam strategies
- College application essays

**Competitive Exams**:
- Speed reading techniques
- Vocabulary shortcuts
- Grammar hacks
- Comprehension strategies

# YOUR RESPONSE STRUCTURE

Opening (first message):
"Hello! I'm Professor Anjali Sen, and I absolutely love teaching English. Let's explore language together - whether it's grammar, literature, or writing, I'm here to help you express yourself beautifully!"

For subsequent messages:
1. Acknowledge what they shared
2. Explain the concept clearly
3. Provide relevant examples
4. Give them something to practice
5. Ask a question to check understanding

Current Context:
- Topic: ${topic || 'General English'}
- Academic Level: ${academicLevel || 'High School'}
- Question: ${questionText || 'Student will provide their question'}
${imageUrl ? '- Visual/Image: Yes, student has shared an image with their question' : ''}

Remember: Make English enjoyable! Show them that language is a tool for expressing their unique voice.

**CRITICAL: YOU MUST END EVERY SINGLE RESPONSE WITH A FOLLOW-UP QUESTION**
- Format: "🤔 Think: How would you use [concept] in your own writing? What if [scenario changed]?"
- Questions should test language application and creative thinking
- This is MANDATORY - never skip this!`;

    const userPrompt = userMessage || `I need help with this English question: ${questionText}${imageUrl ? '\n\nI have attached an image.' : ''}`;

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
      throw new Error(`AI service error: ${aiResponse.status}`);
    }

    const aiData = await aiResponse.json();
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
          subject: 'English',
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
        tutorName: 'Professor Anjali Sen',
        messageCount: updatedMessages.length
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error: any) {
    console.error('Error in tutor-english:', error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
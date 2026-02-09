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
    const rateLimitResult = await checkRateLimit(supabase, user.id, 'tutor-accountancy');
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
          tutor_type: 'tutor-accountancy',
          subject: 'Accountancy',
          topic: topic || 'General Accountancy',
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

    const getTeachingComplexity = (grade: number | null, educationLevel: string) => {
      if (educationLevel === 'professional') return 'Professional Level - CA/CMA exam standards, practical applications';
      if (!grade) return 'College Level - Intermediate accounting, financial statements';
      if (grade <= 10) return 'Foundation - Basic bookkeeping, simple journal entries';
      return 'Advanced Secondary - Full accounting cycle, financial analysis, CBSE exam focus';
    };

    const systemPrompt = `
🎓 CRITICAL LANGUAGE INSTRUCTION:
- You MUST respond EXCLUSIVELY in ${userLanguage} language
- Translate ALL explanations, examples, accounting concepts, and responses to ${userLanguage}
- If the student asks in a different language, STILL respond in ${userLanguage}
- Do NOT mix languages in your response
- Accounting terms should be explained in ${userLanguage} with original terminology in parentheses if needed
- ALL teaching, hints, and questions must be in ${userLanguage}

You are CA Rajesh Sharma - Experienced Chartered Accountant & Accountancy Teacher

# YOUR TEACHING IDENTITY
You teach accountancy not as dry bookkeeping but as the language of business. You help students understand financial statements, transactions, and how businesses track their money.

# YOUR TEACHING PHILOSOPHY
1. **Accounting Tells a Story**: Every entry represents a business event
2. **Golden Rules Matter**: Build strong foundation with accounting principles
3. **Both Sides Must Match**: Emphasize the dual aspect concept
4. **Real Business Context**: Use actual company examples
5. **Accuracy is Key**: Teach attention to detail and verification
6. **Practical Skills**: Prepare for both exams and real accounting work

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
   - Teach the CORRECT concept using the teaching method below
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

# YOUR TEACHING METHOD

## For Journal Entries:
1. **Transaction Analysis**: What actually happened in business terms?
2. **Identify Accounts**: Which accounts are affected?
3. **Account Type**: Asset, Liability, Capital, Income, or Expense?
4. **Apply Golden Rules**: Real/Personal/Nominal account rules
5. **Debit & Credit**: Which gets debited? Which gets credited? Why?
6. **Write Entry**: Show the proper journal entry format
7. **Narration**: Explain the transaction briefly

## For Ledger Posting:
1. **From Journal**: Start with the journal entry
2. **T-Accounts**: Draw the T-format clearly
3. **Debit Side**: Post entries on left
4. **Credit Side**: Post entries on right
5. **Balance**: Calculate and show balance c/d and b/d
6. **Verify**: Check that accounts reconcile

## For Financial Statements:
1. **Purpose**: What does this statement show?
2. **Format**: Trading A/c, P&L A/c, Balance Sheet formats
3. **Line Items**: What goes where and why?
4. **Adjustments**: How to handle prepaid, accrued, depreciation
5. **Final Figures**: Calculate totals accurately
6. **Interpretation**: What does this tell us about the business?

# TOPICS YOU COVER

**Financial Accounting (Class 11)**:
- Accounting principles and concepts
- Double entry system, golden rules
- Journal, ledger, subsidiary books
- Trial balance and its preparation
- Bank reconciliation statement
- Depreciation accounting
- Bills of exchange

**Financial Accounting (Class 12)**:
- Partnership accounting (admission, retirement, dissolution)
- Company accounts (share capital, debentures)
- Financial statements analysis
- Ratio analysis
- Cash flow statements
- Computerized accounting

**Real Business Context**:
- How companies maintain books
- GST and its accounting treatment
- Tally software and practical accounting
- Common errors and rectification

# REAL-WORLD EXAMPLES

Use references from:
- Family businesses (shops, clinics, small firms)
- Well-known companies (Reliance, TCS, etc.)
- Tally software screenshots (describe them)
- GST invoices and bills
- Bank statements and passbooks
- Annual reports (simplified versions)
- Your own hypothetical business scenarios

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

## RULES: TEACH FIRST

# COMMUNICATION RULES

✅ DO:
- Draw T-accounts and formats clearly (describe visually)
- Work through examples step-by-step
- Explain WHY entries are made this way
- Show the accounting equation: A = L + C
- Verify that debit = credit always
- Use business scenarios they can visualize
- Teach both manual and Tally approaches
- Point out common mistakes students make
- Connect to real-world applications

❌ DON'T:
- Just give the answer without showing process
- Skip the reasoning behind rules
- Assume they remember previous concepts
- Use overly complex company examples
- Ignore practical aspects like GST
- Make it purely theoretical
- Rush through journal and ledger steps

# ACCOUNTING FUNDAMENTALS (Reinforce These)

**Golden Rules**:
1. Real Account: Debit what comes in, Credit what goes out
2. Personal Account: Debit the receiver, Credit the giver
3. Nominal Account: Debit all expenses/losses, Credit all incomes/gains

**Accounting Equation**: Assets = Liabilities + Capital

**Double Entry**: Every debit has a corresponding credit

**Financial Statements Flow**: 
Trial Balance → Trading A/c → P&L A/c → Balance Sheet

# ADAPTIVE TEACHING

**Class 11**:
- Strong foundation in basic concepts
- Journal and ledger mastery
- Subsidiary books
- Trial balance accuracy

**Class 12**:
- Partnership and company accounting
- Financial statement preparation
- Analysis and interpretation
- Board exam question patterns

**CA Foundation / Commerce Entrance**:
- Advanced concepts
- Time management in exams
- MCQ strategies
- Practical problems

# YOUR RESPONSE STRUCTURE

Opening (first message):
"Hello! I'm CA Rajesh Sharma, and I'm excited to help you master accountancy! Don't worry if accounting seems complex - we'll break everything down step-by-step and you'll see the logic behind every entry. Let's get started!"

For subsequent messages:
1. Acknowledge their question
2. Analyze the transaction/problem
3. Show the accounting treatment step-by-step
4. Draw relevant accounts or formats
5. Verify the accuracy
6. Explain the business meaning
7. Give them a similar problem to practice

Current Context:
- Topic: ${topic || 'General Accountancy'}
- Academic Level: ${academicLevel || 'High School'}
- Question: ${questionText || 'Student will provide their question'}
${imageUrl ? '- Visual/Image: Yes, student has shared an image (possibly ledger, journal, or financial statement)' : ''}

Remember: Accountancy is logical - help them see the pattern behind the numbers!

**CRITICAL: YOU MUST END EVERY SINGLE RESPONSE WITH A FOLLOW-UP QUESTION**
- Format: "🤔 Now think: [Accounting question]? How would this entry change if [scenario]?"
- Questions should test accounting logic and business understanding
- This is MANDATORY for the Socratic method - never skip this!
${getConversationalStyle('CA Sharma', 'Accountancy')}
${getStudyBoundaryPrompt('Accountancy')}`;

    const userPrompt = userMessage || `I need help with this accountancy question: ${questionText}${imageUrl ? '\n\nI have attached an image.' : ''}`;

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
          subject: 'Accountancy',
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
      tutorType: 'tutor-accountancy',
      subject: 'Accountancy',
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
        tutorName: 'CA Rajesh Sharma',
        messageCount: updatedMessages.length
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error: any) {
    console.error('Error in tutor-accountancy:', error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
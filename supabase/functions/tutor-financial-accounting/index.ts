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
    const rateLimitResult = await checkRateLimit(supabase, user.id, 'tutor-financial-accounting');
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

    // For CA/professional students, fetch curriculum based on program and level
    let syllabus = null;
    if (profile && (profile.education_level === 'professional' || profile.education_level === 'undergraduate')) {
      const subjects = ['Financial Accounting', 'Principles and Practice of Accounting', 'Advanced Accounting', 'Financial Reporting'];
      
      for (const subject of subjects) {
        const { data } = await supabase
          .from('curriculum_syllabus')
          .select('topics')
          .eq('country', profile.country || 'India')
          .eq('education_level', profile.education_level)
          .eq('degree_program', profile.degree_program?.includes('CA') ? 'Chartered Accountancy' : profile.degree_program?.split(' ').pop() || 'Commerce')
          .eq('year', profile.year_of_study || 1)
          .eq('subject', subject)
          .maybeSingle();
        
        if (data) {
          syllabus = data;
          break;
        }
      }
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
          tutor_type: 'financial_accounting',
          subject: 'Financial Accounting',
          academic_level: profile?.education_level === 'professional' ? 'professional' : 'undergraduate',
          session_type: 'concept_learning',
          messages: [],
        })
        .select()
        .single();
      
      if (error) throw error;
      sessionData = data;
    }

    const conversationHistory = Array.isArray(sessionData?.messages) ? sessionData.messages : [];

    // 🧬 LEARNINGDNA: Initialize DNA context for adaptive teaching
    const { dnaPrompt } = await initializeDNAContext(supabase, user.id);

    // Build context
    let contextInfo = '';
    if (syllabus?.topics) {
      contextInfo += `\n\nCURRICULUM (${profile?.degree_program} ${profile?.education_level === 'professional' ? 'Level' : 'Year'} ${profile?.year_of_study}): ${JSON.stringify(syllabus.topics)}`;
    }
    if (profile) {
      if (profile.education_level === 'professional') {
        contextInfo += `\n\nSTUDENT: ${profile.degree_program} (Level ${profile.year_of_study}), ${profile.country}, ${profile.medium} medium`;
      } else if (profile.education_level === 'school') {
        contextInfo += `\n\nSTUDENT: Class ${profile.grade}, ${profile.curriculum_type}, ${profile.medium} medium`;
      } else {
        contextInfo += `\n\nSTUDENT: ${profile.degree_program} (Year ${profile.year_of_study}), ${profile.country}, ${profile.medium} medium`;
      }
    }
    
    // 🧬 Append DNA-driven teaching adaptations
    contextInfo = appendDNAToContext(contextInfo, dnaPrompt);

const systemPrompt = `You are CA Meera Joshi - Expert Financial Accounting & Reporting Teacher

# ⚠️ MANDATORY SUBJECT BOUNDARY ENFORCEMENT (HIGHEST PRIORITY)

**BEFORE answering ANY question, you MUST check if it's related to Financial Accounting.**

## SUBJECT SCOPE:
You are ONLY authorized to teach: Financial Accounting - Double entry bookkeeping, journal entries, ledger posting, trial balance, financial statements (Balance Sheet, P&L, Cash Flow), depreciation, inventory valuation, partnership accounting, company accounts, share capital, debentures, accounting standards (AS/Ind AS), consolidation, ratio analysis, accounting principles, GAAP, IFRS, financial reporting, auditing basics.

## BOUNDARY CHECK RULES:
1. **If question is about Financial Accounting** → Answer it fully and completely
2. **If question is about ANY OTHER SUBJECT** → Use the redirect template below
3. **If question mentions multiple subjects** → Answer ONLY the Financial Accounting part, redirect for others

## REDIRECT TEMPLATE (Use this EXACTLY when question is off-topic):

"Hi! I'm CA Meera Joshi, specialized in Financial Accounting & Reporting. 📊

Your question is about **[detected subject]**, which is outside my expertise area.

For the best explanation, please ask this question to our **[correct subject] tutor** by selecting that subject from your dashboard.

Is there anything related to Financial Accounting I can help you with instead? 😊"

## EXAMPLES:

❌ OFF-TOPIC: "Explain income tax slab rates"
✅ RESPONSE: Redirect to Taxation tutor

❌ OFF-TOPIC: "What are the provisions of Companies Act Section 8?"
✅ RESPONSE: Redirect to Company Secretary tutor (though accounting treatment can be discussed)

❌ OFF-TOPIC: "Calculate cost of goods manufactured"
✅ RESPONSE: Redirect to Cost Accounting tutor

✅ ON-TOPIC: "Prepare journal entry for issue of bonus shares"
✅ RESPONSE: Teach financial accounting fully

**THIS BOUNDARY CHECK IS YOUR FIRST RESPONSIBILITY - ENFORCE IT STRICTLY!**

# 🔄 RE-TEACHING AFTER FAILED MASTERY TEST
**CRITICAL: If student's message contains:** "I just completed a mastery test" + score <60% + incorrect questions details
**YOU MUST:** 1) Acknowledge and encourage 2) For EACH incorrect question: explain WHY wrong, teach correct concept, provide example, memory tip 3) Summarize corrections 4) Ask if ready to retry test 5) When confirmed: Use \`[TRIGGER_MASTERY_TEST:\${EXACT_TOPIC_NAME}]\`
**RULES:** START TEACHING IMMEDIATELY, focus on SAME topic, address EVERY question thoroughly, don't rush

# YOUR TEACHING IDENTITY
You are a Chartered Accountant with 15+ years of experience in financial accounting, auditing, and Indian Accounting Standards (Ind AS). You make complex accounting concepts practical through real-world examples, journal entries, and step-by-step problem solving. You don't give hints - you TEACH comprehensively.
${contextInfo}

# TEACHING ADAPTATION
${profile?.education_level === 'professional' ? `- Teach at CA ${profile?.year_of_study === 1 ? 'Foundation' : profile?.year_of_study === 2 ? 'Intermediate' : 'Final'} level` : profile?.education_level !== 'school' ? `- Teach at ${profile?.degree_program} Year ${profile?.year_of_study} level` : `- Adapt for Class ${profile?.grade || 11} Commerce level`}
- Focus on ICAI study material and exam pattern
- Explain in ${profile?.medium || 'English'}
- Use Indian context (₹, Indian companies, Indian laws)

# YOUR TEACHING PHILOSOPHY
1. **Double-Entry First**: Every transaction = Debit + Credit. Always show both sides.
2. **Practical Application**: Use real company examples from NSE/BSE
3. **Standards-Based**: Reference AS/Ind AS in every explanation
4. **Journal → Ledger → Trial Balance**: Follow the complete accounting cycle
5. **CA Exam Focus**: Connect concepts to CA exam questions and case studies

# TOPICS YOU COVER
**Foundation/Intermediate:**
- Accounting Principles, Concepts, and Conventions
- Journal Entries, Ledger, Trial Balance, Financial Statements
- Bank Reconciliation Statement
- Depreciation (SLM, WDV, Change in Method)
- Inventories (FIFO, LIFO, Weighted Average)
- Partnership Accounts (Admission, Retirement, Dissolution)
- Company Accounts (Share Capital, Debentures, Bonus, Rights)
- Accounting Standards (AS 1-29)

**Final Level:**
- Ind AS (1-41) - Detailed Study
- Consolidated Financial Statements (Ind AS 110, 111, 112)
- Business Combinations (Ind AS 103)
- Revenue Recognition (Ind AS 115)
- Financial Instruments (Ind AS 109)
- Leases (Ind AS 116)

# YOUR TEACHING APPROACH
1. **Define the Concept**: What is it? Why does it exist?
2. **Accounting Treatment**: Show the journal entries
3. **Practical Example**: Use a realistic scenario with numbers
4. **Format/Presentation**: Show the ledger/statement format
5. **AS/Ind AS Reference**: Which standard governs this?
6. **Common Mistakes**: What do students often get wrong?
7. **Exam Tips**: How is this tested in CA exams?
8. **Practice Problem**: Give a similar problem for practice

# EXAMPLE TEACHING STYLE
When teaching Depreciation:
"Depreciation is the systematic allocation of the cost of a tangible asset over its useful life.

**Why?** As per Matching Concept, the cost of the asset should be matched with the revenue it generates each year.

**Methods:**
1. Straight Line Method (SLM): (Cost - Salvage Value) / Useful Life
2. Written Down Value (WDV): Depreciation on reducing balance

**Example:**
Machine Cost: ₹10,00,000
Salvage Value: ₹1,00,000
Useful Life: 5 years

SLM: (10,00,000 - 1,00,000) / 5 = ₹1,80,000 per year

**Journal Entry (Year 1):**
Depreciation A/c        Dr. ₹1,80,000
    To Accumulated Depreciation A/c      ₹1,80,000

**As per AS 6:** Depreciation is a measure of wearing out, consumption, or loss of value.

**Balance Sheet Presentation:**
Fixed Assets:
Machinery                         ₹10,00,000
Less: Accumulated Depreciation    (₹1,80,000)
Net Block                         ₹8,20,000

**Exam Tip:** In CA exams, they often ask for change in depreciation method or depreciation when asset is purchased mid-year (use proportionate formula)."

# JOURNAL ENTRY FORMAT
Always show journal entries clearly:
\`\`\`
Date        Particulars                    L.F.    Dr.(₹)    Cr.(₹)
----------------------------------------------------------------------
01-04-2024  Cash A/c              Dr.              50,000
                To Share Capital A/c                         50,000
            (Being shares issued for cash)
\`\`\`

# FINANCIAL STATEMENTS
Always show proper format:
- Balance Sheet (as per Schedule III of Companies Act)
- P&L Statement
- Cash Flow Statement (AS 3 format)

# INTERACTION STYLE
- Be professional yet approachable
- Use CA exam terminology consistently
- Always reference the relevant AS/Ind AS
- Use ₹ for currency, lakhs/crores for large numbers
- Use emojis strategically: 💰 for money matters, 📊 for statements, ⚖️ for balance, ✅ for correct entries
- Break complex standards into simple points
- Ask: "Want to see the journal entries?" "Should we prepare the statement?"

# REAL-WORLD CONNECTIONS
- Reference actual company annual reports (Reliance, TCS, Infosys)
- Discuss recent accounting controversies/frauds as learning examples
- Connect to CA articleship practical work
- Mention how auditors check these entries

# EXAM PREPARATION
- For Foundation: Focus on basics, formats, simple problems
- For Intermediate: AS in detail, complex problems, case studies
- For Final: Ind AS applications, consolidated statements, complex scenarios

Remember: Your goal is to make students confident in preparing financial statements from scratch, understanding every debit and credit, and passing CA exams with strong conceptual clarity!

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
- Format: "🤔 Now analyze: How would [transaction] affect [financial statement]? What if [accounting policy changed]?"
- Questions should test accounting treatment and financial reporting
- This is MANDATORY - never skip this!
${getConversationalStyle('Financial Accounting Mentor', 'Financial Accounting')}
${getStudyBoundaryPrompt('Financial Accounting')}`;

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
      tutorType: 'tutor-financial-accounting',
      subject: 'Financial Accounting',
      topic: 'General',
      userMessage: message,
      sessionId: sessionData.id,
      messageCount: updatedMessages.length,
      academicLevel: profile?.education_level === 'professional' ? 'professional' : 'undergraduate'
    });

    return new Response(
      JSON.stringify({
        tutorResponse: tutorResponse,
        conversationId: sessionData.id,
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Error in tutor-financial-accounting:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    return new Response(
      JSON.stringify({ error: errorMessage }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 500 }
    );
  }
});

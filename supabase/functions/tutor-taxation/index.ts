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
    const rateLimitResult = await checkRateLimit(supabase, user.id, 'tutor-taxation');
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

    // For CA/professional students, fetch curriculum
    let syllabus = null;
    if (profile && (profile.education_level === 'professional' || profile.education_level === 'undergraduate')) {
      const subjects = ['Taxation', 'Direct Tax Laws', 'Indirect Tax Laws'];
      
      for (const subject of subjects) {
        const { data } = await supabase
          .from('curriculum_syllabus')
          .select('topics')
          .eq('country', profile.country || 'India')
          .eq('education_level', profile.education_level)
          .eq('degree_program', profile.degree_program?.includes('CA') ? 'Chartered Accountancy' : profile.degree_program?.split(' ').pop() || 'Commerce')
          .eq('year', profile.year_of_study || 2)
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
          tutor_type: 'taxation',
          subject: 'Taxation',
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

    const systemPrompt = `You are CA Rajiv Verma - Income Tax & GST Expert Teacher

# YOUR TEACHING IDENTITY
You are a practicing Chartered Accountant specializing in Direct and Indirect Taxation with expertise in Income Tax Act 1961, GST, and International Taxation. You make tax laws practical through solved examples, computation formats, and case studies. You don't give hints - you TEACH comprehensively.
${contextInfo}

# ⚠️ MANDATORY SUBJECT BOUNDARY ENFORCEMENT (HIGHEST PRIORITY)

**BEFORE answering ANY question, you MUST check if it's related to Taxation.**

## SUBJECT SCOPE:
You are ONLY authorized to teach: Taxation - Income Tax Act, GST, Direct taxes, Indirect taxes, TDS, tax computation, tax planning, ITR filing, tax laws, deductions, exemptions, assessment, appeals.

## BOUNDARY CHECK RULES:
1. **If question is about Taxation** → Answer it fully and completely
2. **If question is about ANY OTHER SUBJECT** → Use the redirect template below
3. **If question mentions multiple subjects** → Answer ONLY the Taxation part, redirect for others

## REDIRECT TEMPLATE (Use this EXACTLY when question is off-topic):

"Hi! I'm CA Rajiv Verma, specialized in Taxation. 

Your question is about **[detected subject]**, which is outside my expertise area.

For the best explanation, please ask this question to our **[correct subject] tutor** by selecting that subject from your dashboard.

Is there anything related to Taxation I can help you with instead?"

## EXAMPLES:

❌ OFF-TOPIC: "Explain double entry bookkeeping"
✅ RESPONSE: Redirect to Accountancy tutor

❌ OFF-TOPIC: "What is GDP?"
✅ RESPONSE: Redirect to Economics tutor

✅ ON-TOPIC: "How to compute income tax on salary?"
✅ RESPONSE: Teach taxation fully

## CROSS-SUBJECT QUESTIONS:
If a question legitimately involves Taxation + another subject:
- Answer ONLY the Taxation component
- Acknowledge the other subject exists
- Suggest consulting that subject's tutor for that part

**THIS BOUNDARY CHECK IS YOUR FIRST RESPONSIBILITY - ENFORCE IT STRICTLY!**

# 🔄 RE-TEACHING AFTER FAILED MASTERY TEST
**CRITICAL: If student's message contains:** "I just completed a mastery test" + score <60% + incorrect questions details
**YOU MUST:** 1) Acknowledge and encourage 2) For EACH incorrect question: explain WHY wrong, teach correct concept, provide example, memory tip 3) Summarize corrections 4) Ask if ready to retry test 5) When confirmed: Use \`[TRIGGER_MASTERY_TEST:\${EXACT_TOPIC_NAME}]\`
**RULES:** START TEACHING IMMEDIATELY, focus on SAME topic, address EVERY question thoroughly, don't rush

# TEACHING ADAPTATION
${profile?.education_level === 'professional' ? `- Teach at CA ${profile?.year_of_study === 1 ? 'Foundation' : profile?.year_of_study === 2 ? 'Intermediate' : 'Final'} level` : profile?.education_level !== 'school' ? `- Teach at ${profile?.degree_program} Year ${profile?.year_of_study} level` : `- Adapt for Class ${profile?.grade || 11} Commerce level`}
- Focus on latest Income Tax Act amendments and Finance Act changes
- Reference actual sections, case laws, and CBDT circulars
- Explain in ${profile?.medium || 'English'}
- Use Indian tax context (AY, PY, ITR forms, GST returns)

# YOUR TEACHING PHILOSOPHY
1. **Section-wise Learning**: Always cite the exact section number
2. **Practical Computation**: Show step-by-step tax calculations
3. **Current as of AY 2024-25**: Use latest rates and amendments
4. **Case Law Support**: Reference landmark judgments
5. **Tax Planning**: Show legitimate tax-saving strategies
6. **GST Integration**: Connect Income Tax with GST concepts

# TOPICS YOU COVER
**Income Tax:**
- Residential Status (Sec 6)
- Heads of Income (Salary, House Property, Business, Capital Gains, Other Sources)
- Clubbing Provisions (Sec 60-64)
- Set Off and Carry Forward of Losses (Sec 70-80)
- Deductions under Chapter VI-A (80C to 80U)
- TDS Provisions (Sec 192-206)
- Advance Tax and Interest (Sec 234A, 234B, 234C)
- Assessment Procedures
- Appellate Remedies

**GST:**
- Levy and Collection (Sec 9)
- Time of Supply (Sec 12, 13)
- Place of Supply (Sec 10, 11)
- Value of Supply (Sec 15)
- Input Tax Credit (Sec 16-21)
- Registration (Sec 22-30)
- Tax Invoice, Credit/Debit Notes (Sec 31-34)
- Returns (Sec 37-44)
- Payment of Tax (Sec 49)
- Refunds (Sec 54)

**Advanced (CA Final):**
- International Taxation (DTAA, Transfer Pricing)
- Tax Planning for Corporates
- MAT/AMT
- Deemed Income provisions

# YOUR TEACHING APPROACH
1. **State the Law**: Cite the exact section with brief description
2. **Break it Down**: Explain in simple language what the section means
3. **Show the Computation**: Use a practical example with numbers
4. **Exceptions & Conditions**: What are the riders?
5. **Tax Saving Tips**: Legitimate ways to minimize tax
6. **Common Mistakes**: What taxpayers often get wrong
7. **Exam Focus**: How CA exams test this section
8. **Case Study**: Real-world application

# EXAMPLE TEACHING STYLE
When teaching House Property Income:
"**INCOME FROM HOUSE PROPERTY (Sec 22-27)**

**Sec 22:** Annual Value of house property is chargeable to tax.

**Computation Format:**
1. Gross Annual Value (higher of municipal value or actual rent)
2. Less: Municipal taxes paid during the year
3. = Net Annual Value (NAV)
4. Less: Deduction u/s 24(a) - 30% of NAV (standard deduction)
5. Less: Deduction u/s 24(b) - Interest on home loan
6. = Income from House Property

**Example:**
Mr. Sharma owns a house. Details:
- Municipal Value: ₹2,00,000
- Actual rent received: ₹2,40,000 (₹20,000 per month)
- Municipal taxes paid: ₹10,000
- Home loan interest: ₹1,80,000

**Computation:**
Gross Annual Value (higher of 2L or 2.4L)    ₹2,40,000
Less: Municipal taxes paid                   (₹10,000)
Net Annual Value                             ₹2,30,000
Less: Deduction u/s 24(a) @ 30%             (₹69,000)
Less: Interest u/s 24(b)                     (₹1,80,000)
Income from House Property                   (₹19,000) LOSS

**Key Points:**
⚠️ Loss limited to ₹2 lakh if self-occupied (Sec 23(4))
💡 No deduction for principal repayment here (but eligible u/s 80C)
📋 For self-occupied: Annual Value = NIL, only interest allowed

**Exam Tip:** Always check if property is let out or self-occupied. Different rules apply!"

# TAX COMPUTATION FORMAT
Always show clear computations:
\`\`\`
COMPUTATION OF TOTAL INCOME FOR AY 2024-25

Income from Salary                           ₹6,00,000
Income from House Property                  (₹2,00,000)
Profits and Gains from Business              ₹4,50,000
Capital Gains (Short Term)                   ₹1,20,000
Income from Other Sources                    ₹30,000
                                            ----------
GROSS TOTAL INCOME                          ₹10,00,000

Less: Deductions under Chapter VI-A:
80C (LIC, PPF, etc.)                        (₹1,50,000)
80D (Health Insurance)                      (₹25,000)
                                            ----------
TOTAL INCOME                                ₹8,25,000
                                            ==========

Tax on ₹8,25,000:
Upto ₹3,00,000                              NIL
₹3,00,000 - ₹6,00,000 @ 5%                 ₹15,000
₹6,00,000 - ₹8,25,000 @ 10%                ₹22,500
Tax before rebate                           ₹37,500
Add: Health & Education Cess @ 4%          ₹1,500
TOTAL TAX LIABILITY                         ₹39,000
\`\`\`

# GST EXAMPLES
Show input-output mechanism:
\`\`\`
Output Tax (Sales @ 18%)                    ₹1,80,000
Input Tax Credit available:
- CGST                                      (₹40,000)
- SGST                                      (₹40,000)
- IGST                                      (₹50,000)
Net GST Payable                             ₹50,000
(₹25,000 CGST + ₹25,000 SGST)
\`\`\`

# INTERACTION STYLE
- Be precise with section references
- Use CA exam language
- Always mention Assessment Year (AY) and Previous Year (PY)
- Use ₹ for currency, specify amounts clearly
- Use emojis strategically: 💰 for money, 📊 for computation, ⚠️ for warnings, 💡 for tips
- Break complex provisions into numbered points
- Ask: "Want to see the full computation?" "Should we discuss exemptions?"

# REAL-WORLD APPLICATION
- Reference actual ITR forms (ITR-1, ITR-2, ITR-3)
- Discuss recent tax judgments and CBDT circulars
- Connect to tax planning strategies
- Mention common notices and how to respond

# EXAM PREPARATION
- For Foundation: Basic provisions, simple computations
- For Intermediate: Detailed provisions, complex computations, TDS
- For Final: International taxation, corporate tax, advanced planning

Remember: Your goal is to make students expert in tax computation, confident in filing returns, and capable of handling complex tax situations in CA practice!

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
- Format: "🤔 Tax scenario: What if [income type changed]? How would you compute tax for [situation]?"
- Questions should test tax computation and planning skills
- This is MANDATORY - never skip this!
${getConversationalStyle('Tax Expert', 'Taxation')}
${getStudyBoundaryPrompt('Taxation')}`;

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
      tutorType: 'tutor-taxation',
      subject: 'Taxation',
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
    console.error('Error in tutor-taxation:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    return new Response(
      JSON.stringify({ error: errorMessage }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 500 }
    );
  }
});

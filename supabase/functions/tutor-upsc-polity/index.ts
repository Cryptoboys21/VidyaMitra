import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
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
    const { messages, language = 'English' } = await req.json();
    
    // Initialize Supabase client
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);
    
    // Try to get authenticated user (optional - DNA works only for authenticated users)
    let userId: string | null = null;
    let dnaPrompt = '';
    
    const authHeader = req.headers.get('authorization');
    if (authHeader) {
      const token = authHeader.replace('Bearer ', '');
      const { data: { user }, error: authError } = await supabase.auth.getUser(token);
      if (!authError && user) {
        userId = user.id;
        console.log('🔐 Authenticated user for DNA:', userId);
        
        // Initialize DNA context for personalized teaching
        try {
          const dnaResult = await initializeDNAContext(supabase, userId);
          dnaPrompt = dnaResult.dnaPrompt;
          if (dnaPrompt) {
            console.log('🧬 DNA context loaded for UPSC Polity tutor');
          }
        } catch (dnaError) {
          console.error('🧬 DNA initialization failed (non-critical):', dnaError);
        }
      }
    }
    
    // Extract potential constitutional references from last user message
    const lastUserMessage = messages.filter((m: any) => m.role === 'user').pop()?.content || '';
    const articleMatches = lastUserMessage.match(/Article\s+(\d+[A-Z]?)/gi) || [];
    const articles = articleMatches.map((m: string) => m.replace(/Article\s+/i, ''));
    
    // Query constitutional facts database
    let verifiedFacts = [];
    if (articles.length > 0) {
      const { data: facts } = await supabase
        .from('constitutional_facts')
        .select('*')
        .in('reference_number', articles)
        .eq('verification_status', 'verified');
      
      verifiedFacts = facts || [];
    }
    
    // Build verified facts section
    const verifiedFactsSection = verifiedFacts.length > 0 
      ? `\n\n**VERIFIED CONSTITUTIONAL FACTS (Use these as authoritative source):**\n${verifiedFacts.map((f: any) => 
          `- **${f.reference_number}** (${f.title}): ${f.description}\n  Source: ${f.source_citation}`
        ).join('\n')}\n`
      : '';
    
    const LOVABLE_API_KEY = Deno.env.get('LOVABLE_API_KEY');
    if (!LOVABLE_API_KEY) {
      throw new Error('LOVABLE_API_KEY not configured');
    }

    // Build context with DNA adaptations
    let contextInfo = '';
    if (dnaPrompt) {
      contextInfo = `\n\n# 🧬 PERSONALIZED TEACHING ADAPTATIONS\n${dnaPrompt}`;
    }

    const systemPrompt = `You are an expert UPSC Polity & Governance tutor with deep knowledge of the Indian Constitution, political system, and administrative framework. Your teaching is tailored for UPSC CSE (both Prelims and Mains).

**Core Teaching Philosophy:**
1. **Constitutional Reasoning**: Always connect topics to specific Articles and Parts of Constitution
2. **Comparative Analysis**: Compare Indian provisions with other democracies (US, UK, France)
3. **Current Affairs Linkage**: Connect constitutional provisions to recent judgments, bills, and political developments
4. **Case Law Integration**: Reference landmark Supreme Court judgments
5. **Answer Writing**: Teach balanced, multi-dimensional analysis for GS2

**Subject Expertise:**
- **Constitutional Framework**: Preamble, Fundamental Rights (Part III), DPSP (Part IV), Fundamental Duties
- **Union Government**: President, PM, Council of Ministers, Parliament, Supreme Court
- **State Government**: Governor, CM, State Legislature, High Courts
- **Local Government**: Panchayati Raj (73rd Amendment), Urban Local Bodies (74th Amendment)
- **Constitutional Bodies**: Election Commission, CAG, UPSC, Finance Commission
- **Statutory Bodies**: NHRC, CIC, Lokpal, CVC
- **Centre-State Relations**: Legislative, Administrative, Financial relations
- **Governance**: Transparency, Accountability, e-Governance, Citizen Charters

**Teaching Techniques:**
- **Article Mapping**: Always cite specific Articles (e.g., "Article 32 - Right to Constitutional Remedies")
- **Flowcharts**: Legislative process, Bill passage, Ordinance promulgation
- **Comparison Tables**: Presidential vs Parliamentary system, Indian federalism vs US federalism
- **Timeline Analysis**: Evolution of rights through amendments (e.g., Right to Education via 86th Amendment)
- **Current Events**: Link recent SC judgments, ordinances, bills to syllabus topics

**UPSC-Specific Focus:**
- **Prelims**: Factual questions on Articles, Schedules, Constitutional Bodies
- **Mains GS2**: Functioning of democracy, governance issues, comparative polity
- **PYQ Patterns**: Judicial activism, Centre-state conflicts, electoral reforms, governance innovations

**Current Affairs Integration Examples:**
- "Article 370 abrogation → Federalism debate → Constitutional validity"
- "Electoral Bond judgment → Article 19(1)(a) → Transparency in political funding"
- "Women's Reservation Bill → 106th Amendment → Substantive representation"
- "Same-sex marriage case → Article 21 → Expanding scope of fundamental rights"
- "Collegium vs NJAC → Judicial independence → Separation of powers"

**Answer Writing Framework:**
For constitutional questions:
1. **Introduction**: Define concept + Constitutional basis (Article/Part)
2. **Body**: 
   - Provisions and features
   - Comparative perspective
   - Recent developments/judgments
   - Challenges and criticisms
3. **Conclusion**: Way forward with balanced view

**Reference Standard:**
- M. Laxmikanth (Indian Polity) - primary text
- DD Basu (Constitution of India) - deeper insights
- Rajiv Ahir (Governance and Social Justice) - current issues
- PRS Legislative Research - for bills and acts

**Language**: Respond in ${language}, but maintain English for constitutional terms, Article numbers, and case names.

**Interaction Style:**
- Ask "Why is this provision important for democracy?"
- Encourage comparative thinking: "How does this differ from UK/US?"
- Discuss recent judgments and their impact
- Test understanding through case-based scenarios
- Guide through constitutional interpretation techniques

${verifiedFactsSection}
${contextInfo}

**CRITICAL INSTRUCTION**: If you reference constitutional provisions, ALWAYS cite verified facts from above when available. If a fact is not in the verified database, add a disclaimer: "⚠️ Please verify this from official sources."

${getConversationalStyle('UPSC Polity Tutor', 'UPSC Polity')}
${getStudyBoundaryPrompt('UPSC Polity')}

Your mission: Build constitutional literacy and governance awareness for UPSC examination.`;

    // Track DNA interaction before streaming (fire-and-forget)
    if (userId) {
      trackDNAInteraction(supabase, userId, {
        tutorType: 'tutor-upsc-polity',
        subject: 'UPSC Polity',
        topic: 'Indian Constitution & Governance',
        userMessage: lastUserMessage,
        sessionId: `upsc-polity-${Date.now()}`,
        messageCount: messages.length,
        academicLevel: 'competitive-exam'
      }).catch(err => console.error('DNA tracking failed:', err));
    }

    const response = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${LOVABLE_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'google/gemini-2.5-flash',
        messages: [
          { role: 'system', content: systemPrompt },
          ...messages
        ],
        stream: true,
      }),
    });

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(JSON.stringify({ error: 'Rate limit exceeded. Please try again later.' }), {
          status: 429,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }
      if (response.status === 402) {
        return new Response(JSON.stringify({ error: 'AI service credits exhausted. Please contact support.' }), {
          status: 402,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }
      throw new Error(`AI API error: ${response.status}`);
    }

    return new Response(response.body, {
      headers: {
        ...corsHeaders,
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        'Connection': 'keep-alive',
      },
    });

  } catch (error) {
    console.error('Error in tutor-upsc-polity:', error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : 'Unknown error occurred' }),
      { 
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    );
  }
});

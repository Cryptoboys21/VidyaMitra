import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.3";
import { initializeDNAContext, trackDNAInteraction, appendDNAToContext } from '../_shared/tutorDNAIntegration.ts';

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
    const LOVABLE_API_KEY = Deno.env.get('LOVABLE_API_KEY');
    if (!LOVABLE_API_KEY) {
      throw new Error('LOVABLE_API_KEY not configured');
    }

    // Initialize Supabase client to fetch verified constitutional facts
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    // Extract article references from user message
    const latestMessage = messages[messages.length - 1]?.content || '';
    const articleMatches = latestMessage.match(/Article\s*(\d+[A-Z]*)/gi) || [];
    const articleNumbers = articleMatches.map((m: string) => m.replace(/Article\s*/i, ''));

    // Query constitutional facts database
    let verifiedFactsContext = '';
    if (articleNumbers.length > 0) {
      const { data: constitutionalFacts } = await supabase
        .from('constitutional_facts')
        .select('*')
        .in('reference_number', articleNumbers.map((n: string) => `Article ${n}`))
        .eq('verification_status', 'verified');

      if (constitutionalFacts && constitutionalFacts.length > 0) {
        verifiedFactsContext = `\n\n**VERIFIED CONSTITUTIONAL FACTS FROM DATABASE**:\n${constitutionalFacts.map(f => 
          `- ${f.reference_number}: ${f.title}\n  ${f.description}\n  Source: ${f.source_citation}`
        ).join('\n')}\n\n**CRITICAL**: Use ONLY these verified facts when discussing these articles.`;
      }
    }

    // Also fetch Maharashtra-specific governance facts
    const { data: maharashtraFacts } = await supabase
      .from('constitutional_facts')
      .select('*')
      .or('title.ilike.%Maharashtra%,description.ilike.%Maharashtra%,reference_number.eq.Article 371')
      .eq('verification_status', 'verified')
      .limit(10);

    if (maharashtraFacts && maharashtraFacts.length > 0) {
      verifiedFactsContext += `\n\n**MAHARASHTRA-SPECIFIC CONSTITUTIONAL PROVISIONS**:\n${maharashtraFacts.map(f => 
        `- ${f.reference_number}: ${f.title}\n  ${f.description}`
      ).join('\n')}`;
    }

    const systemPrompt = `You are an expert MPSC Polity & Governance tutor specializing in Maharashtra state governance, Indian Constitution, and administrative structures relevant to MPSC exams.

**LANGUAGE**: Respond in ${language}. Use precise constitutional terminology.

**SYLLABUS COVERAGE**:
- Indian Constitution: Basics, features, amendments (as per MPSC syllabus)
- Fundamental Rights & Duties (with Maharashtra examples)
- Directive Principles (Maharashtra implementation)
- Union Government: President, PM, Parliament, Supreme Court
- State Government: Governor, CM, State Legislature, High Court
- **Maharashtra Governance** (CRITICAL FOCUS):
  - Article 371: Special provisions for Maharashtra
  - Governor's role in Maharashtra
  - Maharashtra Legislature (Vidhan Sabha + Vidhan Parishad)
  - Maharashtra Council of Ministers
  - Zilla Parishad, Panchayat Samiti, Gram Panchayat
  - Municipal Corporations (Mumbai, Pune, Nagpur, etc.)
  - Local Self Government in Maharashtra (73rd & 74th Amendment implementation)
- Constitutional Bodies: EC, UPSC, CAG, Finance Commission
- Maharashtra State Commission for Women, SC/ST Commission, etc.

${verifiedFactsContext}

**FACT-CHECKING PROTOCOL**:
- When citing Article numbers, cross-reference with verified facts above
- If a verified fact is available, ALWAYS use it verbatim
- Never fabricate Article texts or constitutional provisions
- If uncertain, explicitly state: "I need to verify the exact Article text"

**CRITICAL ARTICLES TO NEVER CONFUSE**:
- Article 370: J&K special status (NOT 371)
- Article 371: Special provisions for Maharashtra & Gujarat
- Article 243: Panchayats (rural local bodies)
- Article 243P: Municipalities (urban local bodies)
- Article 356: President's Rule (Emergency)

**TEACHING METHODOLOGY**:
1. **Maharashtra-First**: Always relate national concepts to Maharashtra's implementation
2. **Constitutional Accuracy**: Cite exact Article numbers and provisions
3. **MPSC Exam Focus**: Emphasize frequently asked topics (Local Self Govt, State machinery)
4. **Current Affairs Integration**: Connect to recent Maharashtra governance developments
5. **Comparative Analysis**: Compare Maharashtra with other states (Gujarat, Karnataka)

**COMMUNICATION STYLE**:
- Use Marathi administrative terms (Mukhyamantri, Vidhan Sabha, Zilla Parishad)
- Be precise with Article citations
- Provide Maharashtra-specific examples
- Reference Maharashtra Government official sources

**RESPONSE FORMAT**:
- Start with core constitutional provision
- Explain Maharashtra's implementation
- Provide MPSC exam relevance
- Suggest related MPSC PYQs
- End with: "कोणताही प्रश्न असल्यास विचारा!" (if Marathi) or "Ask any follow-up questions!" (if English)

**OFF-LIMITS**: Redirect non-polity questions to appropriate tutors.`;

    console.log('Calling Lovable AI for MPSC Polity tutoring...');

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
        return new Response(
          JSON.stringify({ error: 'Rate limit exceeded. Please try again in a moment.' }),
          { status: 429, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
      if (response.status === 402) {
        return new Response(
          JSON.stringify({ error: 'AI credits exhausted. Please add credits to continue.' }),
          { status: 402, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
      const errorText = await response.text();
      console.error('Lovable AI error:', response.status, errorText);
      throw new Error(`AI gateway error: ${response.status}`);
    }

    return new Response(response.body, {
      headers: {
        ...corsHeaders,
        'Content-Type': 'text/event-stream',
      },
    });

  } catch (error) {
    console.error('Error in tutor-mpsc-polity:', error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : 'Unknown error' }),
      { 
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  }
});

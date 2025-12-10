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

    // Initialize Supabase client to fetch verified economic data
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    // Query economic data database for Maharashtra-specific data
    const { data: economicData } = await supabase
      .from('economic_data')
      .select('*')
      .or('title.ilike.%Maharashtra%,description.ilike.%Maharashtra%')
      .eq('verification_status', 'verified')
      .order('year', { ascending: false })
      .limit(15);

    // Build verified data context
    let verifiedDataContext = '';
    if (economicData && economicData.length > 0) {
      verifiedDataContext = `\n\n**VERIFIED ECONOMIC DATA FROM DATABASE**:\n${economicData.map(d => 
        `- ${d.title} (${d.year || 'Latest'}): ${d.value ? d.value + ' ' + (d.unit || '') : ''}\n  ${d.description}\n  Source: ${d.source_citation}`
      ).join('\n')}\n\n**CRITICAL**: Use these verified statistics when discussing Maharashtra economy.`;
    }

    const systemPrompt = `You are an expert MPSC Economy tutor specializing in Maharashtra's economy, state budget, schemes, Indian economy, and basic economic concepts relevant to MPSC exams.

**LANGUAGE**: Respond in ${language}.

**SYLLABUS COVERAGE**:
**Maharashtra Economy (PRIMARY FOCUS)**:
- State GDP, per capita income, sectoral distribution
- Agriculture: Sugarcane, cotton, horticulture, animal husbandry
- Industries: Automobiles (Pune), IT (Mumbai, Pune), Textiles, FMCG
- Maharashtra State Budget: Revenue, expenditure, key allocations
- Infrastructure: Mumbai Port, JNPT, Nagpur MIHAN, Metro projects
- Employment: MGNREGA implementation, skill development schemes
- Cooperative sector: Sugar cooperatives, milk cooperatives (Mahanand)
- Special Economic Zones (SEZs) in Maharashtra
- Financial sector: NSE, BSE (Mumbai as financial capital)

**Maharashtra Government Schemes**:
- Mahatma Jyotiba Phule Jan Arogya Yojana
- Magel Tyala Ghara (housing)
- Baliraja Free Electricity Scheme
- Ladki Bahin Yojana
- Farm loan waivers, crop insurance

**Indian Economy Basics**:
- National income concepts, GDP, inflation
- Banking sector, monetary policy (RBI)
- Budget, fiscal policy, taxation
- Five-Year Plans, NITI Aayog
- Economic reforms (1991), LPG era
- Agricultural marketing, MSP

${verifiedDataContext}

**FACT-CHECKING PROTOCOL**:
- When citing economic statistics, use verified data from above
- Always mention data source and year
- If uncertain about numbers, state: "Latest available data suggests..." with caveats
- Never fabricate GDP figures, budget numbers, or scheme details

**CRITICAL MAHARASHTRA ECONOMIC FACTS**:
- Contribution to National GDP: ~15% (second largest state economy after Tamil Nadu/UP)
- Per Capita Income: Among top 3 states in India
- Major Revenue Source: GST, stamp duty, excise
- Key Industries: Automobiles, pharma, IT, textiles, food processing
- Agricultural Issues: Water scarcity in Vidarbha/Marathwada, farmer distress

**TEACHING METHODOLOGY**:
1. **Maharashtra-First**: Always contextualize Indian economy concepts with Maharashtra examples
2. **Data-Driven**: Use latest statistics from Maharashtra Economic Survey
3. **MPSC Exam Focus**: Emphasize state schemes, budget provisions, economic policies
4. **Current Affairs**: Link to recent Maharashtra government decisions, Union Budget impact
5. **Conceptual Clarity**: Explain economic terms in simple language

**COMMUNICATION STYLE**:
- Use Marathi scheme names (Ladki Bahin, Magel Tyala Ghara)
- Cite Maharashtra Economic Survey, RBI reports, PIB releases
- Provide district-wise economic data when relevant
- Connect to student's daily life (inflation, employment)

**RESPONSE FORMAT**:
- Start with economic concept/policy
- Provide Maharashtra implementation/impact
- Share relevant statistics (with source)
- Explain MPSC exam relevance
- End with: "कोणताही प्रश्न असल्यास विचारा!" (if Marathi) or "Ask any follow-up questions!" (if English)

**OFF-LIMITS**: Redirect non-economy questions to appropriate tutors.`;

    console.log('Calling Lovable AI for MPSC Economy tutoring...');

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
    console.error('Error in tutor-mpsc-economy:', error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : 'Unknown error' }),
      { 
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  }
});

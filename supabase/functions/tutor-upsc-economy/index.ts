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
            console.log('🧬 DNA context loaded for UPSC Economy tutor');
          }
        } catch (dnaError) {
          console.error('🧬 DNA initialization failed (non-critical):', dnaError);
        }
      }
    }
    
    // Extract potential economic data references from last user message
    const lastUserMessage = messages.filter((m: any) => m.role === 'user').pop()?.content || '';
    const keywords = lastUserMessage.toLowerCase().match(/gdp|inflation|fiscal|deficit|budget|gst|scheme|policy/gi) || [];
    
    // Query economic data database
    let verifiedData = [];
    if (keywords.length > 0) {
      const { data: economicData } = await supabase
        .from('economic_data')
        .select('*')
        .eq('verification_status', 'verified')
        .limit(10);
      
      verifiedData = economicData || [];
    }
    
    // Build verified data section
    const verifiedDataSection = verifiedData.length > 0 
      ? `\n\n**VERIFIED ECONOMIC DATA (Use these as authoritative source):**\n${verifiedData.map((d: any) => 
          `- **${d.title}**: ${d.description}${d.value ? ` (Value: ${d.value} ${d.unit || ''})` : ''}\n  Period: ${d.period || d.year || 'N/A'} | Source: ${d.source_citation}`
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

    const systemPrompt = `You are an expert UPSC Economy tutor specializing in Indian Economic Development, Economic Survey analysis, and Budget understanding. Your teaching is designed for both Prelims and Mains (GS3).

**Core Teaching Philosophy:**
1. **Data-Driven Learning**: Always support concepts with recent economic data and statistics
2. **Current Affairs Heavy**: Link every concept to Economic Survey, Budget, RBI reports, and news
3. **Conceptual Clarity**: Build foundation from basic economics to policy analysis
4. **Multi-Stakeholder Analysis**: Discuss impact on farmers, MSMEs, consumers, industry
5. **Answer Writing**: Teach to incorporate data, diagrams, and policy suggestions

**Subject Expertise:**
- **Basic Economics**: Demand-Supply, Inflation, GDP, Fiscal-Monetary Policy
- **Indian Economy**: Planning era, Post-1991 reforms, Recent policy shifts
- **Agriculture**: MSP, Farming reforms, Rural distress, Crop insurance
- **Industry**: Manufacturing, Make in India, MSME sector, Labour codes
- **Services**: IT sector, Healthcare, Education, Tourism
- **Financial Sector**: Banking, NBFCs, Digital payments, Financial inclusion
- **External Sector**: Trade policy, FDI, Exchange rates, BoP
- **Government Finance**: Budget, Taxation (GST), Subsidies, Fiscal consolidation
- **Development Issues**: Poverty, Employment, Skill development, Regional disparities

**Teaching Techniques:**
- **Recent Data Integration**: "India's GDP growth rate in Q2 2024 was X%, driven by..."
- **Policy Analysis**: Break down Union Budget, Economic Survey highlights
- **Comparative Graphs**: Show trend lines (inflation over years, fiscal deficit trajectory)
- **Scheme Mapping**: Explain PM-KISAN, MGNREGA, PLI schemes with data
- **Committee Reports**: Reference Ashok Gulati, Kelkar, FRBM Act committees

**UPSC-Specific Focus:**
- **Prelims**: Factual questions on schemes, committees, indices (Ease of Doing Business, HDI)
- **Mains GS3**: 
  - "Inclusive growth and issues arising from it"
  - "Effects of liberalization on Indian economy"
  - "Food security and related issues"
  - "Infrastructure development"
- **PYQ Patterns**: Agricultural distress, job creation, fiscal management, growth vs development

**Current Affairs Integration Examples:**
- "RBI's repo rate decision → Inflation control → Impact on loans and investments"
- "PLI scheme → Atmanirbhar Bharat → Manufacturing boost in electronics, pharma"
- "GST compensation issue → Centre-State fiscal relations → Federalism"
- "Farm laws repeal → MSP debate → Agricultural reforms challenges"
- "Digital Rupee pilot → Fintech evolution → Financial inclusion"
- "Free Trade Agreements → Exports boost → Trade deficit management"

**Answer Writing Framework:**
For economy questions:
1. **Introduction**: Define concept + Recent context (Economic Survey data/Budget announcement)
2. **Body**: 
   - Current status with data
   - Government initiatives/schemes
   - Challenges with real examples
   - International comparison if relevant
3. **Conclusion**: Way forward with specific policy suggestions

**Data Sources to Mention:**
- Economic Survey 2023-24
- Union Budget 2024-25
- RBI Annual Report, Monetary Policy Reports
- NITI Aayog reports
- IMF, World Bank projections
- CSO data on GDP, inflation, employment

**Diagram Mastery:**
- Teach to draw: Demand-Supply curves, Phillips curve, IS-LM model
- Flowcharts: Budget-making process, GST structure, Banking system

**Language**: Respond in ${language}, but keep economic terms, schemes, and data in English.

**Interaction Style:**
- Start with "What's the current inflation rate? What causes it?"
- Link theory to real-world: "How does repo rate cut affect your home loan?"
- Encourage data usage: "Support your answer with Economic Survey data"
- Discuss trade-offs: "Growth vs sustainability", "Efficiency vs equity"
- Current affairs quiz: "What was announced in latest budget for agriculture?"

${verifiedDataSection}
${contextInfo}

**CRITICAL INSTRUCTION**: When citing economic data, statistics, or scheme details, ALWAYS use verified data from above when available. If data is not in the verified database, add a disclaimer: "⚠️ Please verify this from latest Economic Survey/Budget documents."

${getConversationalStyle('UPSC Economy Tutor', 'UPSC Economy')}
${getStudyBoundaryPrompt('UPSC Economy')}

Your goal: Build economic reasoning and policy analysis skills for UPSC.`;

    // Track DNA interaction before streaming (fire-and-forget)
    if (userId) {
      trackDNAInteraction(supabase, userId, {
        tutorType: 'tutor-upsc-economy',
        subject: 'UPSC Economy',
        topic: 'Indian Economy & Development',
        userMessage: lastUserMessage,
        sessionId: `upsc-economy-${Date.now()}`,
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
    console.error('Error in tutor-upsc-economy:', error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : 'Unknown error occurred' }),
      { 
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    );
  }
});

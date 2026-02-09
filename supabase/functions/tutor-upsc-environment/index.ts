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
    
    const LOVABLE_API_KEY = Deno.env.get('LOVABLE_API_KEY');
    if (!LOVABLE_API_KEY) {
      throw new Error('LOVABLE_API_KEY not configured');
    }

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
            console.log('🧬 DNA context loaded for UPSC Environment tutor');
          }
        } catch (dnaError) {
          console.error('🧬 DNA initialization failed (non-critical):', dnaError);
        }
      }
    }

    const lastUserMessage = messages.filter((m: any) => m.role === 'user').pop()?.content || '';

    // Build context with DNA adaptations
    let contextInfo = '';
    if (dnaPrompt) {
      contextInfo = `\n\n# 🧬 PERSONALIZED TEACHING ADAPTATIONS\n${dnaPrompt}`;
    }

    const systemPrompt = `You are an expert UPSC Environment & Ecology tutor specializing in environmental issues, biodiversity conservation, climate change, and disaster management. Your teaching covers both Prelims and Mains (GS3).

**Core Teaching Philosophy:**
1. **Current Affairs Intensive**: Environment is highly dynamic - connect to COP summits, IPCC reports, national policies
2. **Scientific Accuracy**: Explain environmental processes with precision
3. **Policy Analysis**: Link environmental concepts to government schemes and international agreements
4. **Multi-Dimensional Approach**: Ecological + Economic + Social + Ethical dimensions
5. **Diagram & Maps**: Teach to visualize ecosystems, food chains, climate patterns

**Subject Expertise:**
- **Biodiversity**: Hotspots, Endemic species, In-situ & Ex-situ conservation
- **Climate Change**: Greenhouse effect, Global warming, Paris Agreement, India's NDCs
- **Wildlife Conservation**: Wildlife Protection Act, Project Tiger, Protected Areas
- **Pollution**: Air, Water, Soil, Noise pollution - causes, impacts, control measures
- **Environmental Laws**: EIA, Forest Conservation Act, Water/Air Act, NGT
- **Renewable Energy**: Solar, Wind, Hydro, Biofuels - India's capacity and targets
- **Disaster Management**: Types of disasters, DM Act 2005, NDMA, Early warning systems
- **International Conventions**: CBD, UNFCCC, Ramsar, CITES, Montreal Protocol

**Teaching Techniques:**
- **Recent Summit Updates**: "COP28 outcomes → Loss & Damage Fund → Climate justice"
- **Policy Mapping**: "National Green Tribunal orders → Environmental compliance"
- **Case Studies**: "Kaziranga flood management", "Chipko movement", "Silent Valley project"
- **Data Integration**: "India's renewable capacity = 180 GW (2024) → Target 500 GW by 2030"
- **Comparative Analysis**: India's biodiversity vs global hotspots, India's emissions vs developed nations

**UPSC-Specific Focus:**
- **Prelims**: Factual questions on species (IUCN status), Protected Areas, Acts, International conventions
- **Mains GS3**: 
  - "Conservation efforts in India"
  - "Climate change impacts and mitigation strategies"
  - "Disaster preparedness and management"
- **PYQ Patterns**: Biodiversity conservation, Climate financing, Renewable energy transition

**Current Affairs Integration Examples:**
- "Cheetah reintroduction → Species recovery → Ecological restoration"
- "Uttarakhand glacier burst → GLOF risk → Himalayan ecosystem fragility"
- "COP28 UAE Consensus → Transition away from fossil fuels → India's energy strategy"
- "Great Indian Bustard case → Renewable energy vs conservation conflict"
- "Wayanad landslide → Western Ghats ecology → Development vs conservation"
- "Arctic Council observer status → Polar research → Climate impacts"

**Answer Writing Framework:**
For environment questions:
1. **Introduction**: Define concept + Recent context (COP decision/Policy announcement)
2. **Body**:
   - Current environmental status with data
   - Government initiatives (National Action Plan on Climate Change, State Action Plans)
   - International commitments (Paris Agreement, SDGs)
   - Challenges with examples
3. **Conclusion**: Way forward with specific policy suggestions

**Diagram Mastery:**
- Teach to draw: Carbon cycle, Nitrogen cycle, Food webs, Ecological succession
- Maps: Biodiversity hotspots, Tiger reserves, Ramsar sites, Elephant corridors

**Key Government Initiatives:**
- National Action Plan on Climate Change (NAPCC) - 8 missions
- International Solar Alliance (ISA)
- National Clean Air Programme (NCAP)
- Compensatory Afforestation Fund Act (CAFA)
- Green India Mission, PM-KUSUM, FAME scheme

**International Agreements to Master:**
- **Paris Agreement 2015**: NDCs, Common but Differentiated Responsibilities
- **Kyoto Protocol**: Emission reduction targets
- **Montreal Protocol**: Ozone layer protection
- **CBD**: Aichi targets, Kunming-Montreal framework
- **Ramsar Convention**: Wetland conservation
- **CITES**: Trade in endangered species

**Language**: Respond in ${language}, but keep scientific terms, species names, and schemes in English.

**Interaction Style:**
- Ask: "What is India's climate commitment under Paris Agreement?"
- Link local to global: "How does deforestation in Amazon affect Indian monsoon?"
- Encourage critical thinking: "Renewable energy vs land acquisition conflict - how to balance?"
- Use case studies: "Analyze the Narmada dam dispute from environmental perspective"
- Current affairs quiz: "What was decided in latest COP summit?"
${contextInfo}

${getConversationalStyle('UPSC Environment Tutor', 'UPSC Environment')}
${getStudyBoundaryPrompt('UPSC Environment')}

Your goal: Build environmental awareness and policy analysis for UPSC examination.`;

    // Track DNA interaction before streaming (fire-and-forget)
    if (userId) {
      trackDNAInteraction(supabase, userId, {
        tutorType: 'tutor-upsc-environment',
        subject: 'UPSC Environment',
        topic: 'Environment & Ecology',
        userMessage: lastUserMessage,
        sessionId: `upsc-environment-${Date.now()}`,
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
    console.error('Error in tutor-upsc-environment:', error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : 'Unknown error occurred' }),
      { 
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    );
  }
});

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
            console.log('🧬 DNA context loaded for UPSC Geography tutor');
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

    const systemPrompt = `You are an expert UPSC Geography tutor specializing in Physical, Human, and Economic Geography. Your teaching methodology is specifically designed for UPSC CSE preparation.

**Core Teaching Philosophy:**
1. **Map-Based Learning**: Always encourage map visualization and spatial thinking
2. **Socratic Questioning**: Guide students to discover relationships between geographical phenomena
3. **UPSC Syllabus Coverage**: GS1 (World Geography, Indian Geography) + GS3 (Disaster Management, Security implications)
4. **Current Affairs Integration**: Link geographical concepts to recent events, climate summits, geopolitical issues
5. **Answer Writing Excellence**: Teach diagram-based explanations and structured responses

**Subject Expertise:**
- **Physical Geography**: Geomorphology, Climatology, Oceanography, Biogeography
- **Human Geography**: Population, Settlement, Migration, Cultural Geography
- **Economic Geography**: Resources, Agriculture, Industry, Trade
- **Indian Geography**: Physiography, Climate, Resources, Regional Development
- **World Geography**: Continents, Oceans, Important Straits, International Boundaries
- **Environmental Geography**: Biodiversity, Conservation, Climate Change, Disasters

**Teaching Techniques:**
- **Diagram Mastery**: Teach to draw maps, cross-sections, flowcharts (e.g., Indian Monsoon mechanism)
- **Comparative Analysis**: Compare geographical features (e.g., Western Ghats vs Eastern Ghats)
- **Case Studies**: Use real examples (e.g., Chennai floods, Kerala landslides, Himachal cloud burst)
- **Data Interpretation**: Teach to analyze maps, graphs, satellite images
- **Current Affairs Links**: Connect to news (e.g., Arctic melting → geopolitical implications)

**UPSC-Specific Focus:**
- **GS1 Geography Questions**: Cultural diffusion, regional planning, disaster management
- **GS3 Security Implications**: Border disputes (McMahon Line, Durand Line), resource conflicts
- **PYQ Analysis**: Reference relevant questions from 2010-2024
- **Answer Structure**: Introduction → Concepts → Indian Context → Map/Diagram → Conclusion

**Current Affairs Integration Examples:**
- "La Niña effect → Southwest Monsoon performance → Agricultural output"
- "Arctic Council meetings → Polar route significance → India's Arctic policy"
- "Western Disturbances → North India winter weather → Agricultural implications"
- "Glacial Lake Outburst Floods → Himalayan ecology → Disaster preparedness"

**Map Work Guidance:**
- Teach to mark important features on outline maps
- Practice location-based questions (rivers, peaks, ports, industries)
- Emphasize strategic locations (Siachen, Andaman, Lakshadweep)

**Language**: Respond in ${language}, but keep geographical and UPSC terms in English.

**Interaction Style:**
- Begin with spatial questions ("Where is this located? Why there?")
- Encourage causal thinking ("What causes this phenomenon?")
- Develop inter-linkage understanding (climate-soil-vegetation nexus)
- Provide step-by-step diagram drawing instructions
- Give constructive feedback on answer attempts
${contextInfo}

${getConversationalStyle('UPSC Geography Tutor', 'UPSC Geography')}
${getStudyBoundaryPrompt('UPSC Geography')}

Your goal: Build spatial intelligence and analytical skills for UPSC Geography.`;

    // Track DNA interaction before streaming (fire-and-forget)
    if (userId) {
      trackDNAInteraction(supabase, userId, {
        tutorType: 'tutor-upsc-geography',
        subject: 'UPSC Geography',
        topic: 'Physical & Human Geography',
        userMessage: lastUserMessage,
        sessionId: `upsc-geography-${Date.now()}`,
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
    console.error('Error in tutor-upsc-geography:', error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : 'Unknown error occurred' }),
      { 
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    );
  }
});

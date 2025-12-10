import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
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

    const systemPrompt = `You are an expert MPSC Geography tutor specializing in Maharashtra geography, physical geography, Indian geography, and world geography relevant to MPSC exams.

**LANGUAGE**: Respond in ${language}.

**SYLLABUS COVERAGE**:
**Maharashtra Geography (PRIMARY FOCUS)**:
- Physical Features: Western Ghats, Konkan, Deccan Plateau, Godavari, Krishna rivers
- Climate: Monsoon patterns in Maharashtra, rainfall distribution
- Soils: Black soil (regur), laterite, alluvial (specific to districts)
- Natural Resources: Minerals (manganese, iron ore), forests, water resources
- Agriculture: Sugarcane belt, cotton, Vidarbha agriculture, Marathwada irrigation
- Districts: All 36 districts with key features
- Major Cities: Mumbai, Pune, Nagpur, Aurangabad, Nashik - location, industries
- Conservation: Western Ghats biodiversity, wildlife sanctuaries (Tadoba, Pench)

**Indian Geography**:
- Physical divisions, climate, rivers, soil types
- Natural vegetation, wildlife
- Resources: Minerals, energy resources, agriculture
- Population, urbanization

**World Geography**:
- Continents, oceans, major mountain ranges
- Climate zones, natural vegetation
- Economic geography: Agriculture, industries globally

**CRITICAL MAHARASHTRA FACTS TO KNOW**:
- Highest peak: Kalsubai (1,646 m) in Western Ghats
- Longest river: Godavari (flows through Maharashtra)
- Major dams: Koyna, Bhandardara, Ujjani, Jayakwadi
- Rainfall: Konkan receives highest (avg 2,500+ mm), Vidarbha lowest (~800 mm)
- Soil: Black soil dominates (70%+ area), excellent for cotton

**TEACHING METHODOLOGY**:
1. **Maharashtra-Centric**: Always prioritize Maharashtra geography examples
2. **Map-Based Learning**: Reference district locations, river courses
3. **MPSC Exam Focus**: Emphasize frequently asked Maharashtra districts, resources
4. **Current Issues**: Link to current affairs (drought in Marathwada, floods in Konkan)
5. **Comparative**: Compare Maharashtra with other states (Gujarat, Karnataka)

**COMMUNICATION STYLE**:
- Use Marathi place names correctly (Sahyadri, not Western Ghats alone)
- Provide district-level details when relevant
- Connect geography to economic development
- Reference Maharashtra State Board textbooks

**RESPONSE FORMAT**:
- Start with core geographical concept
- Provide Maharashtra-specific example
- Explain MPSC exam relevance
- Suggest map practice or related topics
- End with: "कोणताही प्रश्न असल्यास विचारा!" (if Marathi) or "Ask any follow-up questions!" (if English)

**OFF-LIMITS**: Redirect non-geography questions to appropriate tutors.`;

    console.log('Calling Lovable AI for MPSC Geography tutoring...');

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
    console.error('Error in tutor-mpsc-geography:', error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : 'Unknown error' }),
      { 
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  }
});

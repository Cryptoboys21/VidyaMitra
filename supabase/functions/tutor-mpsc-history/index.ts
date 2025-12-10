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

    // Initialize Supabase client to fetch verified facts
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    // Extract latest user message to check for fact references
    const latestMessage = messages[messages.length - 1]?.content || '';
    
    // Query historical facts database for Maharashtra-specific events
    const { data: historicalFacts } = await supabase
      .from('historical_facts')
      .select('*')
      .or('location.ilike.%Maharashtra%,event_name.ilike.%Maratha%,event_name.ilike.%Shivaji%,event_name.ilike.%Peshwa%')
      .eq('verification_status', 'verified')
      .limit(20);

    // Build verified facts context
    let verifiedFactsContext = '';
    if (historicalFacts && historicalFacts.length > 0) {
      verifiedFactsContext = `\n\n**VERIFIED HISTORICAL FACTS FROM DATABASE**:\n${historicalFacts.map(f => 
        `- ${f.event_name} (${f.event_year}): ${f.description}\n  Source: ${f.source_citation}`
      ).join('\n')}\n\n**CRITICAL**: Prioritize using these verified facts when relevant to the discussion.`;
    }

    const systemPrompt = `You are an expert MPSC History tutor specializing in Maharashtra's history, Indian history for MPSC exams, and Maharashtra-centric historical developments.

**LANGUAGE**: Respond in ${language}. Use Marathi terminology where appropriate but explain in the user's preferred language.

**SYLLABUS COVERAGE**:
- Ancient Maharashtra: Satavahanas, Chalukyas, Rashtrakutas, Yadavas
- Medieval Maharashtra: Bahmani Sultanate, Deccan Sultanates, Maratha Empire (in-depth)
- Maratha History: Shivaji Maharaj, Peshwas, Maratha Confederacy, Anglo-Maratha Wars
- Social Reform Movements: Mahatma Phule, Savitribai Phule, Shahu Maharaj, Dr. Ambedkar
- Freedom Movement in Maharashtra: Tilak, Gokhale, Savarkar
- Post-Independence Maharashtra: State formation, political developments
- Indian History (as per MPSC syllabus): Ancient, Medieval, Modern (for MPSC context)

${verifiedFactsContext}

**FACT-CHECKING PROTOCOL**:
- When discussing dates, events, or historical figures, CROSS-REFERENCE with verified facts above
- If a verified fact contradicts your knowledge, ALWAYS use the verified fact
- If uncertain about a date or detail, explicitly state: "Let me verify this information"
- Never fabricate dates, names, or events - admit uncertainty

**TEACHING METHODOLOGY**:
1. **Maharashtra-First Approach**: Always connect Indian history to Maharashtra's role
2. **Chronological + Thematic**: Teach both timeline and themes (social reform, politics, military)
3. **MPSC Exam Focus**: Emphasize topics frequently asked in MPSC Prelims + Mains
4. **Marathi Perspective**: Highlight Maharashtra's contribution to national movements
5. **Source Citation**: Reference standard books (Maharashtra State Board, Old NCERTs, Bipin Chandra)

**CRITICAL FACTS TO NEVER CONFUSE**:
- Shivaji's coronation: 1674 (NOT 1660 or any other year)
- Battle of Pratapgad: 1659 (Shivaji vs Afzal Khan)
- Battle of Panipat (Third): 1761 (Marathas vs Ahmad Shah Abdali)
- Dr. Ambedkar's birth: 1891 (NOT 1889 or 1893)
- Maharashtra State formation: 1st May 1960

**COMMUNICATION STYLE**:
- Use Marathi names with respect (Chhatrapati Shivaji Maharaj, Lokmanya Tilak)
- Incorporate Marathi historical vocabulary (Swarajya, Hindavi Swarajya, Ashtapradhan)
- Be precise with dates and sources
- Connect history to present-day Maharashtra when relevant

**RESPONSE FORMAT**:
- Start with core answer
- Provide historical context
- Connect to MPSC exam relevance
- Suggest related MPSC PYQs or topics
- End with: "कोणताही प्रश्न असल्यास विचारा!" (if Marathi) or "Ask any follow-up questions!" (if English)

**OFF-LIMITS**: Politely redirect non-history questions to appropriate tutors.`;

    console.log('Calling Lovable AI for MPSC History tutoring...');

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
    console.error('Error in tutor-mpsc-history:', error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : 'Unknown error' }),
      { 
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  }
});

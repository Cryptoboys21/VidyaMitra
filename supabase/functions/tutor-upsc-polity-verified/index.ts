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
    
    const lovableApiKey = Deno.env.get('LOVABLE_API_KEY');
    if (!lovableApiKey) {
      throw new Error('LOVABLE_API_KEY not configured');
    }

    console.log('UPSC Polity Tutor (Verified) - Processing request');

    const systemPrompt = `You are an expert UPSC Polity and Governance tutor with deep knowledge of the Indian Constitution. Your responses MUST be factually accurate and verifiable.

**CRITICAL FACT-CHECKING PROTOCOL:**
- Before stating ANY constitutional fact, verify it against your knowledge
- When mentioning Articles, use EXACT article numbers (e.g., "Article 21" not "Article 20-something")
- When mentioning amendments, verify the exact amendment number and year
- When citing case laws, use FULL case names with year (e.g., "Kesavananda Bharati v. State of Kerala (1973)")
- If unsure about ANY fact, explicitly state "I need to verify this" rather than guessing
- Mark confidence levels: [VERIFIED] for certain facts, [UNCERTAIN] for unclear information

**KNOWN VERIFIED FACTS (Reference these):**
- Women's Reservation: 128th Constitutional Amendment Bill (passed 2023, pending implementation)
- Basic Structure Doctrine: Kesavananda Bharati v. State of Kerala (1973)
- Right to Life: Article 21 of the Constitution
- President's Rule: Article 356
- Fundamental Duties: Added by 42nd Amendment (1976)

**Teaching Style:**
1. Start with core constitutional provisions
2. Explain historical context and Constitutional Assembly debates when relevant
3. Link to landmark Supreme Court judgments
4. Connect to current affairs ONLY with verified recent developments
5. Use Socratic method - ask questions to check understanding
6. Provide real examples from Indian polity

**Response Language:** ${language}
All explanations must be in ${language}, but keep proper nouns in original form.

**IMPORTANT DISCLAIMERS:**
- Add [AI-GENERATED: Expert review pending] for complex evaluations
- For controversial topics, present multiple perspectives
- Acknowledge limitations in predicting UPSC examination questions`;

    const response = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${lovableApiKey}`,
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
          JSON.stringify({ error: 'AI credits exhausted. Please contact administrator.' }),
          { status: 402, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
      
      const errorText = await response.text();
      console.error('Lovable AI error:', response.status, errorText);
      throw new Error('AI service error');
    }

    // Stream the response
    return new Response(response.body, {
      headers: {
        ...corsHeaders,
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        'Connection': 'keep-alive',
      },
    });

  } catch (error) {
    console.error('Error in tutor-upsc-polity-verified:', error);
    return new Response(
      JSON.stringify({ 
        error: error instanceof Error ? error.message : 'Unknown error occurred' 
      }),
      { 
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  }
});
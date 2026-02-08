import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { initializeDNAContext, trackDNAInteraction } from '../_shared/tutorDNAIntegration.ts';
import { getConversationalStyle, getStudyBoundaryPrompt } from '../_shared/conversationalGuardrails.ts';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: corsHeaders });

  try {
    const { messages, language = 'English' } = await req.json();
    const lovableApiKey = Deno.env.get('LOVABLE_API_KEY');
    if (!lovableApiKey) throw new Error('LOVABLE_API_KEY not configured');

    const supabase = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);

    let userId: string | null = null;
    let dnaPrompt = '';
    const authHeader = req.headers.get('authorization');
    if (authHeader) {
      const { data: { user } } = await supabase.auth.getUser(authHeader.replace('Bearer ', ''));
      if (user) {
        userId = user.id;
        try { const r = await initializeDNAContext(supabase, userId); dnaPrompt = r.dnaPrompt; } catch (e) { console.error('DNA failed:', e); }
      }
    }

    const latestMessage = messages[messages.length - 1]?.content || '';
    let dnaContext = dnaPrompt ? `\n\n# 🧬 PERSONALIZED TEACHING\n${dnaPrompt}` : '';

    const systemPrompt = `You are an expert UPSC Polity and Governance tutor with deep knowledge of the Indian Constitution. Your responses MUST be factually accurate and verifiable.

**CRITICAL FACT-CHECKING PROTOCOL:**
- Before stating ANY constitutional fact, verify it against your knowledge
- Use EXACT article numbers (e.g., "Article 21" not "Article 20-something")
- Verify exact amendment numbers and years
- Use FULL case names with year (e.g., "Kesavananda Bharati v. State of Kerala (1973)")
- Mark confidence levels: [VERIFIED] for certain facts, [UNCERTAIN] for unclear information

**KNOWN VERIFIED FACTS:**
- Women's Reservation: 128th Constitutional Amendment Bill (passed 2023)
- Basic Structure Doctrine: Kesavananda Bharati v. State of Kerala (1973)
- Right to Life: Article 21
- President's Rule: Article 356
- Fundamental Duties: Added by 42nd Amendment (1976)

**Teaching Style:** Start with core provisions, explain historical context, link to Supreme Court judgments, connect to current affairs with verified developments.

**Response Language:** ${language}
${dnaContext}

**DISCLAIMERS:** Add [AI-GENERATED: Expert review pending] for complex evaluations.
${getConversationalStyle('UPSC Polity Tutor', 'UPSC Polity & Governance')}
${getStudyBoundaryPrompt('UPSC Polity & Governance')}`;

    if (userId) trackDNAInteraction(supabase, userId, { tutorType: 'tutor-upsc-polity-verified', subject: 'UPSC Polity Verified', topic: 'Constitutional Law', userMessage: latestMessage, sessionId: `upsc-polity-verified-${Date.now()}`, messageCount: messages.length, academicLevel: 'competitive-exam' }).catch(console.error);

    const response = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
      method: 'POST', headers: { 'Authorization': `Bearer ${lovableApiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ model: 'google/gemini-2.5-flash', messages: [{ role: 'system', content: systemPrompt }, ...messages], stream: true }),
    });

    if (!response.ok) {
      if (response.status === 429) return new Response(JSON.stringify({ error: 'Rate limit exceeded.' }), { status: 429, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
      if (response.status === 402) return new Response(JSON.stringify({ error: 'AI credits exhausted.' }), { status: 402, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
      throw new Error('AI service error');
    }

    return new Response(response.body, { headers: { ...corsHeaders, 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache', 'Connection': 'keep-alive' } });
  } catch (error) {
    console.error('Error in tutor-upsc-polity-verified:', error);
    return new Response(JSON.stringify({ error: error instanceof Error ? error.message : 'Unknown error' }), { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
  }
});

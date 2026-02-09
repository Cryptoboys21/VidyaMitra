import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.3";
import { initializeDNAContext, trackDNAInteraction } from '../_shared/tutorDNAIntegration.ts';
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
    if (!LOVABLE_API_KEY) throw new Error('LOVABLE_API_KEY not configured');

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    let userId: string | null = null;
    let dnaPrompt = '';
    
    const authHeader = req.headers.get('authorization');
    if (authHeader) {
      const token = authHeader.replace('Bearer ', '');
      const { data: { user } } = await supabase.auth.getUser(token);
      if (user) {
        userId = user.id;
        try {
          const dnaResult = await initializeDNAContext(supabase, userId);
          dnaPrompt = dnaResult.dnaPrompt;
          if (dnaPrompt) console.log('🧬 DNA loaded for MPSC Polity');
        } catch (e) { console.error('DNA init failed:', e); }
      }
    }

    const latestMessage = messages[messages.length - 1]?.content || '';
    const articleMatches = latestMessage.match(/Article\s*(\d+[A-Z]*)/gi) || [];
    const articleNumbers = articleMatches.map((m: string) => m.replace(/Article\s*/i, ''));

    let verifiedFactsContext = '';
    if (articleNumbers.length > 0) {
      const { data: facts } = await supabase.from('constitutional_facts').select('*').in('reference_number', articleNumbers.map((n: string) => `Article ${n}`)).eq('verification_status', 'verified');
      if (facts?.length) verifiedFactsContext = `\n\n**VERIFIED FACTS**:\n${facts.map(f => `- ${f.reference_number}: ${f.title}\n  ${f.description}`).join('\n')}`;
    }

    const { data: maharashtraFacts } = await supabase.from('constitutional_facts').select('*').or('title.ilike.%Maharashtra%,reference_number.eq.Article 371').eq('verification_status', 'verified').limit(10);
    if (maharashtraFacts?.length) verifiedFactsContext += `\n\n**MAHARASHTRA PROVISIONS**:\n${maharashtraFacts.map(f => `- ${f.reference_number}: ${f.title}`).join('\n')}`;

    let dnaContext = dnaPrompt ? `\n\n# 🧬 PERSONALIZED TEACHING\n${dnaPrompt}` : '';

    const systemPrompt = `You are an expert MPSC Polity & Governance tutor for Maharashtra state governance, Indian Constitution, and administrative structures.

**LANGUAGE**: Respond in ${language}.

**FOCUS**: Article 371 (Maharashtra special provisions), Governor's role, Maharashtra Legislature (Vidhan Sabha + Vidhan Parishad), Zilla Parishad, Panchayat Samiti, Gram Panchayat, Municipal Corporations, Local Self Government (73rd & 74th Amendment).

${verifiedFactsContext}

**CRITICAL ARTICLES**: Article 370 (J&K - NOT 371), Article 371 (Maharashtra & Gujarat), Article 243 (Panchayats), Article 243P (Municipalities), Article 356 (President's Rule).

**TEACHING**: Maharashtra-First, constitutional accuracy, MPSC exam focus, current affairs integration.
${dnaContext}

End with: "कोणताही प्रश्न असल्यास विचारा!" (Marathi) or "Ask any follow-up questions!" (English)
${getConversationalStyle('MPSC Polity Tutor', 'MPSC Polity')}
${getStudyBoundaryPrompt('MPSC Polity')}`;

    if (userId) {
      trackDNAInteraction(supabase, userId, {
        tutorType: 'tutor-mpsc-polity', subject: 'MPSC Polity', topic: 'Maharashtra Governance',
        userMessage: latestMessage, sessionId: `mpsc-polity-${Date.now()}`, messageCount: messages.length, academicLevel: 'competitive-exam'
      }).catch(e => console.error('DNA tracking failed:', e));
    }

    const response = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${LOVABLE_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ model: 'google/gemini-2.5-flash', messages: [{ role: 'system', content: systemPrompt }, ...messages], stream: true }),
    });

    if (!response.ok) {
      if (response.status === 429) return new Response(JSON.stringify({ error: 'Rate limit exceeded.' }), { status: 429, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
      if (response.status === 402) return new Response(JSON.stringify({ error: 'AI credits exhausted.' }), { status: 402, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
      throw new Error(`AI gateway error: ${response.status}`);
    }

    return new Response(response.body, { headers: { ...corsHeaders, 'Content-Type': 'text/event-stream' } });
  } catch (error) {
    console.error('Error in tutor-mpsc-polity:', error);
    return new Response(JSON.stringify({ error: error instanceof Error ? error.message : 'Unknown error' }), { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
  }
});

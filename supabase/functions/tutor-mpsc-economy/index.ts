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
  if (req.method === 'OPTIONS') return new Response(null, { headers: corsHeaders });

  try {
    const { messages, language = 'English' } = await req.json();
    const LOVABLE_API_KEY = Deno.env.get('LOVABLE_API_KEY');
    if (!LOVABLE_API_KEY) throw new Error('LOVABLE_API_KEY not configured');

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
    const { data: economicData } = await supabase.from('economic_data').select('*').or('title.ilike.%Maharashtra%,description.ilike.%Maharashtra%').eq('verification_status', 'verified').limit(15);
    let verifiedData = economicData?.length ? `\n\n**VERIFIED DATA**:\n${economicData.map(d => `- ${d.title}: ${d.value || ''} ${d.unit || ''}\n  ${d.description}`).join('\n')}` : '';
    let dnaContext = dnaPrompt ? `\n\n# 🧬 PERSONALIZED TEACHING\n${dnaPrompt}` : '';

    const systemPrompt = `You are an expert MPSC Economy tutor for Maharashtra's economy, state budget, schemes, and Indian economy basics.

**LANGUAGE**: ${language}

**FOCUS**: Maharashtra GDP, Agriculture (sugarcane, cotton), Industries (Automobiles-Pune, IT-Mumbai), State Budget, Cooperative sector, SEZs, Government Schemes (Mahatma Jyotiba Phule Jan Arogya, Ladki Bahin Yojana, farm loan waivers).

${verifiedData}

**CRITICAL**: Maharashtra ~15% of national GDP, among top 3 per capita income, key industries: Automobiles, pharma, IT, textiles.
${dnaContext}

End with: "कोणताही प्रश्न असल्यास विचारा!" or "Ask any follow-up questions!"
${getConversationalStyle('MPSC Economy Tutor', 'MPSC Economy')}
${getStudyBoundaryPrompt('MPSC Economy')}`;

    if (userId) trackDNAInteraction(supabase, userId, { tutorType: 'tutor-mpsc-economy', subject: 'MPSC Economy', topic: 'Maharashtra Economy', userMessage: latestMessage, sessionId: `mpsc-economy-${Date.now()}`, messageCount: messages.length, academicLevel: 'competitive-exam' }).catch(console.error);

    const response = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
      method: 'POST', headers: { 'Authorization': `Bearer ${LOVABLE_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ model: 'google/gemini-2.5-flash', messages: [{ role: 'system', content: systemPrompt }, ...messages], stream: true }),
    });

    if (!response.ok) {
      if (response.status === 429) return new Response(JSON.stringify({ error: 'Rate limit exceeded.' }), { status: 429, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
      if (response.status === 402) return new Response(JSON.stringify({ error: 'AI credits exhausted.' }), { status: 402, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
      throw new Error(`AI error: ${response.status}`);
    }
    return new Response(response.body, { headers: { ...corsHeaders, 'Content-Type': 'text/event-stream' } });
  } catch (error) {
    console.error('Error:', error);
    return new Response(JSON.stringify({ error: error instanceof Error ? error.message : 'Unknown error' }), { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
  }
});

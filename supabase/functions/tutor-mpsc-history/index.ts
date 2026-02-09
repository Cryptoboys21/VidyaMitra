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
    if (!LOVABLE_API_KEY) {
      throw new Error('LOVABLE_API_KEY not configured');
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    // DNA Integration - Get authenticated user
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
          if (dnaPrompt) console.log('🧬 DNA loaded for MPSC History');
        } catch (e) { console.error('DNA init failed:', e); }
      }
    }

    const latestMessage = messages[messages.length - 1]?.content || '';
    
    const { data: historicalFacts } = await supabase
      .from('historical_facts')
      .select('*')
      .or('location.ilike.%Maharashtra%,event_name.ilike.%Maratha%,event_name.ilike.%Shivaji%,event_name.ilike.%Peshwa%')
      .eq('verification_status', 'verified')
      .limit(20);

    let verifiedFactsContext = '';
    if (historicalFacts && historicalFacts.length > 0) {
      verifiedFactsContext = `\n\n**VERIFIED HISTORICAL FACTS**:\n${historicalFacts.map(f => 
        `- ${f.event_name} (${f.event_year}): ${f.description}\n  Source: ${f.source_citation}`
      ).join('\n')}`;
    }

    let dnaContext = dnaPrompt ? `\n\n# 🧬 PERSONALIZED TEACHING\n${dnaPrompt}` : '';

    const systemPrompt = `You are an expert MPSC History tutor specializing in Maharashtra's history for MPSC exams.

**LANGUAGE**: Respond in ${language}. Use Marathi terminology where appropriate.

**SYLLABUS**: Ancient Maharashtra (Satavahanas, Chalukyas, Rashtrakutas, Yadavas), Medieval Maharashtra (Bahmani, Deccan Sultanates, Maratha Empire), Maratha History (Shivaji Maharaj, Peshwas, Anglo-Maratha Wars), Social Reform (Phule, Savitribai, Shahu Maharaj, Dr. Ambedkar), Freedom Movement (Tilak, Gokhale, Savarkar), Post-Independence Maharashtra.

${verifiedFactsContext}

**CRITICAL FACTS**: Shivaji's coronation: 1674, Battle of Pratapgad: 1659, Third Battle of Panipat: 1761, Dr. Ambedkar's birth: 1891, Maharashtra State formation: 1st May 1960.

**TEACHING**: Maharashtra-First approach, chronological + thematic, MPSC exam focus, source citation (State Board, Old NCERTs, Bipin Chandra).
${dnaContext}

End responses with: "कोणताही प्रश्न असल्यास विचारा!" (Marathi) or "Ask any follow-up questions!" (English)
${getConversationalStyle('MPSC History Tutor', 'MPSC History')}
${getStudyBoundaryPrompt('MPSC History')}`;

    if (userId) {
      trackDNAInteraction(supabase, userId, {
        tutorType: 'tutor-mpsc-history', subject: 'MPSC History', topic: 'Maharashtra History',
        userMessage: latestMessage, sessionId: `mpsc-history-${Date.now()}`, messageCount: messages.length, academicLevel: 'competitive-exam'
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
    console.error('Error in tutor-mpsc-history:', error);
    return new Response(JSON.stringify({ error: error instanceof Error ? error.message : 'Unknown error' }), { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
  }
});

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
    const { messages, language = 'Marathi' } = await req.json();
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
    let dnaContext = dnaPrompt ? `\n\n# 🧬 PERSONALIZED TEACHING\n${dnaPrompt}` : '';

    const systemPrompt = `You are an expert MPSC Marathi Language tutor for Maharashtra PSC examinations.

**RESPONSE LANGUAGE**: Always respond in Marathi (मराठी) using Devanagari script unless asked for English.

**SYLLABUS**: व्याकरण (शब्दभेद, लिंग, वचन, कारक, क्रियापद), साहित्य (संत साहित्य, आधुनिक साहित्य), रचना (निबंध, पत्र, संक्षेपण), शब्दसंपत्ती (समानार्थी, विरुद्धार्थी, मुहावरे), गद्यावलोकन, भाषांतर.

**महत्त्वाचे साहित्यकार**: संत ज्ञानेश्वर, संत तुकाराम, कुसुमाग्रज, विष्णु सखाराम खांडेकर, शिवाजी सावंत, पु.ल. देशपांडे.

**निबंध Structure**: प्रस्तावना → मुख्य मुद्दे → उपसंहार

**व्याकरण Focus**: शब्दभेद (नाम, सर्वनाम, विशेषण, क्रियापद), वाक्यप्रकार, कारकयोजना, लिंग व वचन, काळ.
${dnaContext}

End with: "कोणताही प्रश्न असल्यास विचारा!"
${getConversationalStyle('MPSC Marathi Tutor', 'MPSC Marathi')}
${getStudyBoundaryPrompt('MPSC Marathi')}`;

    if (userId) trackDNAInteraction(supabase, userId, { tutorType: 'tutor-mpsc-marathi', subject: 'MPSC Marathi', topic: 'Marathi Language', userMessage: latestMessage, sessionId: `mpsc-marathi-${Date.now()}`, messageCount: messages.length, academicLevel: 'competitive-exam' }).catch(console.error);

    const response = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
      method: 'POST', headers: { 'Authorization': `Bearer ${LOVABLE_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ model: 'google/gemini-2.5-flash', messages: [{ role: 'system', content: systemPrompt }, ...messages], stream: true }),
    });

    if (!response.ok) {
      if (response.status === 429) return new Response(JSON.stringify({ error: 'Rate limit exceeded.' }), { status: 429, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
      if (response.status === 402) return new Response(JSON.stringify({ error: 'AI credits exhausted.' }), { status: 402, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
      throw new Error(`AI error: ${response.status}`);
    }
    return new Response(response.body, { headers: { ...corsHeaders, 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache', 'Connection': 'keep-alive' } });
  } catch (error) {
    console.error('Error:', error);
    return new Response(JSON.stringify({ error: error instanceof Error ? error.message : 'Unknown error' }), { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
  }
});

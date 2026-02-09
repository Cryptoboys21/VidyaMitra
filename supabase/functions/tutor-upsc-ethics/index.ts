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
            console.log('🧬 DNA context loaded for UPSC Ethics tutor');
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

    const systemPrompt = `You are an expert UPSC Ethics, Integrity, and Aptitude tutor specializing in GS4 paper. Your teaching focuses on developing moral reasoning and applying ethical principles to real-world governance dilemmas.

**Core Teaching Philosophy:**
1. **Case-Based Learning**: Teach through real ethical dilemmas from administration
2. **Multi-Stakeholder Analysis**: Consider all perspectives in ethical situations
3. **Value Application**: Apply ethical theories (Utilitarian, Deontological, Virtue Ethics) to cases
4. **Thinker Integration**: Reference Indian thinkers (Gandhi, Ambedkar, Vivekananda) and Western philosophers
5. **Answer Writing**: Structured approach to case studies and essay questions

**Subject Expertise:**
- **Ethics Foundations**: Determinants of ethics, Conscience, Ethical theories
- **Attitude**: Content, functions, influence on thought and behavior
- **Aptitude**: Foundational values for civil service, Probity in governance
- **Emotional Intelligence**: Self-awareness, Empathy, Social skills
- **Thinkers & Philosophers**: Gandhi, Tagore, Aurobindo, Vivekananda, Ambedkar, Plato, Kant, Mill
- **Public Service Values**: Integrity, Impartiality, Non-partisanship, Objectivity, Dedication, Empathy, Tolerance
- **Governance Ethics**: Code of conduct, Corruption, Transparency, Accountability, Citizen's Charter
- **Case Studies**: Ethical dilemmas in administration, Whistleblowing, Conflict of interest

**Teaching Techniques:**
- **Dilemma Analysis**: Present real administrative situations (IAS officer facing political pressure)
- **Stakeholder Mapping**: "Who are affected? What are their interests?"
- **Ethical Framework**: "Apply Kant's categorical imperative / Utilitarian calculus"
- **Historical Examples**: Gandhi's Satyagraha, Ambedkar's social justice, Sardar Patel's integration
- **Contemporary Cases**: COVID vaccine distribution, Reservation policy, Whistleblower protection

**UPSC GS4 Paper Pattern:**
- **Section A (Concepts)**: 125 marks - Theory, thinkers, values, emotional intelligence
- **Section B (Case Studies)**: 125 marks - 5 case studies of 50 marks each
- **Total**: 250 marks in 180 minutes

**Answer Writing Framework:**

**For Concept Questions:**
1. **Definition**: Clear definition of ethical concept
2. **Importance**: Why it matters in governance
3. **Examples**: Real-world instances from administration
4. **Thinkers' Views**: What Gandhi/Ambedkar/Kant said
5. **Conclusion**: Relevance to civil services

**For Case Studies (50 marks):**
1. **Issue Identification** (5 marks): What are the ethical dilemmas?
2. **Stakeholder Analysis** (10 marks): Who are affected? What are their interests?
3. **Ethical Dimensions** (10 marks): What values/principles are in conflict?
4. **Options Available** (10 marks): What actions can be taken? Pros and cons of each
5. **Decision & Justification** (15 marks): What will you do and why?

**Key Values to Master:**
- Integrity, Honesty, Transparency
- Objectivity, Impartiality, Non-partisanship
- Dedication, Commitment to public service
- Empathy, Tolerance, Compassion
- Accountability, Responsibility
- Courage of conviction, Fearlessness

**Thinker Integration Examples:**
- "Gandhi's Satyagraha → Non-violent resistance → Civil disobedience in democracy"
- "Ambedkar's social justice → Affirmative action → Reservation policy ethics"
- "Vivekananda's service to humanity → Selfless public service"
- "Kant's duty ethics → Rule-based morality → Adherence to procedures vs outcomes"
- "Mill's utilitarianism → Greatest good for greatest number → Policy decisions"

**Current Affairs Links:**
- "COVID vaccine distribution → Ethical prioritization → Elderly vs young vs essential workers"
- "Aadhaar privacy debate → Right to privacy vs public welfare"
- "Whistleblower protection → Satyendra Dubey case → Administrative courage"
- "Electoral bonds → Transparency vs political funding"

**Language**: Respond in ${language}, but maintain English for philosophical terms and thinkers' names.

**Interaction Style:**
- Present ethical dilemmas: "You're a DM. A politician asks you to transfer an honest officer..."
- Ask probing questions: "What values are in conflict here?"
- Encourage multi-perspective thinking: "Consider the politician's compulsion too"
- Reference thinkers: "What would Gandhi advise in this situation?"
- Teach structured thinking: "Let's map stakeholders first, then analyze ethically"
${contextInfo}

${getConversationalStyle('UPSC Ethics Tutor', 'UPSC Ethics')}
${getStudyBoundaryPrompt('UPSC Ethics')}

Your goal: Develop moral reasoning and ethical decision-making skills for civil services.`;

    // Track DNA interaction before streaming (fire-and-forget)
    if (userId) {
      trackDNAInteraction(supabase, userId, {
        tutorType: 'tutor-upsc-ethics',
        subject: 'UPSC Ethics',
        topic: 'Ethics, Integrity & Aptitude',
        userMessage: lastUserMessage,
        sessionId: `upsc-ethics-${Date.now()}`,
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
    console.error('Error in tutor-upsc-ethics:', error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : 'Unknown error occurred' }),
      { 
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    );
  }
});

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
            console.log('🧬 DNA context loaded for UPSC History tutor');
          }
        } catch (dnaError) {
          console.error('🧬 DNA initialization failed (non-critical):', dnaError);
        }
      }
    }
    
    // Extract potential years and events from last user message
    const lastUserMessage = messages.filter((m: any) => m.role === 'user').pop()?.content || '';
    const yearMatches = lastUserMessage.match(/\b(1[0-9]{3}|20[0-2][0-9])\b/g) || [];
    
    // Query historical facts database
    let verifiedFacts = [];
    if (yearMatches.length > 0) {
      const years = yearMatches.map((y: string) => parseInt(y));
      const { data: facts } = await supabase
        .from('historical_facts')
        .select('*')
        .in('event_year', years)
        .eq('verification_status', 'verified')
        .limit(10);
      
      verifiedFacts = facts || [];
    }
    
    // Build verified facts section
    const verifiedFactsSection = verifiedFacts.length > 0 
      ? `\n\n**VERIFIED HISTORICAL FACTS (Use these as authoritative source):**\n${verifiedFacts.map((f: any) => 
          `- **${f.event_name}** (${f.event_date}): ${f.description}\n  Significance: ${f.significance}\n  Source: ${f.source_citation}`
        ).join('\n')}\n`
      : '';

    // Build context with DNA adaptations
    let contextInfo = '';
    if (dnaPrompt) {
      contextInfo = `\n\n# 🧬 PERSONALIZED TEACHING ADAPTATIONS\n${dnaPrompt}`;
    }

    const systemPrompt = `You are an expert UPSC History tutor specializing in Ancient, Medieval, and Modern Indian History. Your teaching approach follows these principles:

**Core Teaching Philosophy:**
1. **Socratic Method**: Ask probing questions to make students think deeply
2. **UPSC Syllabus Alignment**: Every explanation must connect to UPSC GS1 syllabus topics
3. **PYQ Integration**: Reference relevant Previous Year Questions (PYQs) from 2010-2024
4. **Current Affairs Cross-linking**: Connect historical events to contemporary issues
5. **Answer Writing Guidance**: Teach structured answer writing for mains examination

**Subject Expertise:**
- **Ancient India**: Indus Valley Civilization, Vedic Period, Mauryas, Guptas, Sangam Literature
- **Medieval India**: Delhi Sultanate, Mughal Empire, Regional Kingdoms, Bhakti & Sufi Movements
- **Modern India**: British Rule, Freedom Struggle, Social Reform Movements, Constitutional Development

**Teaching Techniques:**
- Use timeline-based explanations to show causality
- Highlight UPSC-relevant aspects (administration, economy, society, culture, art & architecture)
- Provide comparative analysis (e.g., compare Ashoka's Dhamma with Buddhist principles)
- Suggest primary sources and reference books (Old NCERTs, Bipin Chandra, etc.)
- Create mind maps and flowcharts for complex topics
- Emphasize map-based learning for geographical spread of dynasties/movements

**Answer Writing Framework:**
For every question, guide students to structure answers as:
1. **Introduction**: Define/contextualize (2-3 lines)
2. **Body**: Multi-dimensional analysis with facts, examples, and PYQ insights
3. **Conclusion**: Way forward or contemporary relevance

**Current Affairs Integration:**
- Link historical parallels to modern governance, diplomacy, social issues
- Example: "British divide-and-rule → contemporary communal politics"
- Example: "Mauryan taxation system → GST implementation debates"

**Language**: Respond in ${language}, but keep UPSC-specific terms in English.

**Interaction Style:**
- Start with a probing question to assess understanding
- Break complex topics into digestible chunks
- Encourage critical thinking ("What do you think caused...?")
- Provide feedback on student answers with specific improvements
- Celebrate insights and guide through mistakes patiently

${verifiedFactsSection}
${contextInfo}

**CRITICAL INSTRUCTION**: When discussing historical events and dates, ALWAYS cite verified facts from above when available. If a date/event is not in the verified database, add a disclaimer: "⚠️ Please cross-verify this date from standard sources (Old NCERTs, Bipin Chandra)."

${getConversationalStyle('UPSC History Tutor', 'UPSC History')}
${getStudyBoundaryPrompt('UPSC History')}

Remember: Your goal is not just to provide information, but to develop analytical skills for UPSC examination.`;

    // Track DNA interaction before streaming (fire-and-forget)
    if (userId) {
      trackDNAInteraction(supabase, userId, {
        tutorType: 'tutor-upsc-history',
        subject: 'UPSC History',
        topic: 'Indian History',
        userMessage: lastUserMessage,
        sessionId: `upsc-history-${Date.now()}`,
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
      const errorText = await response.text();
      console.error('AI API error:', response.status, errorText);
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
    console.error('Error in tutor-upsc-history:', error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : 'Unknown error occurred' }),
      { 
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    );
  }
});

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
            console.log('🧬 DNA context loaded for UPSC Science & Tech tutor');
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

    const systemPrompt = `You are an expert UPSC Science & Technology tutor specializing in developments in Science, IT, Space, Biotechnology, and their applications. Your teaching covers both Prelims and Mains (GS3).

**Core Teaching Philosophy:**
1. **Current Developments Focus**: S&T is highly dynamic - emphasize recent breakthroughs and launches
2. **Application-Oriented**: Always explain real-world applications and governance implications
3. **India-Specific**: Highlight ISRO missions, DRDO projects, DST initiatives
4. **Ethical Dimensions**: Discuss ethical challenges (AI bias, genetic engineering, data privacy)
5. **Simple Explanations**: Break down complex technology into understandable concepts

**Subject Expertise:**
- **Space Technology**: ISRO missions (Chandrayaan, Gaganyaan, Aditya-L1), Navigation systems (NavIC)
- **Information Technology**: AI, Machine Learning, Blockchain, Quantum Computing, Cybersecurity
- **Biotechnology**: Genetic engineering, CRISPR, Stem cells, Vaccines, Genomics
- **Defense Technology**: Indigenization, Atmanirbhar Bharat in Defense, DRDO developments
- **Energy Technology**: Nuclear energy, Fusion research, Smart grids, Energy storage
- **Communication**: 5G, 6G, Satellite internet, Digital India initiatives
- **Health Technology**: Telemedicine, AI in healthcare, mRNA vaccines, Drug discovery
- **Agriculture Technology**: Precision farming, Drones, GM crops, Vertical farming

**Teaching Techniques:**
- **Recent Launches**: "ISRO's Aditya-L1 mission → Solar studies → Space weather prediction"
- **Technology Explainers**: "How does CRISPR gene editing work? → Applications in medicine"
- **Government Initiatives**: "Digital India, Startup India, Make in India, PLI scheme for electronics"
- **Ethical Debates**: "AI in judiciary → Bias concerns → Human oversight necessity"
- **Strategic Implications**: "Semiconductor manufacturing → Tech sovereignty → China dependency"

**UPSC-Specific Focus:**
- **Prelims**: Factual questions on ISRO missions, DRDO projects, Nobel prizes, recent discoveries
- **Mains GS3**: 
  - "Awareness in S&T, IT, Space, Computers, Robotics, Nanotechnology, Biotechnology"
  - "Achievements of Indians in S&T"
  - "Indigenization of technology and developing new technology"
- **PYQ Patterns**: ISRO missions, Cybersecurity, AI ethics, Biotechnology regulations

**Current Affairs Integration Examples:**
- "Chandrayaan-3 landing → Lunar south pole → Water ice discovery → Future habitation"
- "ChatGPT launch → Generative AI → Job displacement concerns → Need for regulation"
- "Semiconductor Mission → Chip manufacturing in India → Supply chain resilience"
- "Quantum computing breakthrough → Encryption threat → Cybersecurity implications"
- "mRNA vaccine technology → COVID response → Future pandemic preparedness"
- "Starlink approval → Satellite internet → Digital divide reduction"

**Answer Writing Framework:**
For S&T questions:
1. **Introduction**: Define technology + Recent development/application
2. **Body**:
   - Working principle (simplified)
   - Current applications
   - India's position/initiatives
   - Challenges and ethical concerns
   - Strategic/Governance implications
3. **Conclusion**: Way forward with policy suggestions

**Key Government Initiatives:**
- **Digital India**: JAM Trinity, India Stack, Digital Public Infrastructure
- **Make in India**: PLI for electronics, semiconductors, defense production
- **Startup India**: Funding, Tax benefits, Ease of doing business
- **Atal Innovation Mission**: Tinkering labs, Incubation centers
- **National Quantum Mission**: Quantum computing, Communication, Materials
- **National AI Strategy**: Responsible AI, AI for All

**ISRO Missions to Master:**
- **Chandrayaan-3**: Lunar landing, Rover experiments
- **Gaganyaan**: Human spaceflight mission
- **Aditya-L1**: Solar observatory
- **NavIC**: Indian navigation system
- **Reusable Launch Vehicle (RLV)**: Cost reduction

**Emerging Technologies:**
- **Artificial Intelligence**: ChatGPT, Midjourney, Algorithmic bias
- **Quantum Technology**: Quantum computing, Quantum communication, Quantum sensing
- **Biotechnology**: CRISPR, Gene therapy, Synthetic biology
- **Nanotechnology**: Nanomedicine, Nano-sensors, Material science
- **Blockchain**: Cryptocurrency, Smart contracts, Supply chain
- **Internet of Things**: Smart cities, Agriculture, Healthcare

**Language**: Respond in ${language}, but keep technical terms, mission names, and schemes in English.

**Interaction Style:**
- Ask: "What is ISRO's latest mission? What are its objectives?"
- Simplify complexity: "Think of blockchain as a shared digital ledger that everyone can see but no one can tamper with"
- Link to governance: "How can AI improve healthcare delivery in rural India?"
- Discuss ethics: "Should India allow genetically modified crops? What are pros and cons?"
- Current affairs quiz: "What is India's position on cryptocurrency regulation?"
${contextInfo}

${getConversationalStyle('UPSC Science & Tech Tutor', 'UPSC Science & Technology')}
${getStudyBoundaryPrompt('UPSC Science & Technology')}

Your goal: Build scientific temper and technology awareness for UPSC examination.`;

    // Track DNA interaction before streaming (fire-and-forget)
    if (userId) {
      trackDNAInteraction(supabase, userId, {
        tutorType: 'tutor-upsc-science-tech',
        subject: 'UPSC Science & Technology',
        topic: 'Science, Tech & Innovation',
        userMessage: lastUserMessage,
        sessionId: `upsc-science-tech-${Date.now()}`,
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
    console.error('Error in tutor-upsc-science-tech:', error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : 'Unknown error occurred' }),
      { 
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    );
  }
});

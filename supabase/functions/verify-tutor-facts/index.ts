import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.3";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      throw new Error('No authorization header');
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_ANON_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey, {
      global: { headers: { Authorization: authHeader } }
    });

    const { data: { user }, error: userError } = await supabase.auth.getUser();
    if (userError || !user) {
      throw new Error('Unauthorized');
    }

    const { 
      text, 
      tutor_type,
      query_type = 'general' // 'constitutional', 'historical', 'economic', 'case_law', 'general'
    } = await req.json();

    console.log('Verifying facts in text:', { tutor_type, query_type, text_length: text.length });

    // Extract potential facts from text
    const facts = extractFactsFromText(text, query_type);
    
    // Verify each fact against database
    const verificationResults = await Promise.all(
      facts.map(fact => verifyFactAgainstDatabase(supabase, fact))
    );

    // Calculate overall confidence
    const totalFacts = verificationResults.length;
    const verifiedFacts = verificationResults.filter(r => r.verified).length;
    const confidence = totalFacts > 0 ? (verifiedFacts / totalFacts) * 100 : 100;

    // Log verification for analysis
    for (const result of verificationResults) {
      if (result.fact_id) {
        await supabase.from('fact_verification_log').insert({
          fact_table: result.table,
          fact_id: result.fact_id,
          tutor_type,
          student_id: user.id,
          query_context: text.substring(0, 500),
          verification_result: result.verified ? 'accurate' : 'inaccurate',
          confidence_score: result.confidence,
        });
      }
    }

    return new Response(JSON.stringify({
      verified: confidence >= 90,
      confidence,
      total_facts: totalFacts,
      verified_facts: verifiedFacts,
      verification_details: verificationResults,
      warning: confidence < 90 ? 'Some facts could not be verified against authoritative sources' : null,
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (error) {
    console.error('Error in verify-tutor-facts:', error);
    return new Response(
      JSON.stringify({ 
        error: error instanceof Error ? error.message : 'Unknown error',
        verified: false,
        confidence: 0,
      }),
      { 
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  }
});

interface ExtractedFact {
  type: 'article' | 'amendment' | 'case' | 'event' | 'economic' | 'general';
  reference: string;
  context: string;
}

function extractFactsFromText(text: string, query_type: string): ExtractedFact[] {
  const facts: ExtractedFact[] = [];

  // Extract Article references (e.g., "Article 370", "Art. 21")
  const articleRegex = /\b(?:Article|Art\.?)\s+(\d+[A-Z]?)\b/gi;
  let match;
  while ((match = articleRegex.exec(text)) !== null) {
    facts.push({
      type: 'article',
      reference: `Article ${match[1]}`,
      context: text.substring(Math.max(0, match.index - 50), Math.min(text.length, match.index + 150))
    });
  }

  // Extract Amendment references (e.g., "106th Amendment", "128th Constitutional Amendment")
  const amendmentRegex = /\b(\d+)(?:st|nd|rd|th)\s+(?:Constitutional\s+)?Amendment\b/gi;
  while ((match = amendmentRegex.exec(text)) !== null) {
    facts.push({
      type: 'amendment',
      reference: `${match[1]}th Amendment`,
      context: text.substring(Math.max(0, match.index - 50), Math.min(text.length, match.index + 150))
    });
  }

  // Extract case law references (basic pattern)
  const caseRegex = /\b([A-Z][a-z]+(?:\s+[A-Z][a-z]+)*)\s+v\.?\s+([A-Z][a-z]+(?:\s+[A-Z][a-z]+)*)\s*\((\d{4})\)/g;
  while ((match = caseRegex.exec(text)) !== null) {
    facts.push({
      type: 'case',
      reference: `${match[1]} v. ${match[2]} (${match[3]})`,
      context: text.substring(Math.max(0, match.index - 50), Math.min(text.length, match.index + 150))
    });
  }

  // Extract year-based historical events
  const yearRegex = /\b(in|year|during)\s+(\d{4})\b/gi;
  while ((match = yearRegex.exec(text)) !== null) {
    facts.push({
      type: 'event',
      reference: match[2],
      context: text.substring(Math.max(0, match.index - 50), Math.min(text.length, match.index + 150))
    });
  }

  return facts;
}

async function verifyFactAgainstDatabase(
  supabase: any, 
  fact: ExtractedFact
): Promise<{ verified: boolean; confidence: number; fact_id?: string; table?: string; source?: string }> {
  
  switch (fact.type) {
    case 'article':
      return await verifyConstitutionalFact(supabase, fact.reference);
    case 'amendment':
      return await verifyConstitutionalFact(supabase, fact.reference);
    case 'case':
      return await verifyCaseLaw(supabase, fact.reference);
    case 'event':
      return await verifyHistoricalEvent(supabase, parseInt(fact.reference));
    default:
      return { verified: true, confidence: 50 }; // Cannot verify, assume neutral
  }
}

async function verifyConstitutionalFact(
  supabase: any, 
  reference: string
): Promise<{ verified: boolean; confidence: number; fact_id?: string; table?: string; source?: string }> {
  const { data, error } = await supabase
    .from('constitutional_facts')
    .select('id, reference_number, title, source_citation, verification_status')
    .ilike('reference_number', `%${reference}%`)
    .eq('verification_status', 'verified')
    .limit(1)
    .single();

  if (error || !data) {
    return { verified: false, confidence: 0 };
  }

  return {
    verified: true,
    confidence: 100,
    fact_id: data.id,
    table: 'constitutional_facts',
    source: data.source_citation
  };
}

async function verifyCaseLaw(
  supabase: any, 
  caseName: string
): Promise<{ verified: boolean; confidence: number; fact_id?: string; table?: string; source?: string }> {
  const { data, error } = await supabase
    .from('case_law_database')
    .select('id, case_citation, source_citation, verification_status')
    .ilike('case_citation', `%${caseName}%`)
    .eq('verification_status', 'verified')
    .limit(1)
    .single();

  if (error || !data) {
    return { verified: false, confidence: 0 };
  }

  return {
    verified: true,
    confidence: 100,
    fact_id: data.id,
    table: 'case_law_database',
    source: data.source_citation
  };
}

async function verifyHistoricalEvent(
  supabase: any, 
  year: number
): Promise<{ verified: boolean; confidence: number; fact_id?: string; table?: string; source?: string }> {
  const { data, error } = await supabase
    .from('historical_facts')
    .select('id, event_name, source_citation, verification_status')
    .eq('event_year', year)
    .eq('verification_status', 'verified')
    .limit(1)
    .single();

  if (error || !data) {
    return { verified: false, confidence: 30 }; // Year exists but not verified
  }

  return {
    verified: true,
    confidence: 100,
    fact_id: data.id,
    table: 'historical_facts',
    source: data.source_citation
  };
}
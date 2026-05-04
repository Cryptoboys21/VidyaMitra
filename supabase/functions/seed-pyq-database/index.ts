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
    if (!authHeader?.startsWith('Bearer ')) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY')!;

    const userClient = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } },
    });
    const token = authHeader.replace('Bearer ', '');
    const { data: claims, error: claimsErr } = await userClient.auth.getClaims(token);
    if (claimsErr || !claims?.claims?.sub) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const supabase = createClient(supabaseUrl, supabaseServiceKey);
    const { data: isAdmin } = await supabase.rpc('has_role', {
      _user_id: claims.claims.sub, _role: 'admin',
    });
    if (!isAdmin) {
      return new Response(JSON.stringify({ error: 'Forbidden: admin only' }), {
        status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const { batch_type, data_batch } = await req.json();

    console.log('Seeding database with:', { batch_type, records: data_batch.length });

    let results = { success: 0, errors: 0 };

    switch (batch_type) {
      case 'pyq':
        results = await seedPYQs(supabase, data_batch);
        break;
      case 'constitutional_facts':
        results = await seedConstitutionalFacts(supabase, data_batch);
        break;
      case 'historical_facts':
        results = await seedHistoricalFacts(supabase, data_batch);
        break;
      case 'economic_data':
        results = await seedEconomicData(supabase, data_batch);
        break;
      case 'case_law':
        results = await seedCaseLaw(supabase, data_batch);
        break;
      default:
        throw new Error(`Unknown batch type: ${batch_type}`);
    }

    return new Response(JSON.stringify(results), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (error) {
    console.error('Error in seed-pyq-database:', error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : 'Unknown error' }),
      { 
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  }
});

async function seedPYQs(supabase: any, questions: any[]) {
  let success = 0, errors = 0;

  for (const q of questions) {
    const { error } = await supabase.from('upsc_question_bank').insert({
      subject: q.subject,
      topic: q.topic,
      question_type: q.question_type,
      question_text: q.question_text,
      correct_answer: q.correct_answer,
      options: q.options || null,
      explanation: q.explanation,
      difficulty: q.difficulty,
      marks: q.marks,
      word_limit: q.word_limit,
      is_authentic_pyq: true,
      pyq_year: q.pyq_year,
      pyq_paper: q.pyq_paper,
      pyq_question_number: q.pyq_question_number,
      official_answer_key: q.official_answer_key,
      source_document: q.source_document,
      verification_status: 'verified_pyq',
      verified_at: new Date().toISOString(),
    });

    if (error) {
      console.error('Error inserting PYQ:', error);
      errors++;
    } else {
      success++;
    }
  }

  return { success, errors };
}

async function seedConstitutionalFacts(supabase: any, facts: any[]) {
  let success = 0, errors = 0;

  for (const fact of facts) {
    const { error } = await supabase.from('constitutional_facts').insert({
      fact_type: fact.fact_type,
      reference_number: fact.reference_number,
      title: fact.title,
      description: fact.description,
      enacted_date: fact.enacted_date,
      key_provisions: fact.key_provisions || [],
      related_articles: fact.related_articles || [],
      related_cases: fact.related_cases || [],
      source_citation: fact.source_citation,
      verification_status: 'verified',
      verified_at: new Date().toISOString(),
    });

    if (error) {
      console.error('Error inserting constitutional fact:', error);
      errors++;
    } else {
      success++;
    }
  }

  return { success, errors };
}

async function seedHistoricalFacts(supabase: any, facts: any[]) {
  let success = 0, errors = 0;

  for (const fact of facts) {
    const { error } = await supabase.from('historical_facts').insert({
      event_name: fact.event_name,
      event_type: fact.event_type,
      event_date: fact.event_date,
      event_year: fact.event_year,
      location: fact.location,
      key_figures: fact.key_figures || [],
      description: fact.description,
      significance: fact.significance,
      related_events: fact.related_events || [],
      source_citation: fact.source_citation,
      verification_status: 'verified',
      verified_at: new Date().toISOString(),
    });

    if (error) {
      console.error('Error inserting historical fact:', error);
      errors++;
    } else {
      success++;
    }
  }

  return { success, errors };
}

async function seedEconomicData(supabase: any, data: any[]) {
  let success = 0, errors = 0;

  for (const item of data) {
    const { error } = await supabase.from('economic_data').insert({
      data_type: item.data_type,
      title: item.title,
      description: item.description,
      value: item.value,
      unit: item.unit,
      year: item.year,
      period: item.period,
      source_organization: item.source_organization,
      related_policies: item.related_policies || [],
      key_features: item.key_features || [],
      source_citation: item.source_citation,
      verification_status: 'verified',
      verified_at: new Date().toISOString(),
    });

    if (error) {
      console.error('Error inserting economic data:', error);
      errors++;
    } else {
      success++;
    }
  }

  return { success, errors };
}

async function seedCaseLaw(supabase: any, cases: any[]) {
  let success = 0, errors = 0;

  for (const c of cases) {
    const { error } = await supabase.from('case_law_database').insert({
      case_name: c.case_name,
      case_citation: c.case_citation,
      court: c.court,
      judgment_date: c.judgment_date,
      judgment_year: c.judgment_year,
      bench_strength: c.bench_strength,
      judges: c.judges || [],
      key_issue: c.key_issue,
      judgment_summary: c.judgment_summary,
      constitutional_provisions: c.constitutional_provisions || [],
      overruled_cases: c.overruled_cases || [],
      key_principles: c.key_principles || [],
      importance_level: c.importance_level,
      source_citation: c.source_citation,
      verification_status: 'verified',
      verified_at: new Date().toISOString(),
    });

    if (error) {
      console.error('Error inserting case law:', error);
      errors++;
    } else {
      success++;
    }
  }

  return { success, errors };
}
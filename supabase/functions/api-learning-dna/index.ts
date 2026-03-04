// Public API: Learning DNA - Licensed endpoint for external institutes
import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { validateApiKey, logApiUsage } from '../_shared/apiKeyValidator.ts';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-api-key',
};

const ALLOWED_ACTIONS = ['get_dna', 'get_top_5', 'get_context', 'update', 'get_stats'];

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  const startTime = Date.now();
  let apiKeyId = '';

  try {
    const validation = await validateApiKey(req);
    if (!validation.valid || !validation.context) {
      return new Response(
        JSON.stringify({ error: validation.error }),
        { status: validation.statusCode || 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const ctx = validation.context;
    apiKeyId = ctx.apiKeyId;

    if (!ctx.permissions.learning_dna) {
      await logApiUsage(apiKeyId, 'learning-dna', 403, Date.now() - startTime);
      return new Response(
        JSON.stringify({ error: 'API key does not have learning_dna permission' }),
        { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const body = await req.json();
    const { action, student_external_id, event } = body;

    if (!action || !ALLOWED_ACTIONS.includes(action)) {
      await logApiUsage(apiKeyId, 'learning-dna', 400, Date.now() - startTime);
      return new Response(
        JSON.stringify({ error: `Invalid action. Allowed: ${ALLOWED_ACTIONS.join(', ')}` }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (!student_external_id) {
      await logApiUsage(apiKeyId, 'learning-dna', 400, Date.now() - startTime);
      return new Response(
        JSON.stringify({ error: 'student_external_id is required' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, serviceRoleKey);

    // Resolve student mapping
    const { data: mapping } = await supabase
      .from('api_student_mappings')
      .select('internal_student_id')
      .eq('institute_id', ctx.instituteId)
      .eq('external_student_id', student_external_id)
      .single();

    if (!mapping) {
      await logApiUsage(apiKeyId, 'learning-dna', 404, Date.now() - startTime, student_external_id);
      return new Response(
        JSON.stringify({ error: 'Student not found. Submit a Drishti scan first to register this student.' }),
        { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Forward to internal learning-dna-engine
    const internalBody: Record<string, unknown> = {
      action,
      student_id: mapping.internal_student_id,
    };
    if (event) internalBody.event = event;

    const internalResponse = await fetch(`${supabaseUrl}/functions/v1/learning-dna-engine`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${serviceRoleKey}`,
        'Content-Type': 'application/json',
        apikey: serviceRoleKey,
      },
      body: JSON.stringify(internalBody),
    });

    const result = await internalResponse.json();
    const latency = Date.now() - startTime;

    await logApiUsage(apiKeyId, 'learning-dna', internalResponse.status, latency, student_external_id);

    return new Response(
      JSON.stringify({
        ...result,
        student_external_id,
        latency_ms: latency,
      }),
      {
        status: internalResponse.status,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  } catch (error) {
    const latency = Date.now() - startTime;
    if (apiKeyId) {
      await logApiUsage(apiKeyId, 'learning-dna', 500, latency);
    }
    return new Response(
      JSON.stringify({ error: 'Internal server error', message: error.message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});

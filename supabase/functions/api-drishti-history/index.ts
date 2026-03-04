// Public API: Drishti History - Licensed endpoint for external institutes
import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { validateApiKey, logApiUsage } from '../_shared/apiKeyValidator.ts';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-api-key',
};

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

    if (!ctx.permissions.drishti_history) {
      await logApiUsage(apiKeyId, 'drishti-history', 403, Date.now() - startTime);
      return new Response(
        JSON.stringify({ error: 'API key does not have drishti_history permission' }),
        { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const url = new URL(req.url);
    const studentExternalId = url.searchParams.get('student_external_id');
    const limit = Math.min(parseInt(url.searchParams.get('limit') || '20'), 100);
    const offset = parseInt(url.searchParams.get('offset') || '0');

    if (!studentExternalId) {
      await logApiUsage(apiKeyId, 'drishti-history', 400, Date.now() - startTime);
      return new Response(
        JSON.stringify({ error: 'student_external_id query parameter is required' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, serviceRoleKey);

    // Resolve student mapping (must already exist)
    const { data: mapping } = await supabase
      .from('api_student_mappings')
      .select('internal_student_id')
      .eq('institute_id', ctx.instituteId)
      .eq('external_student_id', studentExternalId)
      .single();

    if (!mapping) {
      await logApiUsage(apiKeyId, 'drishti-history', 404, Date.now() - startTime, studentExternalId);
      return new Response(
        JSON.stringify({ error: 'Student not found. Submit a scan first to register this student.' }),
        { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Fetch scan history
    const { data: scans, error, count } = await supabase
      .from('drishti_scan_events')
      .select('id, subject, topic, chapter, is_correct, concept_tag, confidence, socratic_hint, error_step_text, correct_step_hint, error_severity, total_steps_detected, processing_latency_ms, status, created_at', { count: 'exact' })
      .eq('student_id', mapping.internal_student_id)
      .neq('status', 'processing')
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1);

    if (error) {
      throw error;
    }

    const latency = Date.now() - startTime;
    await logApiUsage(apiKeyId, 'drishti-history', 200, latency, studentExternalId);

    return new Response(
      JSON.stringify({
        student_external_id: studentExternalId,
        total: count || 0,
        limit,
        offset,
        scans: scans || [],
      }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    const latency = Date.now() - startTime;
    if (apiKeyId) {
      await logApiUsage(apiKeyId, 'drishti-history', 500, latency);
    }
    return new Response(
      JSON.stringify({ error: 'Internal server error', message: error.message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});

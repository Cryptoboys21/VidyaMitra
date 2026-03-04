// Public API: Drishti Scan - Licensed endpoint for external institutes
import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { validateApiKey, logApiUsage, resolveStudentId } from '../_shared/apiKeyValidator.ts';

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
  let studentExtId = '';

  try {
    // Validate API key
    const validation = await validateApiKey(req);
    if (!validation.valid || !validation.context) {
      return new Response(
        JSON.stringify({ error: validation.error }),
        { status: validation.statusCode || 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const ctx = validation.context;
    apiKeyId = ctx.apiKeyId;

    // Check permission
    if (!ctx.permissions.drishti_scan) {
      await logApiUsage(apiKeyId, 'drishti-scan', 403, Date.now() - startTime);
      return new Response(
        JSON.stringify({ error: 'API key does not have drishti_scan permission' }),
        { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Parse multipart form data
    const formData = await req.formData();
    const studentExternalId = formData.get('student_external_id') as string;
    studentExtId = studentExternalId || '';

    if (!studentExternalId) {
      await logApiUsage(apiKeyId, 'drishti-scan', 400, Date.now() - startTime, studentExtId);
      return new Response(
        JSON.stringify({ error: 'student_external_id is required' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Get images from form data
    const images: File[] = [];
    for (const [key, value] of formData.entries()) {
      if (key.startsWith('image') && value instanceof File) {
        images.push(value);
      }
    }

    if (images.length === 0) {
      await logApiUsage(apiKeyId, 'drishti-scan', 400, Date.now() - startTime, studentExtId);
      return new Response(
        JSON.stringify({ error: 'At least one image file is required (use field names: image, image1, image2, etc.)' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Resolve student mapping
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, serviceRoleKey);

    const { internalId } = await resolveStudentId(supabase, ctx.instituteId, studentExternalId);
    if (!internalId) {
      await logApiUsage(apiKeyId, 'drishti-scan', 500, Date.now() - startTime, studentExtId);
      return new Response(
        JSON.stringify({ error: 'Failed to resolve student mapping' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Forward to internal drishti-scan function
    const internalFormData = new FormData();
    for (const img of images) {
      internalFormData.append('image', img);
    }

    const metadata: Record<string, string> = {};
    for (const key of ['subject', 'topic', 'chapter', 'classroom_id']) {
      const val = formData.get(key);
      if (val) metadata[key] = val as string;
    }
    metadata.student_id = internalId;
    internalFormData.append('metadata', JSON.stringify(metadata));

    const internalResponse = await fetch(`${supabaseUrl}/functions/v1/drishti-scan`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${serviceRoleKey}`,
        apikey: serviceRoleKey,
        'x-student-id-override': internalId,
      },
      body: internalFormData,
    });

    const result = await internalResponse.json();
    const latency = Date.now() - startTime;

    await logApiUsage(apiKeyId, 'drishti-scan', internalResponse.status, latency, studentExtId);

    return new Response(
      JSON.stringify({
        ...result,
        student_external_id: studentExternalId,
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
      await logApiUsage(apiKeyId, 'drishti-scan', 500, latency, studentExtId);
    }
    return new Response(
      JSON.stringify({ error: 'Internal server error', message: error.message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});

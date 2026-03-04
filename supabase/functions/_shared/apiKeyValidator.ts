// Shared API Key Validation for Licensed API Endpoints
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

export interface ApiKeyContext {
  instituteId: string;
  apiKeyId: string;
  permissions: Record<string, boolean>;
  rateLimitPerMinute: number;
}

export interface ValidationResult {
  valid: boolean;
  context?: ApiKeyContext;
  error?: string;
  statusCode?: number;
}

async function hashApiKey(key: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(key);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
}

export async function validateApiKey(req: Request): Promise<ValidationResult> {
  const apiKey = req.headers.get('X-API-Key');
  
  if (!apiKey) {
    return { valid: false, error: 'Missing X-API-Key header', statusCode: 401 };
  }

  if (apiKey.length < 32) {
    return { valid: false, error: 'Invalid API key format', statusCode: 401 };
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
  const supabase = createClient(supabaseUrl, serviceRoleKey);

  const keyHash = await hashApiKey(apiKey);

  const { data: keyRecord, error } = await supabase
    .from('api_keys')
    .select('id, institute_id, permissions, rate_limit_per_minute, is_active, expires_at')
    .eq('key_hash', keyHash)
    .single();

  if (error || !keyRecord) {
    return { valid: false, error: 'Invalid API key', statusCode: 401 };
  }

  if (!keyRecord.is_active) {
    return { valid: false, error: 'API key is deactivated', statusCode: 403 };
  }

  if (keyRecord.expires_at && new Date(keyRecord.expires_at) < new Date()) {
    return { valid: false, error: 'API key has expired', statusCode: 403 };
  }

  // Rate limiting: count requests in the last minute
  const oneMinuteAgo = new Date(Date.now() - 60000).toISOString();
  const { count } = await supabase
    .from('api_usage_logs')
    .select('*', { count: 'exact', head: true })
    .eq('api_key_id', keyRecord.id)
    .gte('request_timestamp', oneMinuteAgo);

  if (count !== null && count >= keyRecord.rate_limit_per_minute) {
    return { valid: false, error: 'Rate limit exceeded', statusCode: 429 };
  }

  // Update last_used_at
  await supabase
    .from('api_keys')
    .update({ last_used_at: new Date().toISOString() })
    .eq('id', keyRecord.id);

  return {
    valid: true,
    context: {
      instituteId: keyRecord.institute_id,
      apiKeyId: keyRecord.id,
      permissions: keyRecord.permissions as Record<string, boolean>,
      rateLimitPerMinute: keyRecord.rate_limit_per_minute,
    },
  };
}

export async function logApiUsage(
  apiKeyId: string,
  endpoint: string,
  responseStatus: number,
  latencyMs: number,
  studentExternalId?: string,
  tokensUsed?: number,
) {
  const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
  const supabase = createClient(supabaseUrl, serviceRoleKey);

  await supabase.from('api_usage_logs').insert({
    api_key_id: apiKeyId,
    endpoint,
    student_external_id: studentExternalId || null,
    response_status: responseStatus,
    latency_ms: latencyMs,
    tokens_used: tokensUsed || 0,
  });
}

export function getRateLimitHeaders(context: ApiKeyContext, currentCount: number): Record<string, string> {
  const remaining = Math.max(0, context.rateLimitPerMinute - currentCount);
  const resetTime = new Date(Date.now() + 60000).toISOString();
  return {
    'X-RateLimit-Limit': String(context.rateLimitPerMinute),
    'X-RateLimit-Remaining': String(remaining),
    'X-RateLimit-Reset': resetTime,
  };
}

export async function resolveStudentId(
  supabase: any,
  instituteId: string,
  externalStudentId: string,
): Promise<{ internalId: string | null; created: boolean }> {
  // Check existing mapping
  const { data: existing } = await supabase
    .from('api_student_mappings')
    .select('internal_student_id')
    .eq('institute_id', instituteId)
    .eq('external_student_id', externalStudentId)
    .single();

  if (existing) {
    return { internalId: existing.internal_student_id, created: false };
  }

  // Auto-create an internal student ID for this external mapping
  const internalId = crypto.randomUUID();
  const { error } = await supabase.from('api_student_mappings').insert({
    institute_id: instituteId,
    external_student_id: externalStudentId,
    internal_student_id: internalId,
  });

  if (error) {
    return { internalId: null, created: false };
  }

  return { internalId, created: true };
}

import { createClient } from "https://esm.sh/@supabase/supabase-js@2.76.1";

// Rate limit tiers (requests per minute)
export const RATE_LIMITS = {
  free: 5,      // 5 requests per minute
  starter: 10,  // 10 requests per minute
  standard: 20, // 20 requests per minute
  premium: 30,  // 30 requests per minute
};

// Rate limit window in seconds
const RATE_WINDOW_SECONDS = 60;

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  resetAt: Date;
  planType: string;
}

/**
 * Check if user has exceeded rate limits
 * @param supabase - Supabase client instance (any version)
 * @param userId - User ID to check
 * @param endpoint - Endpoint being accessed (e.g., 'tutor-math', 'generate-mastery-test')
 * @returns RateLimitResult with allowed status and remaining requests
 */
export async function checkRateLimit(
  supabase: any, // Accept any Supabase client to avoid version conflicts
  userId: string,
  endpoint: string
): Promise<RateLimitResult> {
  
  // 1. Get user's subscription to determine rate limit tier
  const { data: subscription, error: subError } = await supabase
    .from('subscriptions')
    .select('plan_type')
    .eq('user_id', userId)
    .maybeSingle();

  if (subError) {
    console.error('Error fetching subscription:', subError);
    // Fail open with free tier limits on error
    return {
      allowed: true,
      remaining: RATE_LIMITS.free,
      resetAt: new Date(Date.now() + RATE_WINDOW_SECONDS * 1000),
      planType: 'free'
    };
  }

  const planType = (subscription as any)?.plan_type || 'free';
  const maxRequests = RATE_LIMITS[planType as keyof typeof RATE_LIMITS] || RATE_LIMITS.free;

  // 2. Calculate window start time (current minute)
  const now = new Date();
  const windowStart = new Date(now.getTime() - RATE_WINDOW_SECONDS * 1000);

  // 3. Count requests in current window for this user + endpoint
  const { data: existingLimits, error: countError } = await supabase
    .from('rate_limits')
    .select('request_count, window_start')
    .eq('user_id', userId)
    .eq('endpoint', endpoint)
    .gte('window_start', windowStart.toISOString())
    .order('window_start', { ascending: false })
    .limit(1)
    .maybeSingle();

  if (countError && countError.code !== 'PGRST116') {
    console.error('Error checking rate limits:', countError);
    // Fail open on error
    return {
      allowed: true,
      remaining: maxRequests,
      resetAt: new Date(Date.now() + RATE_WINDOW_SECONDS * 1000),
      planType
    };
  }

  let currentCount = 0;
  let recordId: string | null = null;

  if (existingLimits) {
    const recordAge = now.getTime() - new Date((existingLimits as any).window_start).getTime();
    
    // If record is within the window, use it
    if (recordAge < RATE_WINDOW_SECONDS * 1000) {
      currentCount = (existingLimits as any).request_count;
      recordId = (existingLimits as any).id;
    }
  }

  // 4. Check if limit exceeded
  if (currentCount >= maxRequests) {
    const resetAt = new Date(
      new Date((existingLimits as any).window_start).getTime() + RATE_WINDOW_SECONDS * 1000
    );
    
    return {
      allowed: false,
      remaining: 0,
      resetAt,
      planType
    };
  }

  // 5. Increment counter or create new record
  if (recordId) {
    // Update existing record
    // @ts-ignore - Service role bypasses RLS, types don't reflect this
    await supabase.from('rate_limits').update({ request_count: currentCount + 1 }).eq('id', recordId);
  } else {
    // Create new record for this window
    // @ts-ignore - Service role bypasses RLS, types don't reflect this  
    await supabase.from('rate_limits').insert({
      user_id: userId,
      endpoint,
      request_count: 1,
      window_start: now.toISOString()
    });
  }

  // 6. Clean up old records (async, fire and forget)
  cleanupOldRateLimits(supabase, userId).catch(err => 
    console.error('Rate limit cleanup error:', err)
  );

  return {
    allowed: true,
    remaining: maxRequests - currentCount - 1,
    resetAt: new Date(now.getTime() + RATE_WINDOW_SECONDS * 1000),
    planType
  };
}

/**
 * Clean up rate limit records older than 2 minutes
 * @param supabase - Supabase client instance (any version)
 * @param userId - User ID to clean up records for
 */
async function cleanupOldRateLimits(
  supabase: any, // Accept any Supabase client to avoid version conflicts
  userId: string
): Promise<void> {
  const cutoffTime = new Date(Date.now() - 2 * 60 * 1000); // 2 minutes ago
  
  await supabase
    .from('rate_limits')
    .delete()
    .eq('user_id', userId)
    .lt('window_start', cutoffTime.toISOString());
}

/**
 * Handle Lovable AI rate limit responses
 * @param response - Fetch response from Lovable AI
 * @returns Error object with user-friendly message
 */
export function handleLovableAIErrors(response: Response): { error: string; status: number } | null {
  if (response.status === 429) {
    return {
      error: 'AI service is experiencing high demand. Please wait a moment and try again.',
      status: 429
    };
  }
  
  if (response.status === 402) {
    return {
      error: 'AI service quota exceeded. Please contact support or try again later.',
      status: 402
    };
  }
  
  return null;
}

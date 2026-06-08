import { createClient, SupabaseClient } from '@supabase/supabase-js';

/**
 * Anon-only client helpers for E2E. NO service-role key is used anywhere.
 * Users are seeded the same way real users sign up: through supabase.auth.signUp,
 * which fires the handle_new_user() trigger to create the profile row.
 *
 * Required env:
 *   SUPABASE_URL                  Project URL
 *   SUPABASE_ANON_KEY             Anon / publishable key
 *   E2E_BASE_URL                  Preview URL (used by Playwright config)
 *   E2E_TEST_EMAIL_DOMAIN         Optional, default 'e2e.test'
 */
export const SUPABASE_URL = process.env.SUPABASE_URL!;
export const SUPABASE_ANON_KEY = process.env.SUPABASE_ANON_KEY!;

if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
  throw new Error(
    'Missing SUPABASE_URL / SUPABASE_ANON_KEY for E2E. Service-role key is NOT required.'
  );
}

const DOMAIN = process.env.E2E_TEST_EMAIL_DOMAIN || 'e2e.test';

export function uniqueEmail(prefix: string) {
  return `${prefix}-${Date.now()}-${Math.floor(Math.random() * 1e6)}@${DOMAIN}`;
}

export function anonClient(): SupabaseClient {
  return createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export interface SeededUser {
  id: string;
  email: string;
  password: string;
  client: SupabaseClient;
  accessToken: string;
}

/**
 * Sign up a user through the public auth.signUp endpoint and return a
 * client already authenticated as that user. Mirrors the real UI flow.
 *
 * Note: this requires the project's Auth settings to either have
 * email auto-confirm ON, or for the test domain to be whitelisted.
 * If sign-in fails because the email is unconfirmed, the test will skip.
 */
export async function signUpUser(
  role: 'student' | 'parent',
  overrides: Record<string, unknown> = {}
): Promise<SeededUser | null> {
  const email = uniqueEmail(role);
  const password = 'E2ePass!' + Math.random().toString(36).slice(2, 10);
  const client = anonClient();

  const { data: signUp, error: signUpErr } = await client.auth.signUp({
    email,
    password,
    options: {
      data: {
        full_name: `E2E ${role}`,
        role,
        grade: 10,
        country: 'India',
        curriculum_type: 'CBSE',
        medium: 'English',
        ...overrides,
      },
    },
  });

  if (signUpErr || !signUp.user) {
    console.warn('[e2e] signUp failed:', signUpErr?.message);
    return null;
  }

  // Try to sign in; if confirmation is required this will fail.
  const { data: session, error: signInErr } =
    await client.auth.signInWithPassword({ email, password });
  if (signInErr || !session.session) {
    console.warn('[e2e] signIn after signUp failed (likely email confirmation required):', signInErr?.message);
    return null;
  }

  return {
    id: signUp.user.id,
    email,
    password,
    client,
    accessToken: session.session.access_token,
  };
}

/**
 * Best-effort cleanup. Without service-role we cannot delete the auth user,
 * but we can sign out and let user-scoped RLS DELETE policies clean owned rows.
 * Stale test users in auth.users are acceptable noise for E2E and can be
 * pruned by a periodic admin job.
 */
export async function cleanupUser(u: SeededUser | null) {
  if (!u) return;
  try {
    await u.client.from('tutor_conversations').delete().eq('student_id', u.id);
    await u.client.from('subscriptions').delete().eq('user_id', u.id);
  } catch {
    /* RLS may forbid some deletes; ignore */
  }
  await u.client.auth.signOut();
}

/** Call an edge function as the authenticated user. */
export async function callEdge(
  u: SeededUser,
  fn: string,
  body: Record<string, unknown> = {}
) {
  const res = await fetch(`${SUPABASE_URL}/functions/v1/${fn}`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${u.accessToken}`,
      apikey: SUPABASE_ANON_KEY,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  });
  let json: any = null;
  try {
    json = await res.json();
  } catch {
    /* non-JSON body */
  }
  return { status: res.status, json };
}

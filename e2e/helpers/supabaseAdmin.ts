import { createClient, SupabaseClient } from '@supabase/supabase-js';

const url = process.env.SUPABASE_URL!;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;
const anonKey = process.env.SUPABASE_ANON_KEY!;

if (!url || !serviceKey || !anonKey) {
  throw new Error(
    'Missing SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY / SUPABASE_ANON_KEY env vars for E2E.'
  );
}

export const admin: SupabaseClient = createClient(url, serviceKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

export const anonClient = (): SupabaseClient =>
  createClient(url, anonKey, { auth: { persistSession: false } });

const DOMAIN = process.env.E2E_TEST_EMAIL_DOMAIN || 'e2e.test';

export function uniqueEmail(prefix: string) {
  return `${prefix}-${Date.now()}-${Math.floor(Math.random() * 1e6)}@${DOMAIN}`;
}

export interface SeededUser {
  id: string;
  email: string;
  password: string;
}

export async function createUser(
  role: 'student' | 'parent',
  overrides: Record<string, unknown> = {}
): Promise<SeededUser> {
  const email = uniqueEmail(role);
  const password = 'E2ePass!' + Math.random().toString(36).slice(2, 10);

  const { data, error } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: {
      full_name: `E2E ${role}`,
      role,
      grade: 10,
      country: 'India',
      curriculum_type: 'CBSE',
      medium: 'English',
      ...overrides,
    },
  });
  if (error || !data.user) throw new Error(`createUser failed: ${error?.message}`);
  return { id: data.user.id, email, password };
}

export async function deleteUser(userId: string) {
  // Cascade-clean app rows owned by user before deleting auth user.
  await admin.from('subscriptions').delete().eq('user_id', userId);
  await admin.from('educoin_transactions').delete().eq('user_id', userId);
  await admin.from('educoin_redemptions').delete().eq('user_id', userId);
  await admin.from('educoin_wallets').delete().eq('user_id', userId);
  await admin.from('educoin_monthly_limits').delete().eq('user_id', userId);
  await admin.from('tutor_conversations').delete().eq('student_id', userId);
  await admin.from('mastery_test_sessions').delete().eq('student_id', userId);
  await admin.from('topic_mastery').delete().eq('student_id', userId);
  await admin.from('teaching_sessions').delete().eq('student_id', userId);
  await admin.from('student_textbooks').delete().eq('student_id', userId);
  await admin.from('parent_students').delete().or(`parent_id.eq.${userId},student_id.eq.${userId}`);
  await admin.from('profiles').delete().eq('id', userId);
  await admin.auth.admin.deleteUser(userId);
}

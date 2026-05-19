import { test, expect } from '@playwright/test';
import { admin, anonClient, uniqueEmail, deleteUser } from './helpers/supabaseAdmin';

/**
 * Journey 1: Anonymous user signs up, profile row is auto-created via
 * handle_new_user(), and the first call to check-quota auto-initializes
 * a free-tier subscription with limit=10, used=0.
 */
test.describe('signup → profile → subscription init', () => {
  let userId: string | null = null;

  test.afterAll(async () => {
    if (userId) await deleteUser(userId);
  });

  test('signup creates profile and free subscription on first quota check', async () => {
    const client = anonClient();
    const email = uniqueEmail('signup');
    const password = 'E2ePass!abc123';

    const { data: signUp, error: signUpErr } = await client.auth.signUp({
      email,
      password,
      options: {
        data: {
          full_name: 'Signup E2E',
          role: 'student',
          grade: 10,
          country: 'India',
          curriculum_type: 'CBSE',
          medium: 'English',
        },
      },
    });
    expect(signUpErr).toBeNull();
    expect(signUp.user).toBeTruthy();
    userId = signUp.user!.id;

    // Profile auto-created by handle_new_user trigger
    const { data: profile } = await admin
      .from('profiles')
      .select('id, role, grade, curriculum_type')
      .eq('id', userId)
      .maybeSingle();
    expect(profile).toMatchObject({ role: 'student', grade: 10, curriculum_type: 'CBSE' });

    // Authenticate as the user, hit check-quota edge function
    const { data: session } = await client.auth.signInWithPassword({ email, password });
    expect(session.session?.access_token).toBeTruthy();

    const res = await fetch(`${process.env.SUPABASE_URL}/functions/v1/check-quota`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${session.session!.access_token}`,
        apikey: process.env.SUPABASE_ANON_KEY!,
      },
    });
    const body = await res.json();
    expect(res.status).toBe(200);
    expect(body.allowed).toBe(true);
    expect(body.subscription.plan_type).toBe('free');
    expect(body.subscription.questions_limit).toBe(10);
    expect(body.subscription.questions_used).toBe(1); // increment fired
  });
});

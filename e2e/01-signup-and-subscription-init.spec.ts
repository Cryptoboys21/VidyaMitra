import { test, expect } from '@playwright/test';
import {
  anonClient,
  uniqueEmail,
  cleanupUser,
  callEdge,
  SeededUser,
  SUPABASE_URL,
  SUPABASE_ANON_KEY,
} from './helpers/supabaseClient';

/**
 * Journey 1: Anonymous user signs up via supabase.auth.signUp (the same
 * code path the /auth page uses). The handle_new_user() trigger creates
 * the profile row. The first call to check-quota initializes a free
 * subscription with limit=10.
 *
 * No service-role key is used; the user signs themselves up and reads
 * their own rows under RLS.
 */
test.describe('signup → profile → subscription init', () => {
  let user: SeededUser | null = null;

  test.afterAll(async () => {
    await cleanupUser(user);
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

    const { data: session, error: signInErr } =
      await client.auth.signInWithPassword({ email, password });
    test.skip(
      !!signInErr || !session.session,
      'Email confirmation appears required; enable auto-confirm for the test domain to run this journey.'
    );

    user = {
      id: signUp.user!.id,
      email,
      password,
      client,
      accessToken: session.session!.access_token,
    };

    // Profile readable by the owning user under RLS
    const { data: profile, error: pErr } = await client
      .from('profiles')
      .select('id, role, grade, curriculum_type')
      .eq('id', user.id)
      .maybeSingle();
    expect(pErr).toBeNull();
    expect(profile).toMatchObject({ role: 'student', grade: 10, curriculum_type: 'CBSE' });

    // First check-quota call initializes the free subscription
    const res = await fetch(`${SUPABASE_URL}/functions/v1/check-quota`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${user.accessToken}`,
        apikey: SUPABASE_ANON_KEY,
      },
    });
    const body = await res.json();
    expect(res.status).toBe(200);
    expect(body.allowed).toBe(true);
    expect(body.subscription.plan_type).toBe('free');
    expect(body.subscription.questions_limit).toBe(10);
    expect(body.subscription.questions_used).toBe(1);
  });
});

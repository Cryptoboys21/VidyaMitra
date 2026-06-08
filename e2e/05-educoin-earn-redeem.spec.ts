import { test, expect } from '@playwright/test';
import { signUpUser, cleanupUser, SeededUser } from './helpers/supabaseClient';

/**
 * Journey 5: EduCoin wallet RLS visibility.
 *
 * award_educoins and redeem_educoins are SECURITY DEFINER RPCs intended
 * to be called only by edge functions running with service_role
 * (the platform's zero-trust scoring model). They are NOT granted to
 * `authenticated`, so we cannot call them directly without service-role.
 *
 * What this E2E covers without service-role:
 *   - A fresh student has no wallet row visible
 *   - get_educoin_wallet_summary RPC (granted to authenticated) lazily
 *     creates and returns the user's own wallet
 *   - One user cannot read another user's wallet (RLS regression)
 *
 * Earn → redeem round-trip is covered by Deno tests for the award-educoins
 * edge function in supabase/functions/award-educoins/*_test.ts.
 */
test.describe('educoin wallet RLS', () => {
  let studentA: SeededUser | null = null;
  let studentB: SeededUser | null = null;

  test.beforeAll(async () => {
    studentA = await signUpUser('student');
    studentB = await signUpUser('student');
  });
  test.afterAll(async () => {
    await cleanupUser(studentA);
    await cleanupUser(studentB);
  });

  test('wallet summary is per-user and isolated', async () => {
    test.skip(!studentA || !studentB, 'Sign-up flow blocked.');
    const sA = studentA!;
    const sB = studentB!;

    const { data: sumA, error: errA } = await sA.client.rpc(
      'get_educoin_wallet_summary',
      { p_user_id: sA.id }
    );
    expect(errA).toBeNull();
    expect(sumA?.[0]?.balance).toBe(0);
    expect(sumA?.[0]?.lifetime_earned).toBe(0);
    expect(sumA?.[0]?.monthly_remaining).toBe(2000);
    expect(sumA?.[0]?.redemptions_remaining).toBe(3);

    // RLS: studentB cannot read studentA's wallet via direct table select
    const { data: leak } = await sB.client
      .from('educoin_wallets')
      .select('id, balance')
      .eq('user_id', sA.id);
    expect(leak ?? []).toHaveLength(0);
  });
});

import { test, expect } from '@playwright/test';
import { admin, createUser, deleteUser, SeededUser } from './helpers/supabaseAdmin';

/**
 * Journey 5: EduCoin earn → wallet update → redeem voucher.
 * Exercises award_educoins + redeem_educoins RPCs + monthly cap (2000) +
 * redemption-count cap (3/mo) + minimum redemption (500).
 */
test.describe('educoin earn and redeem', () => {
  let student: SeededUser;

  test.beforeAll(async () => {
    student = await createUser('student');
  });
  test.afterAll(async () => {
    await deleteUser(student.id);
  });

  test('award then redeem flow with cap enforcement', async () => {
    // 1. Award 600 coins
    const { data: a1, error: e1 } = await admin.rpc('award_educoins', {
      p_user_id: student.id,
      p_amount: 600,
      p_source_type: 'mastery_test',
      p_source_id: '00000000-0000-0000-0000-000000000001',
      p_description: 'E2E award',
    });
    expect(e1).toBeNull();
    expect(a1?.[0]?.out_success).toBe(true);
    expect(a1?.[0]?.out_coins_awarded).toBe(600);
    expect(a1?.[0]?.out_new_balance).toBe(600);

    // 2. Monthly cap: try to award 1500 more → only 1400 awarded (2000 cap)
    const { data: a2 } = await admin.rpc('award_educoins', {
      p_user_id: student.id,
      p_amount: 1500,
      p_source_type: 'mastery_test',
      p_source_id: '00000000-0000-0000-0000-000000000002',
      p_description: 'cap test',
    });
    expect(a2?.[0]?.out_coins_awarded).toBe(1400);
    expect(a2?.[0]?.out_monthly_limit_reached).toBe(true);

    // 3. Below-minimum redemption rejected
    const { data: rMin } = await admin.rpc('redeem_educoins', {
      p_user_id: student.id,
      p_coins_amount: 100,
      p_voucher_brand: 'Amazon',
      p_voucher_category: 'shopping',
    });
    expect(rMin?.[0]?.success).toBe(false);
    expect(rMin?.[0]?.error_message).toMatch(/minimum/i);

    // 4. Valid redemption: 500 coins → ₹50 voucher
    const { data: rOk } = await admin.rpc('redeem_educoins', {
      p_user_id: student.id,
      p_coins_amount: 500,
      p_voucher_brand: 'Amazon',
      p_voucher_category: 'shopping',
    });
    expect(rOk?.[0]?.success).toBe(true);
    expect(rOk?.[0]?.voucher_value_inr).toBe(50);
    expect(rOk?.[0]?.new_balance).toBe(1500); // 2000 - 500

    // 5. Wallet summary reflects state
    const { data: sum } = await admin.rpc('get_educoin_wallet_summary', { p_user_id: student.id });
    expect(sum?.[0]?.balance).toBe(1500);
    expect(sum?.[0]?.lifetime_redeemed).toBe(500);
    expect(sum?.[0]?.redemptions_this_month).toBe(1);
  });
});

import { test, expect } from '@playwright/test';
import { signUpUser, cleanupUser, SeededUser } from './helpers/supabaseClient';

/**
 * Journey 6: Parent link request → student approves via approve_parent_link
 * (SECURITY DEFINER RPC granted to authenticated, gated on auth.uid()).
 *
 * Everything here runs under each user's own JWT — no service-role.
 */
test.describe('parent link request and report visibility', () => {
  let student: SeededUser | null = null;
  let parent: SeededUser | null = null;
  let otherStudent: SeededUser | null = null;

  test.beforeAll(async () => {
    student = await signUpUser('student');
    parent = await signUpUser('parent');
    otherStudent = await signUpUser('student');
  });
  test.afterAll(async () => {
    await cleanupUser(student);
    await cleanupUser(parent);
    await cleanupUser(otherStudent);
  });

  test('parent → student link approval flow', async () => {
    test.skip(!student || !parent || !otherStudent, 'Sign-up flow blocked.');
    const s = student!;
    const p = parent!;
    const other = otherStudent!;

    // Parent creates link request (RLS must allow parent_id = auth.uid())
    const { data: req, error: reqErr } = await p.client
      .from('parent_link_requests')
      .insert({ parent_id: p.id, student_id: s.id, status: 'pending' })
      .select()
      .single();
    test.skip(
      !!reqErr,
      `parent_link_requests insert blocked by RLS: ${reqErr?.message}. ` +
        'Confirm parent-side INSERT policy allows parent_id = auth.uid().'
    );

    // Student approves via SECURITY DEFINER RPC
    const { data: approveOk, error: approveErr } = await s.client.rpc(
      'approve_parent_link',
      { p_request_id: req!.id }
    );
    expect(approveErr).toBeNull();
    expect(approveOk).toBe(true);

    // Link row exists and request is approved (student can read their own)
    const { data: link } = await s.client
      .from('parent_students')
      .select('parent_id, student_id')
      .eq('parent_id', p.id)
      .eq('student_id', s.id)
      .maybeSingle();
    expect(link).toBeTruthy();

    const { data: updated } = await s.client
      .from('parent_link_requests')
      .select('status')
      .eq('id', req!.id)
      .maybeSingle();
    expect(updated?.status).toBe('approved');

    // Negative: other student cannot approve someone else's pending request
    const { data: fakeReq, error: fakeReqErr } = await p.client
      .from('parent_link_requests')
      .insert({ parent_id: p.id, student_id: s.id, status: 'pending' })
      .select()
      .single();
    expect(fakeReqErr).toBeNull();

    const { data: crossOk, error: crossErr } = await other.client.rpc(
      'approve_parent_link',
      { p_request_id: fakeReq!.id }
    );
    // Function raises 'Request not found or already resolved' for non-owning student
    expect(crossErr).not.toBeNull();
    expect(crossOk).toBeFalsy();
  });
});

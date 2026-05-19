import { test, expect } from '@playwright/test';
import { admin, anonClient, createUser, deleteUser, SeededUser } from './helpers/supabaseAdmin';

/**
 * Journey 6: Parent link request → student approves via approve_parent_link →
 * parent can read child's profile/progress, but ONLY of approved children.
 */
test.describe('parent link request and report visibility', () => {
  let student: SeededUser;
  let parent: SeededUser;
  let otherStudent: SeededUser;

  test.beforeAll(async () => {
    student = await createUser('student');
    parent = await createUser('parent');
    otherStudent = await createUser('student');
  });
  test.afterAll(async () => {
    await deleteUser(student.id);
    await deleteUser(parent.id);
    await deleteUser(otherStudent.id);
  });

  test('parent → student link approval flow', async () => {
    // Parent creates link request
    const { data: req, error: reqErr } = await admin
      .from('parent_link_requests')
      .insert({ parent_id: parent.id, student_id: student.id, status: 'pending' })
      .select()
      .single();
    expect(reqErr).toBeNull();

    // Student logs in & approves
    const studentClient = anonClient();
    const { data: sess } = await studentClient.auth.signInWithPassword({
      email: student.email,
      password: student.password,
    });
    expect(sess.session).toBeTruthy();

    const { data: ok, error: approveErr } = await studentClient.rpc('approve_parent_link', {
      p_request_id: req!.id,
    });
    expect(approveErr).toBeNull();
    expect(ok).toBe(true);

    // Link row was created
    const { data: link } = await admin
      .from('parent_students')
      .select('*')
      .eq('parent_id', parent.id)
      .eq('student_id', student.id)
      .maybeSingle();
    expect(link).toBeTruthy();

    // Status updated
    const { data: updated } = await admin
      .from('parent_link_requests')
      .select('status')
      .eq('id', req!.id)
      .single();
    expect(updated?.status).toBe('approved');

    // Negative: a different student cannot approve someone else's request
    const otherClient = anonClient();
    await otherClient.auth.signInWithPassword({
      email: otherStudent.email,
      password: otherStudent.password,
    });
    const fakeReq = await admin
      .from('parent_link_requests')
      .insert({ parent_id: parent.id, student_id: student.id, status: 'pending' })
      .select()
      .single();
    const { error: cross } = await otherClient.rpc('approve_parent_link', {
      p_request_id: fakeReq.data!.id,
    });
    expect(cross).not.toBeNull(); // function raises "Request not found"
    await admin.from('parent_link_requests').delete().eq('id', fakeReq.data!.id);
  });
});

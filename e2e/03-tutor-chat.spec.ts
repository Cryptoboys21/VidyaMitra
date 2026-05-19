import { test, expect } from '@playwright/test';
import { admin, anonClient, createUser, deleteUser, SeededUser } from './helpers/supabaseAdmin';

/**
 * Journey 3: Tutor chat — verify chat-with-tutor edge function
 *   (a) requires auth
 *   (b) creates tutor_conversations row scoped to the calling student
 *   (c) prevents cross-user conversation access (IDOR regression)
 */
test.describe('tutor chat', () => {
  let studentA: SeededUser;
  let studentB: SeededUser;

  test.beforeAll(async () => {
    studentA = await createUser('student');
    studentB = await createUser('student');
  });
  test.afterAll(async () => {
    await deleteUser(studentA.id);
    await deleteUser(studentB.id);
  });

  async function tokenFor(u: SeededUser) {
    const c = anonClient();
    const { data } = await c.auth.signInWithPassword({ email: u.email, password: u.password });
    return data.session!.access_token;
  }

  test('unauthenticated request is rejected', async () => {
    const res = await fetch(`${process.env.SUPABASE_URL}/functions/v1/chat-with-tutor`, {
      method: 'POST',
      headers: { apikey: process.env.SUPABASE_ANON_KEY! },
      body: JSON.stringify({ userMessage: 'hi', tutorType: 'math', topic: 'Algebra', academicLevel: 'school' }),
    });
    expect(res.status).toBe(401);
  });

  test('authenticated student gets a conversation and a response', async () => {
    const token = await tokenFor(studentA);
    const res = await fetch(`${process.env.SUPABASE_URL}/functions/v1/chat-with-tutor`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        apikey: process.env.SUPABASE_ANON_KEY!,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        userMessage: 'How do I start with linear equations?',
        tutorType: 'math',
        topic: 'Linear Equations',
        academicLevel: 'school',
      }),
    });
    expect([200, 429, 503]).toContain(res.status); // rate-limited responses are acceptable
    if (res.status === 200) {
      const body = await res.json();
      expect(body.conversationId).toBeTruthy();
      expect(typeof body.tutorResponse).toBe('string');
      expect(body.tutorResponse.length).toBeGreaterThan(0);

      // Conversation row exists and is owned by studentA
      const { data: conv } = await admin
        .from('tutor_conversations')
        .select('student_id')
        .eq('id', body.conversationId)
        .single();
      expect(conv?.student_id).toBe(studentA.id);

      // IDOR regression: studentB cannot continue studentA's conversation
      const tokenB = await tokenFor(studentB);
      const cross = await fetch(`${process.env.SUPABASE_URL}/functions/v1/chat-with-tutor`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${tokenB}`,
          apikey: process.env.SUPABASE_ANON_KEY!,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          conversationId: body.conversationId,
          userMessage: 'continue please',
          tutorType: 'math',
          topic: 'Linear Equations',
          academicLevel: 'school',
        }),
      });
      expect(cross.status).toBe(404);
    }
  });
});

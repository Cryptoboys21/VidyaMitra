import { test, expect } from '@playwright/test';
import {
  signUpUser,
  cleanupUser,
  callEdge,
  SeededUser,
  SUPABASE_URL,
  SUPABASE_ANON_KEY,
} from './helpers/supabaseClient';

/**
 * Journey 3: Tutor chat — verify chat-with-tutor edge function
 *   (a) requires auth
 *   (b) creates a tutor_conversations row scoped to the calling student
 *   (c) prevents cross-user conversation access (IDOR regression)
 *
 * No service-role: studentA reads their own conversation via RLS; the
 * cross-user check fires through the function which validates ownership.
 */
test.describe('tutor chat', () => {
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

  test('unauthenticated request is rejected', async () => {
    const res = await fetch(`${SUPABASE_URL}/functions/v1/chat-with-tutor`, {
      method: 'POST',
      headers: { apikey: SUPABASE_ANON_KEY },
      body: JSON.stringify({
        userMessage: 'hi',
        tutorType: 'math',
        topic: 'Algebra',
        academicLevel: 'school',
      }),
    });
    expect(res.status).toBe(401);
  });

  test('authenticated student gets a conversation and a response', async () => {
    test.skip(!studentA || !studentB, 'Sign-up flow blocked.');
    const sA = studentA!;
    const sB = studentB!;

    const { status, json } = await callEdge(sA, 'chat-with-tutor', {
      userMessage: 'How do I start with linear equations?',
      tutorType: 'math',
      topic: 'Linear Equations',
      academicLevel: 'school',
    });
    expect([200, 429, 503]).toContain(status);
    test.skip(status !== 200, `Edge function returned ${status} (rate-limit / quota).`);

    expect(json.conversationId).toBeTruthy();
    expect(typeof json.tutorResponse).toBe('string');
    expect(json.tutorResponse.length).toBeGreaterThan(0);

    // RLS: studentA can read their own conversation
    const { data: conv, error: convErr } = await sA.client
      .from('tutor_conversations')
      .select('student_id')
      .eq('id', json.conversationId)
      .maybeSingle();
    expect(convErr).toBeNull();
    expect(conv?.student_id).toBe(sA.id);

    // IDOR: studentB cannot continue studentA's conversation
    const cross = await callEdge(sB, 'chat-with-tutor', {
      conversationId: json.conversationId,
      userMessage: 'continue please',
      tutorType: 'math',
      topic: 'Linear Equations',
      academicLevel: 'school',
    });
    expect(cross.status).toBe(404);

    // RLS: studentB cannot read studentA's conversation directly
    const { data: leak } = await sB.client
      .from('tutor_conversations')
      .select('id')
      .eq('id', json.conversationId)
      .maybeSingle();
    expect(leak).toBeNull();
  });
});

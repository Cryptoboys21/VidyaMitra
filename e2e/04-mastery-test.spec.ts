import { test, expect } from '@playwright/test';
import { admin, createUser, deleteUser, SeededUser } from './helpers/supabaseAdmin';

/**
 * Journey 4: Mastery test atomic submission — verify submit_mastery_answer_atomic
 *   - rejects duplicate question_id
 *   - completes the session, sets score and topic_mastery on the last question
 *   - passes mark (>=70%) flips status to 'mastered'
 */
test.describe('mastery test atomic flow', () => {
  let student: SeededUser;
  let topicMasteryId: string;
  let sessionId: string;

  test.beforeAll(async () => {
    student = await createUser('student');

    const { data: tm, error: tmErr } = await admin
      .from('topic_mastery')
      .insert({
        student_id: student.id,
        subject: 'Mathematics',
        topic: 'E2E Topic',
        mastery_status: 'in_progress',
        mastery_score: 0,
      })
      .select()
      .single();
    if (tmErr) throw tmErr;
    topicMasteryId = tm.id;

    const { data: s, error: sErr } = await admin
      .from('mastery_test_sessions')
      .insert({
        student_id: student.id,
        topic_mastery_id: topicMasteryId,
        subject: 'Mathematics',
        topic: 'E2E Topic',
        total_questions: 3,
        questions_answered: 0,
        correct_answers: 0,
        status: 'active',
        started_at: new Date().toISOString(),
      })
      .select()
      .single();
    if (sErr) throw sErr;
    sessionId = s.id;
  });

  test.afterAll(async () => {
    await admin.from('mastery_question_responses').delete().eq('test_session_id', sessionId);
    await admin.from('mastery_test_sessions').delete().eq('id', sessionId);
    await admin.from('topic_mastery').delete().eq('id', topicMasteryId);
    await deleteUser(student.id);
  });

  async function submit(qid: string, correct: boolean) {
    return admin.rpc('submit_mastery_answer_atomic', {
      p_test_session_id: sessionId,
      p_student_id: student.id,
      p_question_id: qid,
      p_question_text: `Q ${qid}`,
      p_student_answer: 'a',
      p_is_correct: correct,
      p_ai_feedback: 'ok',
      p_difficulty: 'medium',
    });
  }

  test('answers 3/3, scores 100%, marks mastered', async () => {
    let r = await submit('q1', true);
    expect(r.error).toBeNull();
    r = await submit('q2', true);
    expect(r.error).toBeNull();

    // Duplicate submission for q2 must be rejected
    const dup = await submit('q2', true);
    expect(dup.error).toBeNull();
    expect(dup.data?.[0]?.success).toBe(false);
    expect(dup.data?.[0]?.error_message).toMatch(/already answered/i);

    r = await submit('q3', true);
    expect(r.error).toBeNull();
    const last = r.data?.[0];
    expect(last?.completed).toBe(true);
    expect(Number(last?.final_score)).toBe(100);
    expect(last?.passed).toBe(true);

    const { data: tm } = await admin
      .from('topic_mastery')
      .select('mastery_status, mastery_score')
      .eq('id', topicMasteryId)
      .single();
    expect(tm?.mastery_status).toBe('mastered');
    expect(Number(tm?.mastery_score)).toBe(100);
  });
});

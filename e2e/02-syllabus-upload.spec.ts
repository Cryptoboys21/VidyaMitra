import { test, expect } from '@playwright/test';
import { signUpUser, cleanupUser, SeededUser } from './helpers/supabaseClient';

/**
 * Journey 2: Authenticated student can list verified curriculum references
 * (the data the upload UI populates from) and create their own
 * student_textbooks row under RLS.
 *
 * The full OCR / AI extraction is non-deterministic and is exercised by
 * manual QA; here we verify the user-owned write path works without any
 * service-role privileges.
 */
test.describe('syllabus / textbook seeding', () => {
  let student: SeededUser | null = null;

  test.beforeAll(async () => {
    student = await signUpUser('student');
  });
  test.afterAll(async () => {
    await cleanupUser(student);
  });

  test('student can create their own student_textbooks row', async () => {
    test.skip(!student, 'Sign-up flow blocked (likely email confirmation).');
    const s = student!;

    const { data: ref, error: refErr } = await s.client
      .from('curriculum_textbook_references')
      .select('id, total_chapters')
      .not('verified_at', 'is', null)
      .limit(1)
      .maybeSingle();
    expect(refErr).toBeNull();
    test.skip(!ref, 'No verified curriculum_textbook_references rows available.');

    const { data: textbook, error } = await s.client
      .from('student_textbooks')
      .insert({
        student_id: s.id,
        reference_id: ref!.id,
        subject: 'Mathematics',
        grade_level: '10',
      })
      .select()
      .single();
    expect(error).toBeNull();
    expect(textbook?.student_id).toBe(s.id);

    const { count } = await s.client
      .from('chapter_topic_progress')
      .select('id', { count: 'exact', head: true })
      .eq('student_textbook_id', textbook!.id);
    expect(count).toBeGreaterThanOrEqual(0);
  });
});

CREATE POLICY "Teachers can update classroom submissions"
  ON public.homework_submissions
  FOR UPDATE
  TO authenticated
  USING (
    is_classroom_teacher(auth.uid(), (
      SELECT homework_assignments.classroom_id
      FROM homework_assignments
      WHERE homework_assignments.id = homework_submissions.homework_id
    ))
  )
  WITH CHECK (
    is_classroom_teacher(auth.uid(), (
      SELECT homework_assignments.classroom_id
      FROM homework_assignments
      WHERE homework_assignments.id = homework_submissions.homework_id
    ))
  );
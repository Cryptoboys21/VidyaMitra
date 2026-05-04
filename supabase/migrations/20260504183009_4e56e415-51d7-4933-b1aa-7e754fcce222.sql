
DROP POLICY IF EXISTS "Authenticated users can submit contact forms" ON public.contact_submissions;
CREATE POLICY "Anyone can submit contact forms"
ON public.contact_submissions
FOR INSERT
TO anon, authenticated
WITH CHECK (
  (auth.uid() IS NULL AND user_id IS NULL)
  OR (auth.uid() = user_id)
  OR (auth.uid() IS NOT NULL AND user_id IS NULL)
);

DROP POLICY IF EXISTS "Admins and reviewers can manage review queue" ON public.verification_review_queue;

CREATE POLICY "Admins manage review queue"
ON public.verification_review_queue
FOR ALL
TO authenticated
USING (has_role(auth.uid(), 'admin'::app_role))
WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Reviewers view unassigned or own assigned items"
ON public.verification_review_queue
FOR SELECT
TO authenticated
USING (
  has_role(auth.uid(), 'reviewer'::app_role)
  AND (reviewed_by IS NULL OR reviewed_by = auth.uid())
);

CREATE POLICY "Reviewers update only their assigned items"
ON public.verification_review_queue
FOR UPDATE
TO authenticated
USING (
  has_role(auth.uid(), 'reviewer'::app_role)
  AND (reviewed_by IS NULL OR reviewed_by = auth.uid())
)
WITH CHECK (
  has_role(auth.uid(), 'reviewer'::app_role)
  AND reviewed_by = auth.uid()
);

DROP POLICY IF EXISTS "Students can insert their own grades" ON public.student_grades;
CREATE POLICY "Students can insert their own grades"
ON public.student_grades
FOR INSERT
TO authenticated
WITH CHECK (
  auth.uid() = student_id
  AND (verified_status IS NULL OR verified_status = 'pending')
);

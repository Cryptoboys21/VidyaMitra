-- Phase 4 Part 2: Apply security policies with admin/reviewer roles

-- ============================================
-- 1. Fix verified_answers table policies
-- ============================================

DROP POLICY IF EXISTS "Authenticated users can manage verified answers" ON verified_answers;

CREATE POLICY "Authenticated users can view verified answers"
ON verified_answers FOR SELECT
USING (auth.uid() IS NOT NULL);

CREATE POLICY "Admins and reviewers can manage verified answers"
ON verified_answers FOR ALL
USING (
  has_role(auth.uid(), 'admin') OR 
  has_role(auth.uid(), 'reviewer')
);

-- ============================================
-- 2. Fix verification_review_queue table policies
-- ============================================

DROP POLICY IF EXISTS "Authenticated users can view review queue" ON verification_review_queue;
DROP POLICY IF EXISTS "Authenticated users can update review queue" ON verification_review_queue;

CREATE POLICY "Admins and reviewers can manage review queue"
ON verification_review_queue FOR ALL
USING (
  has_role(auth.uid(), 'admin') OR 
  has_role(auth.uid(), 'reviewer')
);

-- ============================================
-- 3. Add storage bucket policies for grade-documents
-- ============================================

-- Students can access their own grade documents
CREATE POLICY "Students can access own grade documents"
ON storage.objects FOR SELECT
USING (
  bucket_id = 'grade-documents' AND
  auth.uid()::text = (storage.foldername(name))[1]
);

-- Parents can access their linked students' grade documents
CREATE POLICY "Parents can access student grade documents"
ON storage.objects FOR SELECT
USING (
  bucket_id = 'grade-documents' AND
  EXISTS (
    SELECT 1 FROM parent_students
    WHERE parent_students.parent_id = auth.uid()
    AND (storage.foldername(name))[1] = parent_students.student_id::text
  )
);

-- Students can upload their own grade documents
CREATE POLICY "Students can upload own grade documents"
ON storage.objects FOR INSERT
WITH CHECK (
  bucket_id = 'grade-documents' AND
  auth.uid()::text = (storage.foldername(name))[1]
);

-- Students can delete their own grade documents
CREATE POLICY "Students can delete own grade documents"
ON storage.objects FOR DELETE
USING (
  bucket_id = 'grade-documents' AND
  auth.uid()::text = (storage.foldername(name))[1]
);

-- ============================================
-- 4. Add rate_limits table policies
-- ============================================

-- Users can only view their own rate limits
CREATE POLICY "Users can only view their rate limits"
ON rate_limits FOR SELECT
USING (user_id = auth.uid());

-- Only service role can manage rate limits
CREATE POLICY "Service role can manage rate limits"
ON rate_limits FOR ALL
TO service_role
USING (true)
WITH CHECK (true);

-- ============================================
-- 5. Improve service role payment policy
-- ============================================

DROP POLICY IF EXISTS "Service role can insert payments" ON payments;

CREATE POLICY "Service role can insert valid payments"
ON payments FOR INSERT
TO service_role
WITH CHECK (
  user_id IS NOT NULL AND
  amount > 0 AND
  status IN ('pending', 'completed', 'failed', 'cancelled')
);
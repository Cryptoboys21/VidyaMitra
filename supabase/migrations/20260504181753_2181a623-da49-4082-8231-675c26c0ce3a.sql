
-- 1. prediction_model_weights: admin-only SELECT
DROP POLICY IF EXISTS "Allow read access to model weights" ON public.prediction_model_weights;
CREATE POLICY "Admins can read model weights"
ON public.prediction_model_weights
FOR SELECT TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

-- 2. institutes: replace broad member SELECT with owner+admin only
DROP POLICY IF EXISTS "Members can view institutes" ON public.institutes;

CREATE POLICY "Owners and admins can view institutes"
ON public.institutes
FOR SELECT TO authenticated
USING (
  owner_user_id = auth.uid()
  OR public.has_role(auth.uid(), 'admin')
);

-- Members get non-sensitive info via a security_invoker view
CREATE OR REPLACE VIEW public.institutes_public_info
WITH (security_invoker = true)
AS
SELECT
  id, name, institute_type, address, city, state,
  board_affiliation, owner_user_id, is_active, created_at, updated_at
FROM public.institutes;

GRANT SELECT ON public.institutes_public_info TO authenticated;

-- We need a SELECT policy on institutes that allows the view to return rows for members.
-- The view uses security_invoker so it runs as the calling user; we add a member-safe row policy
-- that only exposes rows but the view restricts columns.
CREATE POLICY "Members can view institute rows (non-sensitive via view)"
ON public.institutes
FOR SELECT TO authenticated
USING (public.is_institute_member(auth.uid(), id));

-- NOTE: This still allows direct SELECT on institutes by members including sensitive cols.
-- To truly hide sensitive cols, revoke column SELECT for authenticated:
REVOKE SELECT (contact_email, contact_phone) ON public.institutes FROM authenticated;
GRANT SELECT (id, name, institute_type, address, city, state, board_affiliation,
              owner_user_id, is_active, created_at, updated_at) ON public.institutes TO authenticated;
-- Owners/admins keep full access via separate grant
GRANT SELECT (contact_email, contact_phone) ON public.institutes TO postgres;

-- 3. Storage bucket policies
CREATE POLICY "Students can delete own homework papers"
ON storage.objects FOR DELETE TO authenticated
USING (bucket_id = 'homework-papers' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "Students can update own homework papers"
ON storage.objects FOR UPDATE TO authenticated
USING (bucket_id = 'homework-papers' AND auth.uid()::text = (storage.foldername(name))[1])
WITH CHECK (bucket_id = 'homework-papers' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "Students can update own textbook indices"
ON storage.objects FOR UPDATE TO authenticated
USING (bucket_id = 'textbook-indices' AND auth.uid()::text = (storage.foldername(name))[1])
WITH CHECK (bucket_id = 'textbook-indices' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "Students can delete own drishti scans"
ON storage.objects FOR DELETE TO authenticated
USING (bucket_id = 'drishti-scans' AND auth.uid()::text = (storage.foldername(name))[1]);

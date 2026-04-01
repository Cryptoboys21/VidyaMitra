
-- Create parent_link_requests table for consent-based linking
CREATE TABLE public.parent_link_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  parent_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  student_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  resolved_at TIMESTAMPTZ,
  UNIQUE(parent_id, student_id)
);

ALTER TABLE public.parent_link_requests ENABLE ROW LEVEL SECURITY;

-- Parents can view their own requests
CREATE POLICY "Parents can view their link requests"
  ON public.parent_link_requests FOR SELECT TO authenticated
  USING (parent_id = auth.uid());

-- Students can view requests targeting them
CREATE POLICY "Students can view link requests for them"
  ON public.parent_link_requests FOR SELECT TO authenticated
  USING (student_id = auth.uid());

-- Parents can create link requests (but NOT actual links)
CREATE POLICY "Parents can create link requests"
  ON public.parent_link_requests FOR INSERT TO authenticated
  WITH CHECK (parent_id = auth.uid() AND status = 'pending');

-- Students can update (approve/reject) requests targeting them
CREATE POLICY "Students can resolve their link requests"
  ON public.parent_link_requests FOR UPDATE TO authenticated
  USING (student_id = auth.uid())
  WITH CHECK (student_id = auth.uid() AND status IN ('approved', 'rejected'));

-- Drop the insecure direct INSERT policy on parent_students
DROP POLICY IF EXISTS "Parents can link students" ON public.parent_students;

-- Add student-facing DELETE policy so students can remove unauthorized links
CREATE POLICY "Students can remove parent links"
  ON public.parent_students FOR DELETE TO authenticated
  USING (student_id = auth.uid());

-- Secure function: approve a parent link request and create the actual link
CREATE OR REPLACE FUNCTION public.approve_parent_link(p_request_id UUID)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_request RECORD;
BEGIN
  -- Get and lock the request, ensuring the caller is the student
  SELECT * INTO v_request
  FROM parent_link_requests
  WHERE id = p_request_id
    AND student_id = auth.uid()
    AND status = 'pending'
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Request not found or already resolved';
  END IF;

  -- Mark request as approved
  UPDATE parent_link_requests
  SET status = 'approved', resolved_at = now()
  WHERE id = p_request_id;

  -- Create the actual parent-student link
  INSERT INTO parent_students (parent_id, student_id)
  VALUES (v_request.parent_id, v_request.student_id)
  ON CONFLICT DO NOTHING;

  RETURN true;
END;
$$;

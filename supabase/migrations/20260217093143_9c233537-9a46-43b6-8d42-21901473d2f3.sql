
-- Add submission mode to assignments
ALTER TABLE homework_assignments
  ADD COLUMN IF NOT EXISTS submission_mode text NOT NULL DEFAULT 'online',
  ADD COLUMN IF NOT EXISTS allow_ai_tutor boolean NOT NULL DEFAULT true;

-- Add paper upload support to submissions
ALTER TABLE homework_submissions
  ADD COLUMN IF NOT EXISTS submission_type text NOT NULL DEFAULT 'online',
  ADD COLUMN IF NOT EXISTS paper_image_urls jsonb DEFAULT '[]'::jsonb;

-- Make answer_text nullable for paper uploads
ALTER TABLE homework_submissions
  ALTER COLUMN answer_text DROP NOT NULL;

-- Create storage bucket for paper homework
INSERT INTO storage.buckets (id, name, public)
VALUES ('homework-papers', 'homework-papers', false)
ON CONFLICT (id) DO NOTHING;

-- RLS: Students can upload to their own folder
CREATE POLICY "Students upload own homework papers"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'homework-papers' AND
    (storage.foldername(name))[1] = auth.uid()::text
  );

-- RLS: Students can view their own papers
CREATE POLICY "Students view own homework papers"
  ON storage.objects FOR SELECT TO authenticated
  USING (
    bucket_id = 'homework-papers' AND
    (storage.foldername(name))[1] = auth.uid()::text
  );

-- RLS: Teachers and admins can view all homework papers
CREATE POLICY "Teachers view homework papers"
  ON storage.objects FOR SELECT TO authenticated
  USING (
    bucket_id = 'homework-papers' AND
    (
      public.has_role(auth.uid(), 'teacher') OR
      public.has_role(auth.uid(), 'admin') OR
      public.has_role(auth.uid(), 'institute_admin')
    )
  );

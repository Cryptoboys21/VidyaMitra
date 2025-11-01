-- Make question-images bucket public to avoid signed URL expiration issues
-- These are educational images that students/parents view, no sensitive data

-- Update the bucket to be public
UPDATE storage.buckets 
SET public = true 
WHERE id = 'question-images';

-- Drop existing restrictive policies
DROP POLICY IF EXISTS "Students can view their own question images" ON storage.objects;
DROP POLICY IF EXISTS "Students can upload their own question images" ON storage.objects;
DROP POLICY IF EXISTS "Students can update their own question images" ON storage.objects;
DROP POLICY IF EXISTS "Students can delete their own question images" ON storage.objects;
DROP POLICY IF EXISTS "Parents can view their students' question images" ON storage.objects;

-- Create new public read policy for question images
CREATE POLICY "Anyone authenticated can view question images"
ON storage.objects FOR SELECT
USING (
  bucket_id = 'question-images' 
  AND auth.uid() IS NOT NULL
);

-- Students can upload their own question images (folder = user_id)
CREATE POLICY "Students can upload their own question images"
ON storage.objects FOR INSERT
WITH CHECK (
  bucket_id = 'question-images' 
  AND auth.uid()::text = (storage.foldername(name))[1]
);

-- Students can update their own question images
CREATE POLICY "Students can update their own question images"
ON storage.objects FOR UPDATE
USING (
  bucket_id = 'question-images' 
  AND auth.uid()::text = (storage.foldername(name))[1]
);

-- Students can delete their own question images
CREATE POLICY "Students can delete their own question images"
ON storage.objects FOR DELETE
USING (
  bucket_id = 'question-images' 
  AND auth.uid()::text = (storage.foldername(name))[1]
);

-- Verify bucket is now public
DO $$
DECLARE
  is_public BOOLEAN;
BEGIN
  SELECT public INTO is_public FROM storage.buckets WHERE id = 'question-images';
  IF is_public THEN
    RAISE NOTICE '✓ question-images bucket is now public';
  ELSE
    RAISE EXCEPTION 'Failed to make question-images bucket public';
  END IF;
END $$;
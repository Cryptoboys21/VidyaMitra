-- Make bucket private
UPDATE storage.buckets SET public = false WHERE id = 'question-images';

-- The existing SELECT policy already requires auth.uid() IS NOT NULL, 
-- but let's tighten it to only allow users to read their own images
DROP POLICY IF EXISTS "Anyone authenticated can view question images" ON storage.objects;

CREATE POLICY "Students can view their own question images"
ON storage.objects
FOR SELECT
TO authenticated
USING (
  bucket_id = 'question-images' 
  AND (storage.foldername(name))[1] = auth.uid()::text
);

-- Allow service_role full access for edge functions
CREATE POLICY "Service role full access question images"
ON storage.objects
FOR ALL
TO service_role
USING (bucket_id = 'question-images')
WITH CHECK (bucket_id = 'question-images');
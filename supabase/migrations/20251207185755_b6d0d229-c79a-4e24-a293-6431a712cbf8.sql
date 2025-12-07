-- Allow admins to upload reference textbook images
CREATE POLICY "Admins can upload reference textbook images"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'textbook-indices'
  AND (storage.foldername(name))[1] = 'references'
  AND public.has_role(auth.uid(), 'admin')
);

-- Allow admins to view reference textbook images
CREATE POLICY "Admins can view reference textbook images"
ON storage.objects FOR SELECT
TO authenticated
USING (
  bucket_id = 'textbook-indices'
  AND (storage.foldername(name))[1] = 'references'
  AND public.has_role(auth.uid(), 'admin')
);

-- Allow admins to delete reference textbook images
CREATE POLICY "Admins can delete reference textbook images"
ON storage.objects FOR DELETE
TO authenticated
USING (
  bucket_id = 'textbook-indices'
  AND (storage.foldername(name))[1] = 'references'
  AND public.has_role(auth.uid(), 'admin')
);
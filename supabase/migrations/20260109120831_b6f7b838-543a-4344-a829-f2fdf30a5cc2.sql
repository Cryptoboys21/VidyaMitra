-- Allow admins to upload topic images to the topic-uploads folder
CREATE POLICY "Admins can upload topic images"
ON storage.objects FOR INSERT
WITH CHECK (
  bucket_id = 'textbook-indices' 
  AND (storage.foldername(name))[1] = 'topic-uploads'
  AND public.has_role(auth.uid(), 'admin')
);

-- Allow admins to view topic images from topic-uploads folder
CREATE POLICY "Admins can view topic images"
ON storage.objects FOR SELECT
USING (
  bucket_id = 'textbook-indices' 
  AND (storage.foldername(name))[1] = 'topic-uploads'
  AND public.has_role(auth.uid(), 'admin')
);

-- Allow admins to delete topic images from topic-uploads folder
CREATE POLICY "Admins can delete topic images"
ON storage.objects FOR DELETE
USING (
  bucket_id = 'textbook-indices' 
  AND (storage.foldername(name))[1] = 'topic-uploads'
  AND public.has_role(auth.uid(), 'admin')
);
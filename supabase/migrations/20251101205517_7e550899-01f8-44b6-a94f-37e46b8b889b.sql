-- Create table to track per-user storage quotas
CREATE TABLE IF NOT EXISTS public.user_storage_quotas (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  bytes_used BIGINT NOT NULL DEFAULT 0,
  bytes_limit BIGINT NOT NULL DEFAULT 52428800, -- 50MB default limit per user
  file_count INTEGER NOT NULL DEFAULT 0,
  file_count_limit INTEGER NOT NULL DEFAULT 100, -- 100 files max per user
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  
  CONSTRAINT positive_bytes_used CHECK (bytes_used >= 0),
  CONSTRAINT positive_bytes_limit CHECK (bytes_limit > 0),
  CONSTRAINT positive_file_count CHECK (file_count >= 0),
  CONSTRAINT positive_file_count_limit CHECK (file_count_limit > 0)
);

-- Enable RLS
ALTER TABLE public.user_storage_quotas ENABLE ROW LEVEL SECURITY;

-- Policy: Users can view their own quota
CREATE POLICY "Users can view their own storage quota"
ON public.user_storage_quotas
FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

-- Policy: Users can insert their own quota (auto-creation)
CREATE POLICY "Users can insert their own storage quota"
ON public.user_storage_quotas
FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id);

-- Create index for fast lookups
CREATE INDEX idx_user_storage_quotas_user_id ON public.user_storage_quotas(user_id);

-- Create function to atomically check and reserve storage space
CREATE OR REPLACE FUNCTION public.reserve_storage_space(
  p_user_id UUID,
  p_file_size BIGINT,
  p_file_name TEXT
)
RETURNS TABLE(
  allowed BOOLEAN,
  bytes_used BIGINT,
  bytes_limit BIGINT,
  bytes_remaining BIGINT,
  file_count INTEGER,
  file_count_limit INTEGER,
  error_message TEXT
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_quota RECORD;
  v_new_bytes_used BIGINT;
  v_new_file_count INTEGER;
BEGIN
  -- Lock the quota row
  SELECT * INTO v_quota
  FROM user_storage_quotas
  WHERE user_id = p_user_id
  FOR UPDATE;
  
  -- Create quota if doesn't exist
  IF NOT FOUND THEN
    INSERT INTO user_storage_quotas (user_id, bytes_used, bytes_limit, file_count, file_count_limit)
    VALUES (p_user_id, 0, 52428800, 0, 100)
    RETURNING * INTO v_quota;
  END IF;
  
  -- Validate file size is reasonable (max 5MB per file)
  IF p_file_size > 5242880 THEN
    RETURN QUERY SELECT 
      false,
      v_quota.bytes_used,
      v_quota.bytes_limit,
      (v_quota.bytes_limit - v_quota.bytes_used)::BIGINT,
      v_quota.file_count,
      v_quota.file_count_limit,
      'File size exceeds maximum allowed (5MB)'::TEXT;
    RETURN;
  END IF;
  
  -- Check if user has reached file count limit
  IF v_quota.file_count >= v_quota.file_count_limit THEN
    RETURN QUERY SELECT 
      false,
      v_quota.bytes_used,
      v_quota.bytes_limit,
      (v_quota.bytes_limit - v_quota.bytes_used)::BIGINT,
      v_quota.file_count,
      v_quota.file_count_limit,
      'Maximum file count limit reached'::TEXT;
    RETURN;
  END IF;
  
  -- Calculate new usage
  v_new_bytes_used := v_quota.bytes_used + p_file_size;
  v_new_file_count := v_quota.file_count + 1;
  
  -- Check if would exceed quota
  IF v_new_bytes_used > v_quota.bytes_limit THEN
    RETURN QUERY SELECT 
      false,
      v_quota.bytes_used,
      v_quota.bytes_limit,
      (v_quota.bytes_limit - v_quota.bytes_used)::BIGINT,
      v_quota.file_count,
      v_quota.file_count_limit,
      'Storage quota exceeded'::TEXT;
    RETURN;
  END IF;
  
  -- Reserve the space (atomically increment)
  UPDATE user_storage_quotas
  SET 
    bytes_used = v_new_bytes_used,
    file_count = v_new_file_count,
    updated_at = NOW()
  WHERE user_id = p_user_id;
  
  -- Return success
  RETURN QUERY SELECT 
    true,
    v_new_bytes_used,
    v_quota.bytes_limit,
    (v_quota.bytes_limit - v_new_bytes_used)::BIGINT,
    v_new_file_count,
    v_quota.file_count_limit,
    NULL::TEXT;
  
END;
$$;

-- Create function to release storage space (when upload fails or file is deleted)
CREATE OR REPLACE FUNCTION public.release_storage_space(
  p_user_id UUID,
  p_file_size BIGINT
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE user_storage_quotas
  SET 
    bytes_used = GREATEST(0, bytes_used - p_file_size),
    file_count = GREATEST(0, file_count - 1),
    updated_at = NOW()
  WHERE user_id = p_user_id;
  
  RETURN FOUND;
END;
$$;

-- Add trigger to update updated_at timestamp
CREATE TRIGGER update_user_storage_quotas_updated_at
BEFORE UPDATE ON public.user_storage_quotas
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at();

-- Update storage bucket configuration to enforce size limits
-- Note: Supabase storage policies don't directly support size checks,
-- so we enforce via edge function + these policies

-- Update question-images bucket policies to include size validation reference
CREATE POLICY "Images must be validated before upload"
ON storage.objects
FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'question-images' 
  AND (storage.foldername(name))[1] = auth.uid()::text
  AND LENGTH(name) < 255
);
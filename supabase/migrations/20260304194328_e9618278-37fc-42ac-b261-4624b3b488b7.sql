
-- API Keys table for institute-level authentication
CREATE TABLE public.api_keys (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  institute_id UUID NOT NULL REFERENCES public.institutes(id) ON DELETE CASCADE,
  key_hash TEXT NOT NULL,
  key_prefix TEXT NOT NULL,
  name TEXT NOT NULL DEFAULT 'Default API Key',
  permissions JSONB NOT NULL DEFAULT '{"drishti_scan": true, "drishti_history": true, "drishti_result": true, "learning_dna": true}'::jsonb,
  rate_limit_per_minute INTEGER NOT NULL DEFAULT 60,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  expires_at TIMESTAMPTZ,
  last_used_at TIMESTAMPTZ
);

-- API Usage Logs for billing and rate limiting
CREATE TABLE public.api_usage_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  api_key_id UUID NOT NULL REFERENCES public.api_keys(id) ON DELETE CASCADE,
  endpoint TEXT NOT NULL,
  student_external_id TEXT,
  request_timestamp TIMESTAMPTZ NOT NULL DEFAULT now(),
  response_status INTEGER NOT NULL,
  latency_ms INTEGER,
  tokens_used INTEGER DEFAULT 0
);

-- Student mappings between institute external IDs and internal UUIDs
CREATE TABLE public.api_student_mappings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  institute_id UUID NOT NULL REFERENCES public.institutes(id) ON DELETE CASCADE,
  external_student_id TEXT NOT NULL,
  internal_student_id UUID NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (institute_id, external_student_id)
);

-- Indexes for performance
CREATE INDEX idx_api_keys_institute ON public.api_keys(institute_id);
CREATE INDEX idx_api_keys_key_hash ON public.api_keys(key_hash);
CREATE INDEX idx_api_usage_logs_key_timestamp ON public.api_usage_logs(api_key_id, request_timestamp);
CREATE INDEX idx_api_usage_logs_endpoint ON public.api_usage_logs(endpoint);
CREATE INDEX idx_api_student_mappings_institute ON public.api_student_mappings(institute_id);
CREATE INDEX idx_api_student_mappings_internal ON public.api_student_mappings(internal_student_id);

-- RLS
ALTER TABLE public.api_keys ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.api_usage_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.api_student_mappings ENABLE ROW LEVEL SECURITY;

-- api_keys: institute owners can read their own keys
CREATE POLICY "Institute owners can read own api_keys"
  ON public.api_keys FOR SELECT TO authenticated
  USING (public.is_institute_owner(auth.uid(), institute_id));

CREATE POLICY "Institute owners can insert api_keys"
  ON public.api_keys FOR INSERT TO authenticated
  WITH CHECK (public.is_institute_owner(auth.uid(), institute_id));

CREATE POLICY "Institute owners can update own api_keys"
  ON public.api_keys FOR UPDATE TO authenticated
  USING (public.is_institute_owner(auth.uid(), institute_id));

CREATE POLICY "Institute owners can delete own api_keys"
  ON public.api_keys FOR DELETE TO authenticated
  USING (public.is_institute_owner(auth.uid(), institute_id));

-- Service role full access for validation
CREATE POLICY "Service role full access api_keys"
  ON public.api_keys FOR ALL
  USING ((auth.jwt() ->> 'role') = 'service_role');

-- api_usage_logs: institute owners can read logs for their keys
CREATE POLICY "Institute owners can read own usage logs"
  ON public.api_usage_logs FOR SELECT TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public.api_keys ak
    WHERE ak.id = api_key_id AND public.is_institute_owner(auth.uid(), ak.institute_id)
  ));

CREATE POLICY "Service role full access api_usage_logs"
  ON public.api_usage_logs FOR ALL
  USING ((auth.jwt() ->> 'role') = 'service_role');

-- api_student_mappings: institute owners can manage mappings
CREATE POLICY "Institute owners can read own student mappings"
  ON public.api_student_mappings FOR SELECT TO authenticated
  USING (public.is_institute_owner(auth.uid(), institute_id));

CREATE POLICY "Institute owners can insert student mappings"
  ON public.api_student_mappings FOR INSERT TO authenticated
  WITH CHECK (public.is_institute_owner(auth.uid(), institute_id));

CREATE POLICY "Service role full access api_student_mappings"
  ON public.api_student_mappings FOR ALL
  USING ((auth.jwt() ->> 'role') = 'service_role');

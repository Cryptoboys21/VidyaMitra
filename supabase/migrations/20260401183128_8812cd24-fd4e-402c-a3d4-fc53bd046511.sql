
-- drishti_scan_events
DROP POLICY IF EXISTS "Service role full access scans" ON public.drishti_scan_events;
CREATE POLICY "Service role full access scans" ON public.drishti_scan_events FOR ALL TO service_role USING (true) WITH CHECK (true);

-- api_keys
DROP POLICY IF EXISTS "Service role full access api_keys" ON public.api_keys;
CREATE POLICY "Service role full access api_keys" ON public.api_keys FOR ALL TO service_role USING (true) WITH CHECK (true);

-- api_usage_logs
DROP POLICY IF EXISTS "Service role full access api_usage_logs" ON public.api_usage_logs;
CREATE POLICY "Service role full access api_usage_logs" ON public.api_usage_logs FOR ALL TO service_role USING (true) WITH CHECK (true);

-- api_student_mappings
DROP POLICY IF EXISTS "Service role full access api_student_mappings" ON public.api_student_mappings;
CREATE POLICY "Service role full access api_student_mappings" ON public.api_student_mappings FOR ALL TO service_role USING (true) WITH CHECK (true);

-- drishti_dna_logs
DROP POLICY IF EXISTS "Service role full access dna logs" ON public.drishti_dna_logs;
CREATE POLICY "Service role full access dna logs" ON public.drishti_dna_logs FOR ALL TO service_role USING (true) WITH CHECK (true);


-- Add INSERT policy on ai_confidence_calibration for service_role
-- service_role bypasses RLS by default, but we also need policies for authenticated admins
CREATE POLICY "Service role can insert calibration data"
ON public.ai_confidence_calibration
FOR INSERT
TO authenticated
WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- Add UPDATE policy on ai_confidence_calibration for admins
CREATE POLICY "Service role can update calibration data"
ON public.ai_confidence_calibration
FOR UPDATE
TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

-- Add INSERT policy on algorithm_metrics for authenticated admins
CREATE POLICY "Service role can insert algorithm metrics"
ON public.algorithm_metrics
FOR INSERT
TO authenticated
WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- Add INSERT policy on calibration_windows for authenticated admins
CREATE POLICY "Service role can insert calibration windows"
ON public.calibration_windows
FOR INSERT
TO authenticated
WITH CHECK (public.has_role(auth.uid(), 'admin'));

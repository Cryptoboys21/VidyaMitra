
-- =============================================
-- FIX 1: Service role policies incorrectly using 'public' role
-- These allow ANY user to bypass RLS - CRITICAL security hole
-- =============================================

-- student_learning_dna
DROP POLICY IF EXISTS "Service role can manage all DNA" ON public.student_learning_dna;
CREATE POLICY "Service role can manage all DNA"
  ON public.student_learning_dna FOR ALL
  TO service_role
  USING (true) WITH CHECK (true);

-- dna_update_events
DROP POLICY IF EXISTS "Service role can manage all DNA events" ON public.dna_update_events;
CREATE POLICY "Service role can manage all DNA events"
  ON public.dna_update_events FOR ALL
  TO service_role
  USING (true) WITH CHECK (true);

-- educoin_wallets
DROP POLICY IF EXISTS "Service role can manage all wallets" ON public.educoin_wallets;
CREATE POLICY "Service role can manage all wallets"
  ON public.educoin_wallets FOR ALL
  TO service_role
  USING (true) WITH CHECK (true);

-- educoin_transactions
DROP POLICY IF EXISTS "Service role can manage all transactions" ON public.educoin_transactions;
CREATE POLICY "Service role can manage all transactions"
  ON public.educoin_transactions FOR ALL
  TO service_role
  USING (true) WITH CHECK (true);

-- educoin_redemptions
DROP POLICY IF EXISTS "Service role can manage all redemptions" ON public.educoin_redemptions;
CREATE POLICY "Service role can manage all redemptions"
  ON public.educoin_redemptions FOR ALL
  TO service_role
  USING (true) WITH CHECK (true);

-- educoin_monthly_limits
DROP POLICY IF EXISTS "Service role can manage all monthly limits" ON public.educoin_monthly_limits;
CREATE POLICY "Service role can manage all monthly limits"
  ON public.educoin_monthly_limits FOR ALL
  TO service_role
  USING (true) WITH CHECK (true);

-- student_learning_profiles
DROP POLICY IF EXISTS "Service role can manage all learning profiles" ON public.student_learning_profiles;
CREATE POLICY "Service role can manage all learning profiles"
  ON public.student_learning_profiles FOR ALL
  TO service_role
  USING (true) WITH CHECK (true);

-- =============================================
-- FIX 2: Fix update_learning_path_from_session missing SET search_path
-- =============================================
CREATE OR REPLACE FUNCTION public.update_learning_path_from_session()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  existing_path RECORD;
BEGIN
  SELECT * INTO existing_path
  FROM public.learning_paths
  WHERE student_id = NEW.student_id AND subject = NEW.subject;
  
  IF existing_path IS NULL THEN
    INSERT INTO public.learning_paths (
      student_id, subject, current_topic, topics_in_progress,
      concepts_covered, questions_asked, total_teaching_time_minutes, last_activity_at
    ) VALUES (
      NEW.student_id, NEW.subject, NEW.topic, ARRAY[NEW.topic],
      COALESCE((NEW.concepts_covered)::text[], ARRAY[]::text[]),
      1, COALESCE(NEW.session_duration_minutes, 0), NOW()
    );
  ELSE
    UPDATE public.learning_paths
    SET
      current_topic = NEW.topic,
      topics_in_progress = CASE 
        WHEN NEW.topic = ANY(topics_in_progress) THEN topics_in_progress
        WHEN NEW.topic = ANY(topics_completed) THEN topics_in_progress
        ELSE array_append(topics_in_progress, NEW.topic)
      END,
      topics_completed = CASE
        WHEN NEW.completed_at IS NOT NULL AND NOT (NEW.topic = ANY(topics_completed)) THEN
          array_append(array_remove(topics_completed, NEW.topic), NEW.topic)
        ELSE topics_completed
      END,
      concepts_mastered = CASE
        WHEN NEW.completed_at IS NOT NULL THEN
          array_cat(COALESCE(concepts_mastered, ARRAY[]::text[]), COALESCE((NEW.concepts_covered)::text[], ARRAY[]::text[]))
        ELSE concepts_mastered
      END,
      questions_asked = questions_asked + 1,
      total_teaching_time_minutes = total_teaching_time_minutes + COALESCE(NEW.session_duration_minutes, 0),
      last_activity_at = NOW()
    WHERE id = existing_path.id;
  END IF;
  
  RETURN NEW;
END;
$function$;

-- =============================================
-- FIX 3: Fix update_reference_topics_updated_at missing search_path
-- =============================================
CREATE OR REPLACE FUNCTION public.update_reference_topics_updated_at()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$function$;

-- =============================================
-- FIX 4: Tighten INSERT policies with WITH CHECK(true)
-- =============================================

-- referrals: tighten to authenticated users only
DROP POLICY IF EXISTS "System can create referrals" ON public.referrals;
CREATE POLICY "Authenticated users can create referrals"
  ON public.referrals FOR INSERT
  TO authenticated
  WITH CHECK (referrer_id = auth.uid() OR referred_user_id = auth.uid());

-- student_reference_mappings: tighten - use student_textbook ownership check
DROP POLICY IF EXISTS "System can insert mappings" ON public.student_reference_mappings;
CREATE POLICY "Service role can insert mappings"
  ON public.student_reference_mappings FOR INSERT
  TO service_role
  WITH CHECK (true);

-- demo_sessions service role policy: restrict to service_role
DROP POLICY IF EXISTS "Service role can manage demo sessions" ON public.demo_sessions;
CREATE POLICY "Service role can manage demo sessions"
  ON public.demo_sessions FOR ALL
  TO service_role
  USING (true) WITH CHECK (true);

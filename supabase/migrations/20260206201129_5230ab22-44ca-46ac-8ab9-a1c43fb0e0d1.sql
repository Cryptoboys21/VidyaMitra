
-- Step 1: Add Admin SELECT Policies to all core tables (11 tables)
-- Using has_role() security definer function to avoid RLS recursion

-- 1. profiles
CREATE POLICY "Admins can view all profiles"
  ON public.profiles
  FOR SELECT
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

-- 2. teaching_sessions
CREATE POLICY "Admins can view all teaching_sessions"
  ON public.teaching_sessions
  FOR SELECT
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

-- 3. questions
CREATE POLICY "Admins can view all questions"
  ON public.questions
  FOR SELECT
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

-- 4. mastery_test_sessions
CREATE POLICY "Admins can view all mastery_test_sessions"
  ON public.mastery_test_sessions
  FOR SELECT
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

-- 5. subscriptions
CREATE POLICY "Admins can view all subscriptions"
  ON public.subscriptions
  FOR SELECT
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

-- 6. student_learning_dna
CREATE POLICY "Admins can view all student_learning_dna"
  ON public.student_learning_dna
  FOR SELECT
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

-- 7. dna_update_events
CREATE POLICY "Admins can view all dna_update_events"
  ON public.dna_update_events
  FOR SELECT
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

-- 8. educoin_transactions
CREATE POLICY "Admins can view all educoin_transactions"
  ON public.educoin_transactions
  FOR SELECT
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

-- 9. expert_profiles
CREATE POLICY "Admins can view all expert_profiles"
  ON public.expert_profiles
  FOR SELECT
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

-- 10. ai_evaluation_review_queue
CREATE POLICY "Admins can view all ai_evaluation_review_queue"
  ON public.ai_evaluation_review_queue
  FOR SELECT
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

-- 11. payments
CREATE POLICY "Admins can view all payments"
  ON public.payments
  FOR SELECT
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

-- Step 5: Additional tables queried by admin tabs
-- 12. answer_validation_metrics (Metrics tab)
CREATE POLICY "Admins can view all answer_validation_metrics"
  ON public.answer_validation_metrics
  FOR SELECT
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

-- 13. educoin_wallets (Revenue tab)
CREATE POLICY "Admins can view all educoin_wallets"
  ON public.educoin_wallets
  FOR SELECT
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

-- 14. learning_paths (if queried)
CREATE POLICY "Admins can view all learning_paths"
  ON public.learning_paths
  FOR SELECT
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

-- 15. student_progress (if queried)
CREATE POLICY "Admins can view all student_progress"
  ON public.student_progress
  FOR SELECT
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

-- Step 2: Enable Realtime for Live Activity Feed tables
ALTER PUBLICATION supabase_realtime ADD TABLE public.profiles;
ALTER PUBLICATION supabase_realtime ADD TABLE public.teaching_sessions;

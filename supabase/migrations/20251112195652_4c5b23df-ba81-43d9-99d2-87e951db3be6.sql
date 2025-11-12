-- ============================================
-- PHASE 1: SECURITY FIXES
-- ============================================

-- Fix 1: Demo Sessions Privacy Leak (CRITICAL)
-- Drop existing insecure policies that allow cross-session access
DROP POLICY IF EXISTS "Users can view their own demo sessions" ON demo_sessions;
DROP POLICY IF EXISTS "Users can update their own demo sessions" ON demo_sessions;
DROP POLICY IF EXISTS "Anyone can create demo sessions" ON demo_sessions;

-- Create secure session-based policies
-- Authenticated users: Only access their own sessions (matched by user_id)
CREATE POLICY "Authenticated users can view their demo sessions"
ON demo_sessions FOR SELECT
TO authenticated
USING (user_id = auth.uid());

CREATE POLICY "Authenticated users can update their demo sessions"
ON demo_sessions FOR UPDATE
TO authenticated
USING (user_id = auth.uid())
WITH CHECK (user_id = auth.uid());

-- Anyone can create demo sessions (user_id will be set for authenticated users)
CREATE POLICY "Anyone can create demo sessions"
ON demo_sessions FOR INSERT
TO public
WITH CHECK (true);

-- Service role can manage all demo sessions (for backend operations)
CREATE POLICY "Service role can manage demo sessions"
ON demo_sessions FOR ALL
TO service_role
USING (true)
WITH CHECK (true);

-- Fix 2: Payments UPDATE Policy (MEDIUM)
-- Allow backend functions to update payment status
CREATE POLICY "Backend can update payment status"
ON payments FOR UPDATE
TO service_role
USING (true)
WITH CHECK (
  status IN ('completed', 'failed', 'cancelled', 'pending')
  AND user_id IS NOT NULL
);
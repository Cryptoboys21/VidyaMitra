-- Phase 2: Fix RLS Policies for Data Isolation

-- ============================================
-- 1. PROFILES TABLE: Allow students to view linked parents
-- ============================================

CREATE POLICY "Students can view their linked parents profiles"
ON profiles FOR SELECT
USING (
  id = auth.uid() OR
  EXISTS (
    SELECT 1 FROM parent_students 
    WHERE parent_students.student_id = auth.uid() 
    AND parent_students.parent_id = profiles.id
  ) OR
  EXISTS (
    SELECT 1 FROM parent_students
    WHERE parent_students.parent_id = auth.uid()
    AND parent_students.student_id = profiles.id
  )
);

-- Drop the old separate policies and consolidate into one
DROP POLICY IF EXISTS "Users can view their own profile" ON profiles;
DROP POLICY IF EXISTS "Parents can view their students' profiles" ON profiles;

-- ============================================
-- 2. PAYMENTS TABLE: Fix insert and parent visibility
-- ============================================

-- Allow service role to insert payments (for edge functions)
CREATE POLICY "Service role can insert payments"
ON payments FOR INSERT
TO service_role
WITH CHECK (true);

-- Allow parents to view their students' payments
DROP POLICY IF EXISTS "Users can view their own payments" ON payments;

CREATE POLICY "Users and parents can view payments"
ON payments FOR SELECT
USING (
  user_id = auth.uid() OR
  EXISTS (
    SELECT 1 FROM parent_students
    WHERE parent_students.parent_id = auth.uid()
    AND parent_students.student_id = payments.user_id
  )
);

-- ============================================
-- 3. DEMO_SESSIONS TABLE: Proper isolation
-- ============================================

-- Demo sessions should be isolated by user_id AND accessible by unauthenticated users
-- Drop existing policies
DROP POLICY IF EXISTS "Authenticated users can create demo sessions" ON demo_sessions;
DROP POLICY IF EXISTS "Users can view their own demo sessions" ON demo_sessions;
DROP POLICY IF EXISTS "Users can update their own demo sessions" ON demo_sessions;

-- Allow anyone to create demo sessions (for unauthenticated demo users)
CREATE POLICY "Anyone can create demo sessions"
ON demo_sessions FOR INSERT
WITH CHECK (true);

-- Allow users to view only their own demo sessions
CREATE POLICY "Users can view their own demo sessions"
ON demo_sessions FOR SELECT
USING (
  user_id = auth.uid() OR
  (user_id IS NULL AND auth.uid() IS NULL)
);

-- Allow users to update only their own demo sessions
CREATE POLICY "Users can update their own demo sessions"
ON demo_sessions FOR UPDATE
USING (
  user_id = auth.uid() OR
  (user_id IS NULL AND auth.uid() IS NULL)
);
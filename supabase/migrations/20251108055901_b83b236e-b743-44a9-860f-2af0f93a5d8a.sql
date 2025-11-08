-- Phase 1: Role Migration Security Fix
-- Migrate existing roles from profiles to user_roles table

-- Step 1: Migrate all existing profile roles to user_roles
INSERT INTO user_roles (user_id, role)
SELECT id, role FROM profiles
WHERE role IS NOT NULL
ON CONFLICT (user_id, role) DO NOTHING;

-- Step 2: Add RLS policies to user_roles to prevent manipulation
-- Drop existing policies if any
DROP POLICY IF EXISTS "Users can view their own roles" ON user_roles;
DROP POLICY IF EXISTS "Prevent role manipulation" ON user_roles;

-- Users can only view their own roles
CREATE POLICY "Users can view their own roles"
ON user_roles FOR SELECT
USING (user_id = auth.uid());

-- Prevent any direct INSERT/UPDATE/DELETE by users
-- Only triggers and service role can modify roles
CREATE POLICY "Prevent role manipulation"
ON user_roles FOR ALL
USING (false)
WITH CHECK (false);

-- Step 3: Ensure the has_role function is properly set up (already exists)
-- This function is already created and uses SECURITY DEFINER to bypass RLS
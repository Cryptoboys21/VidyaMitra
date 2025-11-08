-- Phase 4: Secure Admin & Reviewer Systems

-- ============================================
-- 1. Add admin and reviewer roles to enum (in separate transaction)
-- ============================================

-- Add admin role if it doesn't exist
DO $$ 
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type t JOIN pg_enum e ON t.oid = e.enumtypid WHERE t.typname = 'app_role' AND e.enumlabel = 'admin') THEN
    ALTER TYPE app_role ADD VALUE 'admin';
  END IF;
END $$;

-- Add reviewer role if it doesn't exist (must be in separate statement)
DO $$ 
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type t JOIN pg_enum e ON t.oid = e.enumtypid WHERE t.typname = 'app_role' AND e.enumlabel = 'reviewer') THEN
    ALTER TYPE app_role ADD VALUE 'reviewer';
  END IF;
END $$;
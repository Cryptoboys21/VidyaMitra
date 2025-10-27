-- Sprint 1: Database Foundation for Global Expansion

-- 1. Add new columns to profiles table for global education support
ALTER TABLE public.profiles
ADD COLUMN IF NOT EXISTS country text DEFAULT 'India',
ADD COLUMN IF NOT EXISTS education_level text DEFAULT 'school',
ADD COLUMN IF NOT EXISTS education_system text,
ADD COLUMN IF NOT EXISTS degree_program text,
ADD COLUMN IF NOT EXISTS specialization text,
ADD COLUMN IF NOT EXISTS year_of_study integer,
ADD COLUMN IF NOT EXISTS university text;

-- Add check constraints for valid values
ALTER TABLE public.profiles
DROP CONSTRAINT IF EXISTS profiles_country_check,
ADD CONSTRAINT profiles_country_check CHECK (country IN ('India', 'USA', 'UK', 'Australia'));

ALTER TABLE public.profiles
DROP CONSTRAINT IF EXISTS profiles_education_level_check,
ADD CONSTRAINT profiles_education_level_check CHECK (education_level IN ('school', 'undergraduate', 'postgraduate', 'professional'));

-- Update curriculum_syllabus table to support global curricula
ALTER TABLE public.curriculum_syllabus
ADD COLUMN IF NOT EXISTS country text DEFAULT 'India',
ADD COLUMN IF NOT EXISTS education_level text DEFAULT 'school',
ADD COLUMN IF NOT EXISTS education_system text,
ADD COLUMN IF NOT EXISTS degree_program text,
ADD COLUMN IF NOT EXISTS year integer;

-- 2. Create degree_programs table
CREATE TABLE IF NOT EXISTS public.degree_programs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  country text NOT NULL,
  degree_type text NOT NULL,
  program_name text NOT NULL,
  program_code text NOT NULL,
  duration_years integer NOT NULL,
  specializations jsonb DEFAULT '[]'::jsonb,
  typical_subjects jsonb DEFAULT '[]'::jsonb,
  description text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT degree_programs_country_check CHECK (country IN ('India', 'USA', 'UK', 'Australia')),
  CONSTRAINT degree_programs_degree_type_check CHECK (degree_type IN ('undergraduate', 'postgraduate', 'professional')),
  UNIQUE(country, program_code)
);

-- Enable RLS on degree_programs
ALTER TABLE public.degree_programs ENABLE ROW LEVEL SECURITY;

-- Policy: All authenticated users can view degree programs
CREATE POLICY "All authenticated users can view degree programs"
ON public.degree_programs
FOR SELECT
TO authenticated
USING (true);

-- 3. Create international_curricula table
CREATE TABLE IF NOT EXISTS public.international_curricula (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  country text NOT NULL,
  system_name text NOT NULL,
  education_level text NOT NULL DEFAULT 'school',
  grade_range text,
  grade_equivalent jsonb,
  subjects jsonb DEFAULT '[]'::jsonb,
  description text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT international_curricula_country_check CHECK (country IN ('India', 'USA', 'UK', 'Australia')),
  UNIQUE(country, system_name, education_level)
);

-- Enable RLS on international_curricula
ALTER TABLE public.international_curricula ENABLE ROW LEVEL SECURITY;

-- Policy: All authenticated users can view international curricula
CREATE POLICY "All authenticated users can view international curricula"
ON public.international_curricula
FOR SELECT
TO authenticated
USING (true);

-- 4. Add trigger for degree_programs updated_at
CREATE TRIGGER update_degree_programs_updated_at
BEFORE UPDATE ON public.degree_programs
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at();

-- 5. Add trigger for international_curricula updated_at
CREATE TRIGGER update_international_curricula_updated_at
BEFORE UPDATE ON public.international_curricula
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at();

-- 6. Update handle_new_user function to support new fields
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
BEGIN
  INSERT INTO public.profiles (
    id, 
    email, 
    full_name, 
    role, 
    grade,
    country,
    education_level,
    curriculum_type,
    state,
    medium,
    degree_program,
    specialization,
    year_of_study,
    university
  )
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', 'User'),
    COALESCE((NEW.raw_user_meta_data->>'role')::app_role, 'student'),
    COALESCE((NEW.raw_user_meta_data->>'grade')::INTEGER, NULL),
    COALESCE(NEW.raw_user_meta_data->>'country', 'India'),
    COALESCE(NEW.raw_user_meta_data->>'education_level', 'school'),
    COALESCE(NEW.raw_user_meta_data->>'curriculum_type', 'CBSE'),
    NEW.raw_user_meta_data->>'state',
    COALESCE(NEW.raw_user_meta_data->>'medium', 'English'),
    NEW.raw_user_meta_data->>'degree_program',
    NEW.raw_user_meta_data->>'specialization',
    COALESCE((NEW.raw_user_meta_data->>'year_of_study')::INTEGER, NULL),
    NEW.raw_user_meta_data->>'university'
  );
  RETURN NEW;
END;
$function$;
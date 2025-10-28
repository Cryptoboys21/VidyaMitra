-- Add new columns to demo_sessions for enhanced demo mode
ALTER TABLE public.demo_sessions
  ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  ADD COLUMN IF NOT EXISTS subject TEXT,
  ADD COLUMN IF NOT EXISTS academic_level TEXT,
  ADD COLUMN IF NOT EXISTS conversation_history JSONB DEFAULT '[]'::jsonb;

-- Drop old policies
DROP POLICY IF EXISTS "Anyone can create demo sessions" ON public.demo_sessions;
DROP POLICY IF EXISTS "Anyone can view their demo session" ON public.demo_sessions;
DROP POLICY IF EXISTS "Anyone can update their demo session" ON public.demo_sessions;

-- Create new authentication-required policies
CREATE POLICY "Authenticated users can create demo sessions"
  ON public.demo_sessions FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can view their own demo sessions"
  ON public.demo_sessions FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can update their own demo sessions"
  ON public.demo_sessions FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id);
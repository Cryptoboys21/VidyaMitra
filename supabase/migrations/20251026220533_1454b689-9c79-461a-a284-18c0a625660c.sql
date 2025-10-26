-- PHASE 1-3: Complete MVP Backend Infrastructure

-- ============================================================================
-- SECURITY FIX: Move roles to separate table (CRITICAL)
-- ============================================================================

-- Create user_roles table with proper security
CREATE TABLE IF NOT EXISTS public.user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role app_role NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  UNIQUE(user_id, role)
);

-- Enable RLS on user_roles
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

-- Security definer function to check roles (prevents RLS recursion)
CREATE OR REPLACE FUNCTION public.has_role(_user_id UUID, _role app_role)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = _user_id AND role = _role
  )
$$;

-- Migrate existing roles from profiles to user_roles
INSERT INTO public.user_roles (user_id, role)
SELECT id, role FROM public.profiles
ON CONFLICT (user_id, role) DO NOTHING;

-- RLS policies for user_roles
CREATE POLICY "Users can view their own roles"
  ON public.user_roles FOR SELECT
  USING (auth.uid() = user_id);

-- ============================================================================
-- PHASE 2: SUBSCRIPTION & PAYMENT MANAGEMENT
-- ============================================================================

-- Subscriptions table
CREATE TABLE IF NOT EXISTS public.subscriptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  plan_type TEXT NOT NULL CHECK (plan_type IN ('free', 'starter', 'standard', 'premium')),
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'cancelled', 'expired', 'trial')),
  questions_limit INTEGER NOT NULL DEFAULT 10,
  questions_used INTEGER NOT NULL DEFAULT 0,
  reset_date DATE NOT NULL DEFAULT CURRENT_DATE + INTERVAL '1 day',
  trial_ends_at TIMESTAMP WITH TIME ZONE,
  current_period_start TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  current_period_end TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now() + INTERVAL '30 days',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  UNIQUE(user_id)
);

ALTER TABLE public.subscriptions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own subscription"
  ON public.subscriptions FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can update their own subscription"
  ON public.subscriptions FOR UPDATE
  USING (auth.uid() = user_id);

-- Payments table
CREATE TABLE IF NOT EXISTS public.payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  subscription_id UUID REFERENCES public.subscriptions(id) ON DELETE SET NULL,
  amount DECIMAL(10, 2) NOT NULL,
  currency TEXT NOT NULL DEFAULT 'INR',
  status TEXT NOT NULL CHECK (status IN ('pending', 'completed', 'failed', 'refunded')),
  payment_gateway TEXT NOT NULL CHECK (payment_gateway IN ('razorpay', 'stripe')),
  gateway_payment_id TEXT,
  gateway_order_id TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own payments"
  ON public.payments FOR SELECT
  USING (auth.uid() = user_id);

-- ============================================================================
-- PHASE 3: CURRICULUM & TOPIC MANAGEMENT
-- ============================================================================

-- Curriculum table for grade-specific subjects and topics
CREATE TABLE IF NOT EXISTS public.curriculum (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  grade INTEGER NOT NULL,
  subject TEXT NOT NULL,
  topic TEXT NOT NULL,
  difficulty TEXT NOT NULL CHECK (difficulty IN ('easy', 'medium', 'hard')),
  prerequisites TEXT[] DEFAULT '{}',
  order_index INTEGER NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  UNIQUE(grade, subject, topic)
);

ALTER TABLE public.curriculum ENABLE ROW LEVEL SECURITY;

CREATE POLICY "All authenticated users can view curriculum"
  ON public.curriculum FOR SELECT
  TO authenticated
  USING (true);

-- Unlocked topics for progressive learning
CREATE TABLE IF NOT EXISTS public.unlocked_topics (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  curriculum_id UUID NOT NULL REFERENCES public.curriculum(id) ON DELETE CASCADE,
  unlocked_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  mastery_level INTEGER DEFAULT 0 CHECK (mastery_level BETWEEN 0 AND 100),
  questions_attempted INTEGER DEFAULT 0,
  questions_correct INTEGER DEFAULT 0,
  UNIQUE(student_id, curriculum_id)
);

ALTER TABLE public.unlocked_topics ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Students can view their unlocked topics"
  ON public.unlocked_topics FOR SELECT
  USING (auth.uid() = student_id);

CREATE POLICY "Students can insert their unlocked topics"
  ON public.unlocked_topics FOR INSERT
  WITH CHECK (auth.uid() = student_id);

CREATE POLICY "Students can update their unlocked topics"
  ON public.unlocked_topics FOR UPDATE
  USING (auth.uid() = student_id);

-- Parents can view their students' unlocked topics
CREATE POLICY "Parents can view their students' unlocked topics"
  ON public.unlocked_topics FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.parent_students
      WHERE parent_id = auth.uid() AND student_id = unlocked_topics.student_id
    )
  );

-- ============================================================================
-- PHASE 1: STORAGE BUCKET FOR QUESTION IMAGES
-- ============================================================================

-- Create storage bucket for question images
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'question-images',
  'question-images',
  false,
  5242880, -- 5MB limit
  ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/heic']
)
ON CONFLICT (id) DO NOTHING;

-- Storage policies for question images
CREATE POLICY "Students can upload their own question images"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id = 'question-images' AND
    auth.uid()::text = (storage.foldername(name))[1]
  );

CREATE POLICY "Students can view their own question images"
  ON storage.objects FOR SELECT
  USING (
    bucket_id = 'question-images' AND
    auth.uid()::text = (storage.foldername(name))[1]
  );

CREATE POLICY "Parents can view their students' question images"
  ON storage.objects FOR SELECT
  USING (
    bucket_id = 'question-images' AND
    EXISTS (
      SELECT 1 FROM public.parent_students
      WHERE parent_id = auth.uid() AND student_id::text = (storage.foldername(name))[1]
    )
  );

-- ============================================================================
-- PHASE 3: ENABLE REALTIME FOR PARENT NOTIFICATIONS
-- ============================================================================

-- Enable realtime on questions table
ALTER PUBLICATION supabase_realtime ADD TABLE public.questions;

-- Enable realtime on hints table
ALTER PUBLICATION supabase_realtime ADD TABLE public.hints;

-- Enable realtime on student_progress table
ALTER PUBLICATION supabase_realtime ADD TABLE public.student_progress;

-- ============================================================================
-- UPDATE TRIGGER FOR SUBSCRIPTIONS
-- ============================================================================

CREATE TRIGGER update_subscriptions_updated_at
  BEFORE UPDATE ON public.subscriptions
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at();

CREATE TRIGGER update_payments_updated_at
  BEFORE UPDATE ON public.payments
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at();

-- ============================================================================
-- SEED INITIAL CURRICULUM DATA (Grade 10 subjects)
-- ============================================================================

INSERT INTO public.curriculum (grade, subject, topic, difficulty, order_index) VALUES
-- Math Grade 10
(10, 'Math', 'Real Numbers', 'easy', 1),
(10, 'Math', 'Polynomials', 'easy', 2),
(10, 'Math', 'Linear Equations', 'medium', 3),
(10, 'Math', 'Quadratic Equations', 'medium', 4),
(10, 'Math', 'Arithmetic Progressions', 'medium', 5),
(10, 'Math', 'Triangles', 'medium', 6),
(10, 'Math', 'Coordinate Geometry', 'hard', 7),
(10, 'Math', 'Trigonometry', 'hard', 8),

-- Physics Grade 10
(10, 'Physics', 'Light - Reflection and Refraction', 'easy', 1),
(10, 'Physics', 'Human Eye', 'easy', 2),
(10, 'Physics', 'Electricity', 'medium', 3),
(10, 'Physics', 'Magnetic Effects of Current', 'medium', 4),
(10, 'Physics', 'Sources of Energy', 'medium', 5),

-- Chemistry Grade 10
(10, 'Chemistry', 'Chemical Reactions', 'easy', 1),
(10, 'Chemistry', 'Acids, Bases and Salts', 'easy', 2),
(10, 'Chemistry', 'Metals and Non-metals', 'medium', 3),
(10, 'Chemistry', 'Carbon Compounds', 'medium', 4),
(10, 'Chemistry', 'Periodic Classification', 'hard', 5),

-- Biology Grade 10
(10, 'Biology', 'Life Processes', 'easy', 1),
(10, 'Biology', 'Control and Coordination', 'medium', 2),
(10, 'Biology', 'Reproduction', 'medium', 3),
(10, 'Biology', 'Heredity and Evolution', 'hard', 4),
(10, 'Biology', 'Our Environment', 'medium', 5)
ON CONFLICT (grade, subject, topic) DO NOTHING;
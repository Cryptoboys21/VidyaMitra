-- Create anomaly detection table for grade changes
CREATE TABLE IF NOT EXISTS public.grade_anomalies (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  student_id UUID NOT NULL,
  subject TEXT NOT NULL,
  grade_id UUID REFERENCES public.student_grades(id) ON DELETE CASCADE,
  previous_grade NUMERIC,
  new_grade NUMERIC,
  grade_change NUMERIC NOT NULL,
  z_score NUMERIC NOT NULL,
  anomaly_type TEXT NOT NULL, -- 'suspicious_increase', 'suspicious_decrease', 'outlier'
  severity TEXT NOT NULL, -- 'low', 'medium', 'high', 'critical'
  status TEXT DEFAULT 'pending', -- 'pending', 'confirmed', 'dismissed', 'investigating'
  requires_verification BOOLEAN DEFAULT true,
  verified_by UUID,
  verification_notes TEXT,
  flagged_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  resolved_at TIMESTAMP WITH TIME ZONE
);

-- Enable RLS
ALTER TABLE public.grade_anomalies ENABLE ROW LEVEL SECURITY;

-- Students can view their own anomalies
CREATE POLICY "Students can view their own anomalies"
ON public.grade_anomalies
FOR SELECT
USING (auth.uid() = student_id);

-- Parents can view their students' anomalies
CREATE POLICY "Parents can view students anomalies"
ON public.grade_anomalies
FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM public.parent_students
    WHERE parent_students.parent_id = auth.uid()
    AND parent_students.student_id = grade_anomalies.student_id
  )
);

-- Authenticated users can update anomalies (for verification)
CREATE POLICY "Authenticated users can update anomalies"
ON public.grade_anomalies
FOR UPDATE
USING (auth.uid() IS NOT NULL);

-- Create index
CREATE INDEX IF NOT EXISTS idx_grade_anomalies_student_subject 
ON public.grade_anomalies(student_id, subject, status);

CREATE INDEX IF NOT EXISTS idx_grade_anomalies_severity 
ON public.grade_anomalies(severity, status, flagged_at DESC);

-- Create learning velocity analytics table
CREATE TABLE IF NOT EXISTS public.learning_velocity (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  student_id UUID NOT NULL,
  subject TEXT NOT NULL,
  week_start_date DATE NOT NULL,
  topics_started INTEGER DEFAULT 0,
  topics_completed INTEGER DEFAULT 0,
  questions_attempted INTEGER DEFAULT 0,
  questions_correct INTEGER DEFAULT 0,
  time_spent_minutes INTEGER DEFAULT 0,
  mastery_tests_taken INTEGER DEFAULT 0,
  mastery_tests_passed INTEGER DEFAULT 0,
  avg_mastery_score NUMERIC,
  improvement_rate NUMERIC, -- % improvement per week
  consistency_score NUMERIC, -- 0-100 based on daily activity variance
  velocity_score NUMERIC, -- 0-100 overall learning speed
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(student_id, subject, week_start_date)
);

-- Enable RLS
ALTER TABLE public.learning_velocity ENABLE ROW LEVEL SECURITY;

-- Students can view their own velocity
CREATE POLICY "Students can view their own velocity"
ON public.learning_velocity
FOR SELECT
USING (auth.uid() = student_id);

-- Parents can view their students' velocity
CREATE POLICY "Parents can view students velocity"
ON public.learning_velocity
FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM public.parent_students
    WHERE parent_students.parent_id = auth.uid()
    AND parent_students.student_id = learning_velocity.student_id
  )
);

-- Create index
CREATE INDEX IF NOT EXISTS idx_learning_velocity_student_subject 
ON public.learning_velocity(student_id, subject, week_start_date DESC);

-- Create performance consistency tracking
CREATE TABLE IF NOT EXISTS public.performance_consistency (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  student_id UUID NOT NULL,
  subject TEXT NOT NULL,
  time_period TEXT NOT NULL, -- 'weekly', 'monthly'
  period_start DATE NOT NULL,
  period_end DATE NOT NULL,
  mean_score NUMERIC NOT NULL,
  standard_deviation NUMERIC NOT NULL,
  variance NUMERIC NOT NULL,
  consistency_rating TEXT, -- 'very_consistent', 'consistent', 'inconsistent', 'highly_variable'
  performance_trend TEXT, -- 'improving', 'stable', 'declining'
  scores_data JSONB NOT NULL, -- Array of scores for the period
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(student_id, subject, time_period, period_start)
);

-- Enable RLS
ALTER TABLE public.performance_consistency ENABLE ROW LEVEL SECURITY;

-- Students can view their own consistency
CREATE POLICY "Students can view their own consistency"
ON public.performance_consistency
FOR SELECT
USING (auth.uid() = student_id);

-- Parents can view their students' consistency
CREATE POLICY "Parents can view students consistency"
ON public.performance_consistency
FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM public.parent_students
    WHERE parent_students.parent_id = auth.uid()
    AND parent_students.student_id = performance_consistency.student_id
  )
);

-- Create index
CREATE INDEX IF NOT EXISTS idx_performance_consistency_student 
ON public.performance_consistency(student_id, subject, period_start DESC);
-- Create student_grades table for baseline and updated grades
CREATE TABLE IF NOT EXISTS public.student_grades (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  subject TEXT NOT NULL,
  grade_type TEXT NOT NULL CHECK (grade_type IN ('baseline', 'quarterly', 'midterm', 'final', 'annual')),
  marks_obtained NUMERIC NOT NULL,
  max_marks NUMERIC NOT NULL,
  percentage NUMERIC GENERATED ALWAYS AS (ROUND((marks_obtained / max_marks * 100)::numeric, 2)) STORED,
  exam_date DATE,
  upload_date TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  document_url TEXT,
  verified_status TEXT DEFAULT 'pending' CHECK (verified_status IN ('pending', 'verified', 'rejected')),
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create grade_predictions table for AI-based predictions
CREATE TABLE IF NOT EXISTS public.grade_predictions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  subject TEXT NOT NULL,
  predicted_grade NUMERIC NOT NULL,
  prediction_date TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  confidence_score NUMERIC CHECK (confidence_score >= 0 AND confidence_score <= 100),
  based_on_metrics JSONB DEFAULT '{}'::jsonb,
  baseline_grade NUMERIC,
  predicted_improvement NUMERIC,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create impact_analytics table for aggregate metrics
CREATE TABLE IF NOT EXISTS public.impact_analytics (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  subject TEXT NOT NULL,
  baseline_grade NUMERIC,
  current_predicted_grade NUMERIC,
  actual_grade_improvement NUMERIC,
  platform_hours NUMERIC DEFAULT 0,
  topics_mastered INTEGER DEFAULT 0,
  test_pass_rate NUMERIC,
  weak_areas_cleared INTEGER DEFAULT 0,
  engagement_consistency NUMERIC,
  last_updated TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(student_id, subject)
);

-- Create learning_velocity_reports table for monthly reports
CREATE TABLE IF NOT EXISTS public.learning_velocity_reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  report_month DATE NOT NULL,
  topics_mastered INTEGER DEFAULT 0,
  weak_areas_cleared INTEGER DEFAULT 0,
  avg_mastery_time_minutes NUMERIC,
  questions_asked INTEGER DEFAULT 0,
  predicted_improvement NUMERIC,
  actual_improvement NUMERIC,
  subjects_data JSONB DEFAULT '[]'::jsonb,
  engagement_metrics JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(student_id, report_month)
);

-- Create storage bucket for grade documents
INSERT INTO storage.buckets (id, name, public)
VALUES ('grade-documents', 'grade-documents', false)
ON CONFLICT (id) DO NOTHING;

-- Enable RLS
ALTER TABLE public.student_grades ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.grade_predictions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.impact_analytics ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.learning_velocity_reports ENABLE ROW LEVEL SECURITY;

-- RLS Policies for student_grades
CREATE POLICY "Students can view their own grades"
  ON public.student_grades FOR SELECT
  USING (auth.uid() = student_id);

CREATE POLICY "Students can insert their own grades"
  ON public.student_grades FOR INSERT
  WITH CHECK (auth.uid() = student_id);

CREATE POLICY "Students can update their own grades"
  ON public.student_grades FOR UPDATE
  USING (auth.uid() = student_id);

CREATE POLICY "Parents can view their students' grades"
  ON public.student_grades FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM parent_students
      WHERE parent_students.parent_id = auth.uid()
        AND parent_students.student_id = student_grades.student_id
    )
  );

-- RLS Policies for grade_predictions
CREATE POLICY "Students can view their own predictions"
  ON public.grade_predictions FOR SELECT
  USING (auth.uid() = student_id);

CREATE POLICY "Parents can view their students' predictions"
  ON public.grade_predictions FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM parent_students
      WHERE parent_students.parent_id = auth.uid()
        AND parent_students.student_id = grade_predictions.student_id
    )
  );

-- RLS Policies for impact_analytics
CREATE POLICY "Students can view their own analytics"
  ON public.impact_analytics FOR SELECT
  USING (auth.uid() = student_id);

CREATE POLICY "Students can update their own analytics"
  ON public.impact_analytics FOR UPDATE
  USING (auth.uid() = student_id);

CREATE POLICY "Parents can view their students' analytics"
  ON public.impact_analytics FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM parent_students
      WHERE parent_students.parent_id = auth.uid()
        AND parent_students.student_id = impact_analytics.student_id
    )
  );

-- RLS Policies for learning_velocity_reports
CREATE POLICY "Students can view their own reports"
  ON public.learning_velocity_reports FOR SELECT
  USING (auth.uid() = student_id);

CREATE POLICY "Parents can view their students' reports"
  ON public.learning_velocity_reports FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM parent_students
      WHERE parent_students.parent_id = auth.uid()
        AND parent_students.student_id = learning_velocity_reports.student_id
    )
  );

-- Storage policies for grade-documents
CREATE POLICY "Students can upload their own grade documents"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id = 'grade-documents' AND
    auth.uid()::text = (storage.foldername(name))[1]
  );

CREATE POLICY "Students can view their own grade documents"
  ON storage.objects FOR SELECT
  USING (
    bucket_id = 'grade-documents' AND
    auth.uid()::text = (storage.foldername(name))[1]
  );

CREATE POLICY "Parents can view their students' grade documents"
  ON storage.objects FOR SELECT
  USING (
    bucket_id = 'grade-documents' AND
    EXISTS (
      SELECT 1 FROM parent_students
      WHERE parent_students.parent_id = auth.uid()
        AND parent_students.student_id::text = (storage.foldername(name))[1]
    )
  );

-- Create indexes for performance
CREATE INDEX idx_student_grades_student_id ON public.student_grades(student_id);
CREATE INDEX idx_student_grades_subject ON public.student_grades(subject);
CREATE INDEX idx_student_grades_type ON public.student_grades(grade_type);
CREATE INDEX idx_grade_predictions_student_id ON public.grade_predictions(student_id);
CREATE INDEX idx_impact_analytics_student_id ON public.impact_analytics(student_id);
CREATE INDEX idx_learning_velocity_reports_student_id ON public.learning_velocity_reports(student_id);
CREATE INDEX idx_learning_velocity_reports_month ON public.learning_velocity_reports(report_month);

-- Create trigger for updated_at
CREATE TRIGGER update_student_grades_updated_at
  BEFORE UPDATE ON public.student_grades
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at();

-- Create function to calculate grade improvement
CREATE OR REPLACE FUNCTION public.calculate_grade_improvement(p_student_id UUID, p_subject TEXT)
RETURNS NUMERIC
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_baseline NUMERIC;
  v_latest NUMERIC;
BEGIN
  -- Get baseline grade
  SELECT percentage INTO v_baseline
  FROM student_grades
  WHERE student_id = p_student_id
    AND subject = p_subject
    AND grade_type = 'baseline'
  ORDER BY upload_date DESC
  LIMIT 1;
  
  -- Get latest grade
  SELECT percentage INTO v_latest
  FROM student_grades
  WHERE student_id = p_student_id
    AND subject = p_subject
    AND grade_type != 'baseline'
  ORDER BY upload_date DESC
  LIMIT 1;
  
  IF v_baseline IS NULL OR v_latest IS NULL THEN
    RETURN NULL;
  END IF;
  
  RETURN v_latest - v_baseline;
END;
$$;
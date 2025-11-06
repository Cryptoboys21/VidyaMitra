-- Create prediction accuracy tracking table
CREATE TABLE IF NOT EXISTS public.prediction_accuracy (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  prediction_id UUID REFERENCES public.grade_predictions(id) ON DELETE CASCADE,
  student_id UUID NOT NULL,
  subject TEXT NOT NULL,
  predicted_grade NUMERIC NOT NULL,
  actual_grade NUMERIC,
  prediction_error NUMERIC,
  data_quality_score NUMERIC, -- 0-100 score based on data sufficiency
  data_points_count INTEGER,
  days_of_data INTEGER,
  validated_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.prediction_accuracy ENABLE ROW LEVEL SECURITY;

-- Students can view their own prediction accuracy
CREATE POLICY "Students can view their own prediction accuracy"
ON public.prediction_accuracy
FOR SELECT
USING (auth.uid() = student_id);

-- Parents can view their students' prediction accuracy
CREATE POLICY "Parents can view their students' prediction accuracy"
ON public.prediction_accuracy
FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM public.parent_students
    WHERE parent_students.parent_id = auth.uid()
    AND parent_students.student_id = prediction_accuracy.student_id
  )
);

-- Create index for performance
CREATE INDEX IF NOT EXISTS idx_prediction_accuracy_student_subject 
ON public.prediction_accuracy(student_id, subject);

CREATE INDEX IF NOT EXISTS idx_prediction_accuracy_validated 
ON public.prediction_accuracy(validated_at) 
WHERE validated_at IS NOT NULL;

-- Create algorithm metrics table for tracking model performance
CREATE TABLE IF NOT EXISTS public.algorithm_metrics (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  metric_type TEXT NOT NULL, -- 'prediction_rmse', 'prediction_mae', 'avg_confidence_interval'
  subject TEXT,
  value NUMERIC NOT NULL,
  sample_size INTEGER NOT NULL,
  confidence_level NUMERIC, -- e.g., 0.95 for 95% CI
  calculated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  metadata JSONB DEFAULT '{}'::jsonb
);

-- Enable RLS for algorithm metrics
ALTER TABLE public.algorithm_metrics ENABLE ROW LEVEL SECURITY;

-- All authenticated users can view algorithm metrics (transparency)
CREATE POLICY "All authenticated users can view algorithm metrics"
ON public.algorithm_metrics
FOR SELECT
USING (auth.uid() IS NOT NULL);

-- Create index
CREATE INDEX IF NOT EXISTS idx_algorithm_metrics_type_subject 
ON public.algorithm_metrics(metric_type, subject, calculated_at DESC);
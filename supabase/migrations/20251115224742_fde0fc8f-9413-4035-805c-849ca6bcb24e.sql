-- Phase 2: Quality Assurance System Migration (Complete)

-- 1. Create Expert Profiles Table
CREATE TABLE IF NOT EXISTS public.expert_profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE,
  expert_name TEXT NOT NULL,
  specialization TEXT[] NOT NULL,
  qualification TEXT NOT NULL,
  years_of_experience INTEGER,
  verification_status TEXT DEFAULT 'pending' CHECK (verification_status IN ('pending', 'verified', 'suspended')),
  total_reviews_completed INTEGER DEFAULT 0,
  accuracy_rating NUMERIC DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. Create AI Evaluation Review Queue
CREATE TABLE IF NOT EXISTS public.ai_evaluation_review_queue (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  evaluation_type TEXT NOT NULL CHECK (evaluation_type IN ('answer', 'essay', 'mock_interview', 'prelims_test', 'mastery_test')),
  evaluation_id UUID NOT NULL,
  student_id UUID NOT NULL,
  subject TEXT NOT NULL,
  topic TEXT,
  question_text TEXT NOT NULL,
  student_answer TEXT NOT NULL,
  ai_evaluation TEXT NOT NULL,
  ai_score NUMERIC,
  ai_confidence NUMERIC,
  assigned_to UUID,
  assigned_at TIMESTAMPTZ,
  review_status TEXT DEFAULT 'pending' CHECK (review_status IN ('pending', 'in_review', 'completed', 'disputed')),
  expert_score NUMERIC,
  expert_feedback TEXT,
  agrees_with_ai BOOLEAN,
  disagreement_reason TEXT,
  reviewed_at TIMESTAMPTZ,
  sampled_at TIMESTAMPTZ DEFAULT NOW(),
  sample_reason TEXT,
  priority TEXT DEFAULT 'normal' CHECK (priority IN ('low', 'normal', 'high', 'urgent')),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. Create Answer Validation Pipeline Table
CREATE TABLE IF NOT EXISTS public.answer_validation_metrics (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  evaluation_type TEXT NOT NULL,
  subject TEXT NOT NULL,
  topic TEXT,
  total_evaluations INTEGER DEFAULT 0,
  expert_reviewed_count INTEGER DEFAULT 0,
  ai_agreement_count INTEGER DEFAULT 0,
  ai_disagreement_count INTEGER DEFAULT 0,
  overscoring_count INTEGER DEFAULT 0,
  underscoring_count INTEGER DEFAULT 0,
  avg_score_difference NUMERIC DEFAULT 0,
  period_start DATE NOT NULL,
  period_end DATE NOT NULL,
  avg_ai_confidence NUMERIC,
  avg_expert_score NUMERIC,
  confidence_accuracy_correlation NUMERIC,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(evaluation_type, subject, topic, period_start, period_end)
);

-- Add computed column separately
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'answer_validation_metrics' 
    AND column_name = 'accuracy_rate'
  ) THEN
    ALTER TABLE public.answer_validation_metrics 
    ADD COLUMN accuracy_rate NUMERIC GENERATED ALWAYS AS (
      CASE 
        WHEN expert_reviewed_count > 0 
        THEN (ai_agreement_count::NUMERIC / expert_reviewed_count::NUMERIC) * 100
        ELSE 0
      END
    ) STORED;
  END IF;
END $$;

-- 4. Create Tutor Response Fact Check Log
CREATE TABLE IF NOT EXISTS public.tutor_response_fact_check (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID,
  tutor_type TEXT NOT NULL,
  student_id UUID NOT NULL,
  response_text TEXT NOT NULL,
  facts_extracted INTEGER DEFAULT 0,
  facts_verified INTEGER DEFAULT 0,
  facts_unverified INTEGER DEFAULT 0,
  verification_confidence NUMERIC,
  constitutional_facts_checked INTEGER DEFAULT 0,
  historical_facts_checked INTEGER DEFAULT 0,
  case_law_checked INTEGER DEFAULT 0,
  economic_data_checked INTEGER DEFAULT 0,
  factual_errors JSONB DEFAULT '[]'::jsonb,
  uncertain_facts JSONB DEFAULT '[]'::jsonb,
  fact_check_duration_ms INTEGER,
  checked_at TIMESTAMPTZ DEFAULT NOW()
);

-- 5. Create AI Prompt Adjustment Log
CREATE TABLE IF NOT EXISTS public.ai_prompt_adjustments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tutor_type TEXT NOT NULL,
  adjustment_type TEXT NOT NULL CHECK (adjustment_type IN ('accuracy_improvement', 'overconfidence_reduction', 'underconfidence_increase', 'factual_error_fix')),
  problem_description TEXT NOT NULL,
  error_examples JSONB,
  previous_prompt_snippet TEXT,
  new_prompt_snippet TEXT,
  adjustment_rationale TEXT NOT NULL,
  pre_adjustment_accuracy NUMERIC,
  post_adjustment_accuracy NUMERIC,
  expected_improvement NUMERIC,
  proposed_by TEXT NOT NULL,
  approved_by UUID,
  approval_status TEXT DEFAULT 'pending' CHECK (approval_status IN ('pending', 'approved', 'rejected', 'testing')),
  applied_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS on new tables
ALTER TABLE public.expert_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_evaluation_review_queue ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.answer_validation_metrics ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tutor_response_fact_check ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_prompt_adjustments ENABLE ROW LEVEL SECURITY;

-- RLS Policies
CREATE POLICY "Experts can view their own profile"
  ON public.expert_profiles FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "Experts can update their own profile"
  ON public.expert_profiles FOR UPDATE
  TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "Experts can view assigned reviews"
  ON public.ai_evaluation_review_queue FOR SELECT
  TO authenticated
  USING (
    assigned_to IN (
      SELECT id FROM public.expert_profiles WHERE user_id = auth.uid()
    )
  );

CREATE POLICY "Experts can update assigned reviews"
  ON public.ai_evaluation_review_queue FOR UPDATE
  TO authenticated
  USING (
    assigned_to IN (
      SELECT id FROM public.expert_profiles WHERE user_id = auth.uid()
    )
  );

CREATE POLICY "All authenticated users can view validation metrics"
  ON public.answer_validation_metrics FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Students can view their fact check logs"
  ON public.tutor_response_fact_check FOR SELECT
  TO authenticated
  USING (student_id = auth.uid());

CREATE POLICY "All authenticated users can view prompt adjustments"
  ON public.ai_prompt_adjustments FOR SELECT
  TO authenticated
  USING (true);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_expert_profiles_user ON public.expert_profiles(user_id);
CREATE INDEX IF NOT EXISTS idx_expert_profiles_specialization ON public.expert_profiles USING GIN(specialization);
CREATE INDEX IF NOT EXISTS idx_review_queue_assigned ON public.ai_evaluation_review_queue(assigned_to, review_status);
CREATE INDEX IF NOT EXISTS idx_review_queue_priority ON public.ai_evaluation_review_queue(priority, sampled_at);
CREATE INDEX IF NOT EXISTS idx_review_queue_subject ON public.ai_evaluation_review_queue(subject, evaluation_type);
CREATE INDEX IF NOT EXISTS idx_validation_metrics_lookup ON public.answer_validation_metrics(subject, period_start);
CREATE INDEX IF NOT EXISTS idx_fact_check_student ON public.tutor_response_fact_check(student_id, checked_at);
CREATE INDEX IF NOT EXISTS idx_fact_check_tutor ON public.tutor_response_fact_check(tutor_type, checked_at);

-- Add triggers for updated_at
DROP TRIGGER IF EXISTS update_expert_profiles_updated_at ON public.expert_profiles;
CREATE TRIGGER update_expert_profiles_updated_at
  BEFORE UPDATE ON public.expert_profiles
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_review_queue_updated_at ON public.ai_evaluation_review_queue;
CREATE TRIGGER update_review_queue_updated_at
  BEFORE UPDATE ON public.ai_evaluation_review_queue
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_validation_metrics_updated_at ON public.answer_validation_metrics;
CREATE TRIGGER update_validation_metrics_updated_at
  BEFORE UPDATE ON public.answer_validation_metrics
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_prompt_adjustments_updated_at ON public.ai_prompt_adjustments;
CREATE TRIGGER update_prompt_adjustments_updated_at
  BEFORE UPDATE ON public.ai_prompt_adjustments
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();
-- Create verified answers ground truth database
CREATE TABLE IF NOT EXISTS public.verified_answers (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  question_id TEXT NOT NULL,
  subject TEXT NOT NULL,
  topic TEXT,
  question_text TEXT NOT NULL,
  correct_answer TEXT NOT NULL,
  acceptable_variations JSONB DEFAULT '[]'::jsonb, -- Array of acceptable answer variations
  partial_credit_criteria JSONB DEFAULT '{}'::jsonb, -- Criteria for partial credit
  difficulty_level TEXT NOT NULL,
  explanation TEXT,
  expert_reviewed BOOLEAN DEFAULT false,
  created_by UUID,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.verified_answers ENABLE ROW LEVEL SECURITY;

-- All authenticated users can view verified answers (for learning)
CREATE POLICY "All authenticated users can view verified answers"
ON public.verified_answers
FOR SELECT
USING (auth.uid() IS NOT NULL);

-- Only admins/teachers can insert/update (for now, allow authenticated users - can be restricted later)
CREATE POLICY "Authenticated users can manage verified answers"
ON public.verified_answers
FOR ALL
USING (auth.uid() IS NOT NULL);

-- Create index
CREATE INDEX IF NOT EXISTS idx_verified_answers_question 
ON public.verified_answers(question_id);

CREATE INDEX IF NOT EXISTS idx_verified_answers_subject_topic 
ON public.verified_answers(subject, topic);

-- Create verification accuracy tracking table
CREATE TABLE IF NOT EXISTS public.verification_accuracy (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  verification_id UUID REFERENCES public.answer_verifications(id) ON DELETE CASCADE,
  student_id UUID NOT NULL,
  subject TEXT NOT NULL,
  ai_decision BOOLEAN NOT NULL, -- What AI said (correct/incorrect)
  ai_confidence NUMERIC, -- AI's confidence score (0-1)
  expert_decision BOOLEAN, -- Ground truth or expert review
  was_ai_correct BOOLEAN, -- Did AI match ground truth?
  verification_method TEXT NOT NULL, -- 'pattern_match', 'ai_only', 'expert_review'
  levenshtein_distance INTEGER, -- String similarity score
  reviewed_at TIMESTAMP WITH TIME ZONE,
  reviewed_by UUID,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  metadata JSONB DEFAULT '{}'::jsonb
);

-- Enable RLS
ALTER TABLE public.verification_accuracy ENABLE ROW LEVEL SECURITY;

-- Students can view their own verification accuracy
CREATE POLICY "Students can view their own verification accuracy"
ON public.verification_accuracy
FOR SELECT
USING (auth.uid() = student_id);

-- Parents can view their students' verification accuracy
CREATE POLICY "Parents can view students verification accuracy"
ON public.verification_accuracy
FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM public.parent_students
    WHERE parent_students.parent_id = auth.uid()
    AND parent_students.student_id = verification_accuracy.student_id
  )
);

-- Create index
CREATE INDEX IF NOT EXISTS idx_verification_accuracy_student 
ON public.verification_accuracy(student_id, subject);

CREATE INDEX IF NOT EXISTS idx_verification_accuracy_reviewed 
ON public.verification_accuracy(reviewed_at) 
WHERE reviewed_at IS NOT NULL;

-- Create human review queue for low-confidence verifications
CREATE TABLE IF NOT EXISTS public.verification_review_queue (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  verification_id UUID REFERENCES public.answer_verifications(id) ON DELETE CASCADE,
  student_id UUID NOT NULL,
  subject TEXT NOT NULL,
  question_text TEXT NOT NULL,
  student_answer TEXT NOT NULL,
  ai_verdict BOOLEAN,
  ai_confidence NUMERIC,
  ai_feedback TEXT,
  priority TEXT DEFAULT 'medium', -- 'low', 'medium', 'high'
  status TEXT DEFAULT 'pending', -- 'pending', 'reviewed', 'dismissed'
  reviewed_by UUID,
  expert_verdict BOOLEAN,
  expert_feedback TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  reviewed_at TIMESTAMP WITH TIME ZONE
);

-- Enable RLS
ALTER TABLE public.verification_review_queue ENABLE ROW LEVEL SECURITY;

-- All authenticated users can view queue (teachers/admins)
CREATE POLICY "Authenticated users can view review queue"
ON public.verification_review_queue
FOR SELECT
USING (auth.uid() IS NOT NULL);

-- Authenticated users can update queue items
CREATE POLICY "Authenticated users can update review queue"
ON public.verification_review_queue
FOR UPDATE
USING (auth.uid() IS NOT NULL);

-- Create index
CREATE INDEX IF NOT EXISTS idx_review_queue_status 
ON public.verification_review_queue(status, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_review_queue_subject 
ON public.verification_review_queue(subject, status);

-- Add trigger to update updated_at
CREATE OR REPLACE FUNCTION update_verified_answers_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_verified_answers_timestamp
BEFORE UPDATE ON public.verified_answers
FOR EACH ROW
EXECUTE FUNCTION update_verified_answers_updated_at();
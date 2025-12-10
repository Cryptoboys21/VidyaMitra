-- Phase 9: Spaced Repetition System Tables

-- Main schedule table for tracking review intervals
CREATE TABLE public.spaced_repetition_schedule (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  student_id UUID NOT NULL,
  topic TEXT NOT NULL,
  subject TEXT NOT NULL,
  next_review_date DATE NOT NULL,
  last_reviewed_at TIMESTAMP WITH TIME ZONE,
  current_interval_days INTEGER NOT NULL DEFAULT 1,
  ease_factor NUMERIC(3,2) NOT NULL DEFAULT 2.5,
  review_count INTEGER NOT NULL DEFAULT 0,
  streak INTEGER NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(student_id, topic, subject)
);

-- Review history for analytics
CREATE TABLE public.review_history (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  schedule_id UUID NOT NULL REFERENCES public.spaced_repetition_schedule(id) ON DELETE CASCADE,
  student_id UUID NOT NULL,
  performance_rating INTEGER NOT NULL CHECK (performance_rating >= 0 AND performance_rating <= 5),
  interval_before INTEGER NOT NULL,
  interval_after INTEGER NOT NULL,
  reviewed_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.spaced_repetition_schedule ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.review_history ENABLE ROW LEVEL SECURITY;

-- RLS Policies for spaced_repetition_schedule
CREATE POLICY "Students can view their own schedules"
ON public.spaced_repetition_schedule
FOR SELECT
USING (auth.uid() = student_id);

CREATE POLICY "Students can create their own schedules"
ON public.spaced_repetition_schedule
FOR INSERT
WITH CHECK (auth.uid() = student_id);

CREATE POLICY "Students can update their own schedules"
ON public.spaced_repetition_schedule
FOR UPDATE
USING (auth.uid() = student_id);

CREATE POLICY "Students can delete their own schedules"
ON public.spaced_repetition_schedule
FOR DELETE
USING (auth.uid() = student_id);

-- RLS Policies for review_history
CREATE POLICY "Students can view their own review history"
ON public.review_history
FOR SELECT
USING (auth.uid() = student_id);

CREATE POLICY "Students can create their own review history"
ON public.review_history
FOR INSERT
WITH CHECK (auth.uid() = student_id);

-- Create indexes for performance
CREATE INDEX idx_srs_student_date ON public.spaced_repetition_schedule(student_id, next_review_date);
CREATE INDEX idx_srs_active ON public.spaced_repetition_schedule(is_active) WHERE is_active = true;
CREATE INDEX idx_review_history_schedule ON public.review_history(schedule_id);

-- Trigger for updated_at
CREATE TRIGGER update_srs_updated_at
BEFORE UPDATE ON public.spaced_repetition_schedule
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();
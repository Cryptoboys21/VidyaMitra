-- Drop tables if they exist (to handle partial migrations)
DROP TABLE IF EXISTS public.upsc_current_affairs CASCADE;
DROP TABLE IF EXISTS public.upsc_study_roadmaps CASCADE;

-- Create upsc_current_affairs table
CREATE TABLE public.upsc_current_affairs (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  date DATE NOT NULL,
  category TEXT NOT NULL,
  content JSONB NOT NULL,
  source TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create upsc_study_roadmaps table
CREATE TABLE public.upsc_study_roadmaps (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  exam_date DATE NOT NULL,
  roadmap_data JSONB NOT NULL,
  subjects TEXT[] NOT NULL,
  days_remaining INTEGER NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(user_id, exam_date)
);

-- Enable RLS
ALTER TABLE public.upsc_current_affairs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.upsc_study_roadmaps ENABLE ROW LEVEL SECURITY;

-- RLS Policies for upsc_current_affairs
CREATE POLICY "Users can view their own current affairs"
ON public.upsc_current_affairs FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own current affairs"
ON public.upsc_current_affairs FOR INSERT
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own current affairs"
ON public.upsc_current_affairs FOR UPDATE
USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own current affairs"
ON public.upsc_current_affairs FOR DELETE
USING (auth.uid() = user_id);

-- RLS Policies for upsc_study_roadmaps
CREATE POLICY "Users can view their own roadmaps"
ON public.upsc_study_roadmaps FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own roadmaps"
ON public.upsc_study_roadmaps FOR INSERT
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own roadmaps"
ON public.upsc_study_roadmaps FOR UPDATE
USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own roadmaps"
ON public.upsc_study_roadmaps FOR DELETE
USING (auth.uid() = user_id);

-- Create indexes
CREATE INDEX idx_upsc_current_affairs_user_date ON public.upsc_current_affairs(user_id, date DESC);
CREATE INDEX idx_upsc_study_roadmaps_user_exam ON public.upsc_study_roadmaps(user_id, exam_date);

-- Triggers for updated_at
CREATE TRIGGER update_upsc_current_affairs_updated_at
BEFORE UPDATE ON public.upsc_current_affairs
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_upsc_study_roadmaps_updated_at
BEFORE UPDATE ON public.upsc_study_roadmaps
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();
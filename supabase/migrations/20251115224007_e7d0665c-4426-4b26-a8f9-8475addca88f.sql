-- Phase 1: Data Foundation Migration

-- 1. Create Constitutional Facts Table
CREATE TABLE IF NOT EXISTS public.constitutional_facts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  fact_type TEXT NOT NULL CHECK (fact_type IN ('article', 'amendment', 'schedule', 'part', 'fundamental_right', 'directive_principle')),
  reference_number TEXT NOT NULL, -- e.g., "Article 370", "106th Amendment"
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  enacted_date DATE,
  key_provisions JSONB DEFAULT '[]'::jsonb,
  related_articles TEXT[] DEFAULT ARRAY[]::TEXT[],
  related_cases TEXT[] DEFAULT ARRAY[]::TEXT[],
  source_citation TEXT NOT NULL,
  verification_status TEXT DEFAULT 'verified' CHECK (verification_status IN ('verified', 'pending', 'disputed')),
  verified_by UUID,
  verified_at TIMESTAMPTZ DEFAULT NOW(),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. Create Historical Facts Table
CREATE TABLE IF NOT EXISTS public.historical_facts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_name TEXT NOT NULL,
  event_type TEXT NOT NULL CHECK (event_type IN ('movement', 'war', 'treaty', 'reform', 'constitutional', 'economic', 'social')),
  event_date DATE NOT NULL,
  event_year INTEGER NOT NULL,
  location TEXT,
  key_figures TEXT[] DEFAULT ARRAY[]::TEXT[],
  description TEXT NOT NULL,
  significance TEXT NOT NULL,
  related_events TEXT[] DEFAULT ARRAY[]::TEXT[],
  source_citation TEXT NOT NULL,
  verification_status TEXT DEFAULT 'verified' CHECK (verification_status IN ('verified', 'pending', 'disputed')),
  verified_by UUID,
  verified_at TIMESTAMPTZ DEFAULT NOW(),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. Create Economic Data Table
CREATE TABLE IF NOT EXISTS public.economic_data (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  data_type TEXT NOT NULL CHECK (data_type IN ('policy', 'statistic', 'scheme', 'indicator', 'reform', 'budget')),
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  value NUMERIC,
  unit TEXT,
  year INTEGER,
  period TEXT,
  source_organization TEXT NOT NULL, -- e.g., "RBI", "NITI Aayog", "Ministry of Finance"
  related_policies TEXT[] DEFAULT ARRAY[]::TEXT[],
  key_features JSONB DEFAULT '[]'::jsonb,
  source_citation TEXT NOT NULL,
  verification_status TEXT DEFAULT 'verified' CHECK (verification_status IN ('verified', 'pending', 'disputed')),
  verified_by UUID,
  verified_at TIMESTAMPTZ DEFAULT NOW(),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. Create Case Law Database Table
CREATE TABLE IF NOT EXISTS public.case_law_database (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  case_name TEXT NOT NULL,
  case_citation TEXT NOT NULL UNIQUE, -- e.g., "Kesavananda Bharati v. State of Kerala (1973)"
  court TEXT NOT NULL CHECK (court IN ('Supreme Court', 'High Court', 'District Court')),
  judgment_date DATE NOT NULL,
  judgment_year INTEGER NOT NULL,
  bench_strength INTEGER,
  judges TEXT[] DEFAULT ARRAY[]::TEXT[],
  key_issue TEXT NOT NULL,
  judgment_summary TEXT NOT NULL,
  constitutional_provisions TEXT[] DEFAULT ARRAY[]::TEXT[],
  overruled_cases TEXT[] DEFAULT ARRAY[]::TEXT[],
  key_principles JSONB DEFAULT '[]'::jsonb,
  importance_level TEXT CHECK (importance_level IN ('landmark', 'important', 'significant', 'reference')),
  source_citation TEXT NOT NULL,
  verification_status TEXT DEFAULT 'verified' CHECK (verification_status IN ('verified', 'pending', 'disputed')),
  verified_by UUID,
  verified_at TIMESTAMPTZ DEFAULT NOW(),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 5. Update UPSC Current Affairs table to include proper citations
ALTER TABLE public.upsc_current_affairs 
ADD COLUMN IF NOT EXISTS source_organization TEXT,
ADD COLUMN IF NOT EXISTS source_citation TEXT,
ADD COLUMN IF NOT EXISTS verification_status TEXT DEFAULT 'pending' CHECK (verification_status IN ('verified', 'pending', 'disputed', 'ai_generated')),
ADD COLUMN IF NOT EXISTS verified_by UUID,
ADD COLUMN IF NOT EXISTS verified_at TIMESTAMPTZ,
ADD COLUMN IF NOT EXISTS related_syllabus_topics TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN IF NOT EXISTS importance_score INTEGER CHECK (importance_score >= 1 AND importance_score <= 10);

-- 6. Update UPSC Question Bank for proper PYQ tracking
ALTER TABLE public.upsc_question_bank
ADD COLUMN IF NOT EXISTS is_authentic_pyq BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS pyq_year INTEGER,
ADD COLUMN IF NOT EXISTS pyq_paper TEXT, -- e.g., "GS Paper 1", "CSAT", "Prelims"
ADD COLUMN IF NOT EXISTS pyq_question_number TEXT,
ADD COLUMN IF NOT EXISTS official_answer_key TEXT,
ADD COLUMN IF NOT EXISTS source_document TEXT,
ADD COLUMN IF NOT EXISTS verification_status TEXT DEFAULT 'ai_generated' CHECK (verification_status IN ('verified_pyq', 'ai_generated', 'expert_reviewed', 'pending')),
ADD COLUMN IF NOT EXISTS verified_by UUID,
ADD COLUMN IF NOT EXISTS verified_at TIMESTAMPTZ;

-- 7. Create Fact Verification Log Table
CREATE TABLE IF NOT EXISTS public.fact_verification_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  fact_table TEXT NOT NULL, -- 'constitutional_facts', 'historical_facts', etc.
  fact_id UUID NOT NULL,
  tutor_type TEXT,
  student_id UUID,
  query_context TEXT,
  verification_result TEXT CHECK (verification_result IN ('accurate', 'inaccurate', 'partially_accurate', 'uncertain')),
  confidence_score NUMERIC,
  checked_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS on new tables
ALTER TABLE public.constitutional_facts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.historical_facts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.economic_data ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.case_law_database ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.fact_verification_log ENABLE ROW LEVEL SECURITY;

-- RLS Policies: All authenticated users can read fact tables
CREATE POLICY "All authenticated users can view constitutional facts"
  ON public.constitutional_facts FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "All authenticated users can view historical facts"
  ON public.historical_facts FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "All authenticated users can view economic data"
  ON public.economic_data FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "All authenticated users can view case law"
  ON public.case_law_database FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Students can view their own verification logs"
  ON public.fact_verification_log FOR SELECT
  TO authenticated
  USING (auth.uid() = student_id);

-- Create indexes for performance
CREATE INDEX idx_constitutional_facts_type ON public.constitutional_facts(fact_type);
CREATE INDEX idx_constitutional_facts_reference ON public.constitutional_facts(reference_number);
CREATE INDEX idx_historical_facts_year ON public.historical_facts(event_year);
CREATE INDEX idx_historical_facts_type ON public.historical_facts(event_type);
CREATE INDEX idx_economic_data_year ON public.economic_data(year);
CREATE INDEX idx_case_law_year ON public.case_law_database(judgment_year);
CREATE INDEX idx_case_law_importance ON public.case_law_database(importance_level);
CREATE INDEX idx_upsc_question_bank_pyq ON public.upsc_question_bank(is_authentic_pyq, pyq_year);
CREATE INDEX idx_current_affairs_verification ON public.upsc_current_affairs(verification_status);

-- Add updated_at triggers
CREATE TRIGGER update_constitutional_facts_updated_at
  BEFORE UPDATE ON public.constitutional_facts
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_historical_facts_updated_at
  BEFORE UPDATE ON public.historical_facts
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_economic_data_updated_at
  BEFORE UPDATE ON public.economic_data
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_case_law_database_updated_at
  BEFORE UPDATE ON public.case_law_database
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();
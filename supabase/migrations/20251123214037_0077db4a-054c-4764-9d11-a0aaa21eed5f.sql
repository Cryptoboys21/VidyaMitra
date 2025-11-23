-- Phase 1: Reference Textbook System - Database Foundation

-- 1. Create curriculum_textbook_references table (Master reference database)
CREATE TABLE IF NOT EXISTS curriculum_textbook_references (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  
  -- Identification
  curriculum_type TEXT NOT NULL CHECK (curriculum_type IN ('CBSE', 'ICSE', 'State Board', 'UPSC', 'MPSC', 'IB', 'Cambridge', 'Other')),
  state TEXT, -- For state boards: 'Maharashtra', 'Karnataka', etc.
  grade_level TEXT NOT NULL, -- '9', '10', '11', '12', or 'UPSC', 'MPSC'
  subject TEXT NOT NULL, -- 'Math', 'Physics', 'History', etc.
  sub_subject TEXT, -- 'Algebra', 'Mechanics', 'Ancient India', etc.
  
  -- Book Details
  book_title TEXT NOT NULL,
  publisher TEXT,
  edition TEXT,
  publication_year INTEGER,
  isbn TEXT,
  
  -- Content (Complete structured data)
  chapters JSONB NOT NULL DEFAULT '[]', -- Full chapter breakdown with all sub-topics
  total_chapters INTEGER NOT NULL,
  
  -- Metadata
  is_official BOOLEAN DEFAULT true, -- Official NCERT/Board textbook vs reference book
  popularity_score INTEGER DEFAULT 0, -- Most commonly used books ranked higher
  verified_by UUID, -- Admin who verified this reference
  verified_at TIMESTAMPTZ,
  
  -- Image (optional - for visual matching)
  reference_image_url TEXT,
  
  -- Timestamps
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  
  -- Search optimization
  search_vector tsvector GENERATED ALWAYS AS (
    to_tsvector('english', coalesce(book_title, '') || ' ' || coalesce(publisher, '') || ' ' || coalesce(subject, ''))
  ) STORED,
  
  -- Unique constraint
  UNIQUE(curriculum_type, grade_level, subject, sub_subject, book_title, publisher)
);

-- Indexes for fast lookup
CREATE INDEX IF NOT EXISTS idx_textbook_refs_curriculum ON curriculum_textbook_references(curriculum_type, grade_level, subject);
CREATE INDEX IF NOT EXISTS idx_textbook_refs_search ON curriculum_textbook_references USING gin(search_vector);
CREATE INDEX IF NOT EXISTS idx_textbook_refs_popularity ON curriculum_textbook_references(popularity_score DESC);
CREATE INDEX IF NOT EXISTS idx_textbook_refs_state ON curriculum_textbook_references(state) WHERE state IS NOT NULL;

-- RLS Policies
ALTER TABLE curriculum_textbook_references ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view reference textbooks" 
  ON curriculum_textbook_references FOR SELECT 
  USING (true);

CREATE POLICY "Admins can manage reference textbooks" 
  ON curriculum_textbook_references FOR ALL 
  USING (
    EXISTS (
      SELECT 1 FROM user_roles 
      WHERE user_id = auth.uid() 
      AND role = 'admin'
    )
  );

-- Trigger to update updated_at
CREATE TRIGGER update_curriculum_textbook_references_updated_at
  BEFORE UPDATE ON curriculum_textbook_references
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- 2. Update textbook_indices table to add mapping fields
ALTER TABLE textbook_indices
ADD COLUMN IF NOT EXISTS reference_textbook_id UUID REFERENCES curriculum_textbook_references(id) ON DELETE SET NULL,
ADD COLUMN IF NOT EXISTS mapping_confidence NUMERIC(5,2) CHECK (mapping_confidence >= 0 AND mapping_confidence <= 100),
ADD COLUMN IF NOT EXISTS mapping_status TEXT DEFAULT 'pending' CHECK (mapping_status IN ('pending', 'mapped', 'manual', 'no_match')),
ADD COLUMN IF NOT EXISTS curriculum_type TEXT,
ADD COLUMN IF NOT EXISTS user_confirmed BOOLEAN DEFAULT false;

-- Create index for reference lookups
CREATE INDEX IF NOT EXISTS idx_textbook_indices_reference ON textbook_indices(reference_textbook_id) WHERE reference_textbook_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_textbook_indices_mapping_status ON textbook_indices(mapping_status);

-- 3. Create textbook_chapter_mapping table (Detailed chapter-by-chapter mapping)
CREATE TABLE IF NOT EXISTS textbook_chapter_mapping (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_textbook_id UUID NOT NULL REFERENCES textbook_indices(id) ON DELETE CASCADE,
  reference_textbook_id UUID NOT NULL REFERENCES curriculum_textbook_references(id) ON DELETE CASCADE,
  
  -- Chapter mapping
  student_chapter_number INTEGER NOT NULL,
  student_chapter_title TEXT NOT NULL,
  student_topics TEXT[] DEFAULT '{}',
  reference_chapter_number INTEGER,
  reference_chapter_title TEXT,
  reference_topics TEXT[] DEFAULT '{}',
  
  -- Mapping metadata
  match_confidence NUMERIC(5,2) CHECK (match_confidence >= 0 AND match_confidence <= 100),
  is_exact_match BOOLEAN DEFAULT false,
  topics_coverage_percentage NUMERIC(5,2) CHECK (topics_coverage_percentage >= 0 AND topics_coverage_percentage <= 100),
  
  -- Differences
  missing_topics TEXT[] DEFAULT '{}', -- Topics in reference but not in student's book
  extra_topics TEXT[] DEFAULT '{}', -- Topics in student's book but not in reference
  
  -- Timestamps
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  
  -- Ensure unique mapping per student chapter
  UNIQUE(student_textbook_id, student_chapter_number)
);

-- Indexes for fast lookup
CREATE INDEX IF NOT EXISTS idx_chapter_mapping_student ON textbook_chapter_mapping(student_textbook_id);
CREATE INDEX IF NOT EXISTS idx_chapter_mapping_reference ON textbook_chapter_mapping(reference_textbook_id);
CREATE INDEX IF NOT EXISTS idx_chapter_mapping_confidence ON textbook_chapter_mapping(match_confidence DESC);

-- RLS Policies for chapter mapping
ALTER TABLE textbook_chapter_mapping ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own chapter mappings"
  ON textbook_chapter_mapping FOR SELECT
  USING (
    student_textbook_id IN (
      SELECT id FROM textbook_indices WHERE student_id = auth.uid()
    )
  );

CREATE POLICY "Users can manage their own chapter mappings"
  ON textbook_chapter_mapping FOR ALL
  USING (
    student_textbook_id IN (
      SELECT id FROM textbook_indices WHERE student_id = auth.uid()
    )
  );

CREATE POLICY "Admins can view all chapter mappings"
  ON textbook_chapter_mapping FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM user_roles 
      WHERE user_id = auth.uid() 
      AND role = 'admin'
    )
  );

-- Trigger to update updated_at
CREATE TRIGGER update_textbook_chapter_mapping_updated_at
  BEFORE UPDATE ON textbook_chapter_mapping
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- 4. Create helper function to calculate string similarity (for matching)
CREATE OR REPLACE FUNCTION public.calculate_similarity(text1 TEXT, text2 TEXT)
RETURNS NUMERIC AS $$
DECLARE
  len1 INTEGER;
  len2 INTEGER;
  distance INTEGER;
  max_len INTEGER;
BEGIN
  len1 := length(text1);
  len2 := length(text2);
  
  IF len1 = 0 AND len2 = 0 THEN
    RETURN 100.0;
  END IF;
  
  IF len1 = 0 OR len2 = 0 THEN
    RETURN 0.0;
  END IF;
  
  -- Use levenshtein if available, otherwise use simple comparison
  BEGIN
    distance := levenshtein(lower(text1), lower(text2));
  EXCEPTION WHEN OTHERS THEN
    -- Fallback to simple equality check
    IF lower(text1) = lower(text2) THEN
      RETURN 100.0;
    ELSE
      RETURN 0.0;
    END IF;
  END;
  
  max_len := GREATEST(len1, len2);
  
  -- Convert distance to similarity percentage
  RETURN GREATEST(0, (1.0 - (distance::NUMERIC / max_len)) * 100.0);
END;
$$ LANGUAGE plpgsql IMMUTABLE;

-- 5. Create function to get available reference textbooks for a student profile
CREATE OR REPLACE FUNCTION public.get_available_references(
  p_curriculum_type TEXT,
  p_grade_level TEXT,
  p_subject TEXT,
  p_state TEXT DEFAULT NULL
)
RETURNS TABLE (
  id UUID,
  book_title TEXT,
  publisher TEXT,
  edition TEXT,
  total_chapters INTEGER,
  is_official BOOLEAN,
  popularity_score INTEGER,
  has_image BOOLEAN
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    r.id,
    r.book_title,
    r.publisher,
    r.edition,
    r.total_chapters,
    r.is_official,
    r.popularity_score,
    (r.reference_image_url IS NOT NULL) as has_image
  FROM curriculum_textbook_references r
  WHERE r.curriculum_type = p_curriculum_type
    AND r.grade_level = p_grade_level
    AND r.subject = p_subject
    AND (p_state IS NULL OR r.state IS NULL OR r.state = p_state)
    AND r.verified_at IS NOT NULL -- Only show verified references
  ORDER BY 
    r.is_official DESC, -- Official books first
    r.popularity_score DESC, -- Then by popularity
    r.book_title ASC;
END;
$$ LANGUAGE plpgsql STABLE SECURITY DEFINER;
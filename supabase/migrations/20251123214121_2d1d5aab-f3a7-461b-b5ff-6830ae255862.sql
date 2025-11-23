-- Fix security warnings: Add search_path to functions

-- Fix calculate_similarity function
CREATE OR REPLACE FUNCTION public.calculate_similarity(text1 TEXT, text2 TEXT)
RETURNS NUMERIC 
LANGUAGE plpgsql
IMMUTABLE
SECURITY DEFINER
SET search_path = 'public'
AS $$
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
$$;

-- Fix get_available_references function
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
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = 'public'
AS $$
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
$$;
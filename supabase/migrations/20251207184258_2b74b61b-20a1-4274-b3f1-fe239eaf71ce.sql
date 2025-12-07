-- Add columns for AI analysis metadata and sub-subjects
ALTER TABLE curriculum_textbook_references 
ADD COLUMN IF NOT EXISTS ai_analysis_data jsonb DEFAULT NULL;

ALTER TABLE curriculum_textbook_references 
ADD COLUMN IF NOT EXISTS sub_subjects text[] DEFAULT NULL;

-- Add comments to document the new columns
COMMENT ON COLUMN curriculum_textbook_references.ai_analysis_data IS 
'Stores AI verification and enrichment data including:
- verification: {detected_subject, detected_grade, detected_board, confidence_scores}
- enrichment: {academic_year, official_publisher, related_sub_subjects, ai_suggested_topics}
- processing: {processed_at, image_urls[], extraction_method}';

COMMENT ON COLUMN curriculum_textbook_references.sub_subjects IS 
'Array of sub-subjects for the textbook, e.g., ["Algebra", "Geometry", "Statistics"] for Mathematics';
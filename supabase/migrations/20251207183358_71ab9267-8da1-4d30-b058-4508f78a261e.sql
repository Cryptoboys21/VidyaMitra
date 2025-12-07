-- Drop the restrictive CHECK constraint that only allows generic "State Board"
ALTER TABLE curriculum_textbook_references 
DROP CONSTRAINT IF EXISTS curriculum_textbook_references_curriculum_type_check;

-- Add a comment to document valid curriculum types
COMMENT ON COLUMN curriculum_textbook_references.curriculum_type IS 
'Valid values: CBSE, ICSE, IB, Cambridge, NIOS, UPSC, MPSC, or state-specific boards like "Maharashtra Board", "Tamil Nadu Board", etc. Validation is done at the application level.';
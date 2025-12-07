-- Phase 5: Normalize State Board Names in Database
-- This migration standardizes board naming conventions

-- 1. Fix cases where "State Board" is stored but state is empty (set to null for clarity)
UPDATE profiles 
SET state = NULL 
WHERE curriculum_type = 'State Board' AND (state = '' OR state IS NULL);

-- 2. Normalize any "X State Board" format to "X Board" format
UPDATE profiles 
SET curriculum_type = REPLACE(curriculum_type, ' State Board', ' Board')
WHERE curriculum_type LIKE '% State Board';

-- 3. Normalize common variations
-- Maharashtra variations
UPDATE profiles 
SET curriculum_type = 'Maharashtra Board', state = 'Maharashtra'
WHERE curriculum_type IN ('SSC Board', 'Maharashtra SSC', 'MSBSHSE', 'Maharashtra State Board')
   OR (curriculum_type ILIKE '%maharashtra%' AND curriculum_type ILIKE '%board%');

-- Tamil Nadu variations  
UPDATE profiles 
SET curriculum_type = 'Tamil Nadu Board', state = 'Tamil Nadu'
WHERE curriculum_type IN ('TN Board', 'TNBSE', 'Tamil Nadu State Board', 'TN SSC')
   OR (curriculum_type ILIKE '%tamil%nadu%' AND curriculum_type ILIKE '%board%');

-- Karnataka variations
UPDATE profiles 
SET curriculum_type = 'Karnataka Board', state = 'Karnataka'
WHERE curriculum_type IN ('KSEEB', 'Karnataka State Board', 'Karnataka SSLC')
   OR (curriculum_type ILIKE '%karnataka%' AND curriculum_type ILIKE '%board%' AND curriculum_type != 'Karnataka Board');

-- UP variations
UPDATE profiles 
SET curriculum_type = 'UP Board', state = 'Uttar Pradesh'
WHERE curriculum_type IN ('UPMSP', 'Uttar Pradesh Board', 'UP State Board')
   OR (curriculum_type ILIKE '%uttar%pradesh%' AND curriculum_type ILIKE '%board%');

-- Bihar variations
UPDATE profiles 
SET curriculum_type = 'Bihar Board', state = 'Bihar'
WHERE curriculum_type IN ('BSEB', 'Bihar State Board')
   OR (curriculum_type ILIKE '%bihar%' AND curriculum_type ILIKE '%board%' AND curriculum_type != 'Bihar Board');

-- West Bengal variations
UPDATE profiles 
SET curriculum_type = 'West Bengal Board', state = 'West Bengal'
WHERE curriculum_type IN ('WBBSE', 'WBCHSE', 'Madhyamik', 'West Bengal State Board')
   OR (curriculum_type ILIKE '%west%bengal%' AND curriculum_type ILIKE '%board%' AND curriculum_type != 'West Bengal Board');

-- Gujarat variations
UPDATE profiles 
SET curriculum_type = 'Gujarat Board', state = 'Gujarat'
WHERE curriculum_type IN ('GSEB', 'Gujarat State Board')
   OR (curriculum_type ILIKE '%gujarat%' AND curriculum_type ILIKE '%board%' AND curriculum_type != 'Gujarat Board');

-- Rajasthan variations
UPDATE profiles 
SET curriculum_type = 'Rajasthan Board', state = 'Rajasthan'
WHERE curriculum_type IN ('RBSE', 'BSER', 'Rajasthan State Board')
   OR (curriculum_type ILIKE '%rajasthan%' AND curriculum_type ILIKE '%board%' AND curriculum_type != 'Rajasthan Board');

-- MP variations
UPDATE profiles 
SET curriculum_type = 'MP Board', state = 'Madhya Pradesh'
WHERE curriculum_type IN ('MPBSE', 'Madhya Pradesh Board', 'MP State Board')
   OR (curriculum_type ILIKE '%madhya%pradesh%' AND curriculum_type ILIKE '%board%');

-- Kerala variations
UPDATE profiles 
SET curriculum_type = 'Kerala Board', state = 'Kerala'
WHERE curriculum_type IN ('KBPE', 'Kerala State Board', 'Kerala SSLC')
   OR (curriculum_type ILIKE '%kerala%' AND curriculum_type ILIKE '%board%' AND curriculum_type != 'Kerala Board');

-- Telangana variations
UPDATE profiles 
SET curriculum_type = 'Telangana Board', state = 'Telangana'
WHERE curriculum_type IN ('TSBIE', 'TS SSC', 'BSETS', 'Telangana State Board')
   OR (curriculum_type ILIKE '%telangana%' AND curriculum_type ILIKE '%board%' AND curriculum_type != 'Telangana Board');

-- Andhra Pradesh variations
UPDATE profiles 
SET curriculum_type = 'Andhra Pradesh Board', state = 'Andhra Pradesh'
WHERE curriculum_type IN ('BSEAP', 'AP SSC', 'Andhra Pradesh State Board')
   OR (curriculum_type ILIKE '%andhra%pradesh%' AND curriculum_type ILIKE '%board%' AND curriculum_type != 'Andhra Pradesh Board');

-- 4. Apply same normalization to curriculum_textbook_references table
UPDATE curriculum_textbook_references 
SET curriculum_type = REPLACE(curriculum_type, ' State Board', ' Board')
WHERE curriculum_type LIKE '% State Board';

-- Add a comment to document the normalization
COMMENT ON COLUMN profiles.curriculum_type IS 'Education board/curriculum. National boards: CBSE, ICSE, IB, Cambridge, NIOS. State boards use format "StateName Board" (e.g., Maharashtra Board). Competitive exams: UPSC, MPSC.';
-- Add concepts_covered column to learning_paths table
ALTER TABLE learning_paths 
ADD COLUMN IF NOT EXISTS concepts_covered text[] DEFAULT ARRAY[]::text[];
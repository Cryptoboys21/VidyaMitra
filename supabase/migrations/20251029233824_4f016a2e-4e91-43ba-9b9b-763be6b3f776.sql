-- Phase 1: Add tracking columns for language, images, textbook, and problem-solving

-- Add language validation tracking to teaching_sessions
ALTER TABLE public.teaching_sessions
ADD COLUMN IF NOT EXISTS response_language TEXT,
ADD COLUMN IF NOT EXISTS language_match BOOLEAN DEFAULT true,
ADD COLUMN IF NOT EXISTS language_retry_count INTEGER DEFAULT 0;

-- Add textbook reference tracking
ALTER TABLE public.teaching_sessions
ADD COLUMN IF NOT EXISTS textbook_chapter_id TEXT,
ADD COLUMN IF NOT EXISTS textbook_references TEXT[];

-- Add problem-solving state tracking
ALTER TABLE public.teaching_sessions
ADD COLUMN IF NOT EXISTS problem_solving_state JSONB DEFAULT '{}'::jsonb;

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_curriculum_syllabus_lookup 
ON public.curriculum_syllabus(board, grade, subject);

CREATE INDEX IF NOT EXISTS idx_learning_paths_subject 
ON public.learning_paths(student_id, subject);

CREATE INDEX IF NOT EXISTS idx_textbook_indices_student_subject
ON public.textbook_indices(student_id, subject, processing_status);

CREATE INDEX IF NOT EXISTS idx_teaching_sessions_language
ON public.teaching_sessions(student_id, response_language, language_match);

-- Populate CBSE curriculum data for core subjects (Grades 9-10)
INSERT INTO public.curriculum_syllabus (board, grade, subject, topics, education_level, country)
VALUES
-- CBSE Grade 10 Math
('CBSE', 10, 'Math', 
 '{"chapters": [
   {"number": 1, "name": "Real Numbers", "topics": ["Euclid Division Algorithm", "Fundamental Theorem of Arithmetic", "HCF and LCM"], "difficulty": "medium"},
   {"number": 2, "name": "Polynomials", "topics": ["Zeroes of Polynomial", "Relationship between Zeroes and Coefficients"], "difficulty": "medium"},
   {"number": 3, "name": "Pair of Linear Equations", "topics": ["Graphical Method", "Algebraic Methods", "Substitution", "Elimination"], "difficulty": "medium"},
   {"number": 4, "name": "Quadratic Equations", "topics": ["Standard Form", "Solution by Factorization", "Quadratic Formula"], "difficulty": "high"},
   {"number": 5, "name": "Arithmetic Progressions", "topics": ["nth term", "Sum of n terms", "Applications"], "difficulty": "medium"},
   {"number": 6, "name": "Triangles", "topics": ["Similar Triangles", "Pythagoras Theorem", "Basic Proportionality"], "difficulty": "medium"},
   {"number": 7, "name": "Coordinate Geometry", "topics": ["Distance Formula", "Section Formula", "Area of Triangle"], "difficulty": "medium"},
   {"number": 8, "name": "Trigonometry", "topics": ["Trigonometric Ratios", "Identities", "Heights and Distances"], "difficulty": "high"},
   {"number": 9, "name": "Circles", "topics": ["Tangent Properties", "Number of Tangents"], "difficulty": "medium"},
   {"number": 10, "name": "Areas Related to Circles", "topics": ["Area of Sectors", "Segments", "Combinations"], "difficulty": "medium"},
   {"number": 11, "name": "Surface Areas and Volumes", "topics": ["Combination of Solids", "Frustum of Cone"], "difficulty": "high"},
   {"number": 12, "name": "Statistics", "topics": ["Mean", "Median", "Mode", "Cumulative Frequency"], "difficulty": "low"},
   {"number": 13, "name": "Probability", "topics": ["Theoretical Probability", "Simple Problems"], "difficulty": "low"}
 ]}'::jsonb, 'school', 'India'
),
-- CBSE Grade 10 Science
('CBSE', 10, 'Science',
 '{"chapters": [
   {"number": 1, "name": "Chemical Reactions and Equations", "topics": ["Types of Reactions", "Balancing Equations"], "difficulty": "medium"},
   {"number": 2, "name": "Acids Bases and Salts", "topics": ["pH Scale", "Reactions", "Common Salts"], "difficulty": "medium"},
   {"number": 3, "name": "Metals and Non-metals", "topics": ["Properties", "Reactivity Series", "Extraction"], "difficulty": "medium"},
   {"number": 4, "name": "Carbon Compounds", "topics": ["Covalent Bonding", "Nomenclature", "Functional Groups"], "difficulty": "high"},
   {"number": 5, "name": "Life Processes", "topics": ["Nutrition", "Respiration", "Transportation", "Excretion"], "difficulty": "medium"},
   {"number": 6, "name": "Control and Coordination", "topics": ["Nervous System", "Hormones", "Plant Movements"], "difficulty": "high"},
   {"number": 7, "name": "Reproduction", "topics": ["Asexual", "Sexual Reproduction", "Human Reproductive System"], "difficulty": "medium"},
   {"number": 8, "name": "Heredity and Evolution", "topics": ["Mendels Laws", "Natural Selection", "Speciation"], "difficulty": "high"},
   {"number": 9, "name": "Light", "topics": ["Reflection", "Refraction", "Lenses", "Human Eye"], "difficulty": "medium"},
   {"number": 10, "name": "Electricity", "topics": ["Ohms Law", "Series and Parallel Circuits", "Electric Power"], "difficulty": "high"},
   {"number": 11, "name": "Magnetic Effects of Current", "topics": ["Magnetic Field", "Electromagnetic Induction"], "difficulty": "high"},
   {"number": 12, "name": "Our Environment", "topics": ["Ecosystem", "Food Chains", "Biodegradable Waste"], "difficulty": "low"}
 ]}'::jsonb, 'school', 'India'
),
-- CBSE Grade 9 Math
('CBSE', 9, 'Math',
 '{"chapters": [
   {"number": 1, "name": "Number Systems", "topics": ["Rational Numbers", "Irrational Numbers", "Real Numbers"], "difficulty": "medium"},
   {"number": 2, "name": "Polynomials", "topics": ["Degree", "Zeroes", "Remainder Theorem", "Factorization"], "difficulty": "medium"},
   {"number": 3, "name": "Coordinate Geometry", "topics": ["Cartesian Plane", "Plotting Points"], "difficulty": "low"},
   {"number": 4, "name": "Linear Equations in Two Variables", "topics": ["Solution of Equations", "Graphing"], "difficulty": "medium"},
   {"number": 5, "name": "Euclids Geometry", "topics": ["Axioms", "Postulates", "Theorems"], "difficulty": "low"},
   {"number": 6, "name": "Lines and Angles", "topics": ["Types of Angles", "Parallel Lines", "Transversal"], "difficulty": "low"},
   {"number": 7, "name": "Triangles", "topics": ["Congruence", "Properties", "Inequalities"], "difficulty": "medium"},
   {"number": 8, "name": "Quadrilaterals", "topics": ["Properties", "Parallelograms", "Theorems"], "difficulty": "medium"},
   {"number": 9, "name": "Circles", "topics": ["Chord Properties", "Arc and Sector"], "difficulty": "medium"},
   {"number": 10, "name": "Herons Formula", "topics": ["Area of Triangle", "Quadrilateral"], "difficulty": "low"},
   {"number": 11, "name": "Surface Areas and Volumes", "topics": ["Cuboid", "Cylinder", "Cone", "Sphere"], "difficulty": "medium"},
   {"number": 12, "name": "Statistics", "topics": ["Data Collection", "Presentation", "Mean", "Median", "Mode"], "difficulty": "low"},
   {"number": 13, "name": "Probability", "topics": ["Experimental Probability", "Events"], "difficulty": "low"}
 ]}'::jsonb, 'school', 'India'
)
ON CONFLICT (board, grade, subject) DO UPDATE
SET topics = EXCLUDED.topics, updated_at = now();
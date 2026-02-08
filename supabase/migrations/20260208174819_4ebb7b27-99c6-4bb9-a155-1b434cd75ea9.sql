
-- Fix 1: Restrict curriculum_textbook_references to authenticated users
DROP POLICY "Anyone can view reference textbooks" ON public.curriculum_textbook_references;
CREATE POLICY "Authenticated users can view reference textbooks"
  ON public.curriculum_textbook_references
  FOR SELECT
  TO authenticated
  USING (true);

-- Fix 2: Restrict generated_diagrams to authenticated users
DROP POLICY "Anyone can read diagrams" ON public.generated_diagrams;
CREATE POLICY "Authenticated users can view diagrams"
  ON public.generated_diagrams
  FOR SELECT
  TO authenticated
  USING (true);

-- Add INSERT policy for generated_diagrams for service_role (edge functions cache diagrams)
CREATE POLICY "Service role can insert diagrams"
  ON public.generated_diagrams
  FOR INSERT
  TO service_role
  WITH CHECK (true);

-- Add UPDATE policy for generated_diagrams for service_role (usage count updates)
CREATE POLICY "Service role can update diagrams"
  ON public.generated_diagrams
  FOR UPDATE
  TO service_role
  USING (true);

-- PHASE 3: Add DELETE policy for parent_students table
-- Allow parents to unlink their students

CREATE POLICY "Parents can unlink their students"
ON parent_students FOR DELETE
TO authenticated
USING (parent_id = auth.uid());
-- Phase 3: Fix Parent-Student Linking

-- Add INSERT policy for parent_students
CREATE POLICY "Parents can link students"
ON parent_students
FOR INSERT
TO authenticated
WITH CHECK (parent_id = auth.uid());

-- Backfill user_roles from profiles
INSERT INTO user_roles (user_id, role)
SELECT id, role::app_role FROM profiles
WHERE role IS NOT NULL
ON CONFLICT (user_id, role) DO NOTHING;

-- Add trigger to auto-populate user_roles on profile creation/update
CREATE OR REPLACE FUNCTION sync_user_roles()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO user_roles (user_id, role)
  VALUES (NEW.id, NEW.role)
  ON CONFLICT (user_id, role) DO UPDATE SET role = EXCLUDED.role;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER sync_user_roles_on_profile_insert
AFTER INSERT ON profiles
FOR EACH ROW
EXECUTE FUNCTION sync_user_roles();

CREATE TRIGGER sync_user_roles_on_profile_update
AFTER UPDATE OF role ON profiles
FOR EACH ROW
WHEN (OLD.role IS DISTINCT FROM NEW.role)
EXECUTE FUNCTION sync_user_roles();
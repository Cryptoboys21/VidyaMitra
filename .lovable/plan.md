

# Pratibimb Demo Readiness — Final Fixes

## Analysis Results

After tracing every code path, RLS policy, database trigger, and edge function, the core Pratibimb flow works end-to-end:

- Institute admin signup, login, and dashboard routing -- working
- Institute creation, classroom creation -- working (RLS: owner_user_id = auth.uid())
- Add teacher/student by email -- working (find-student-by-email + has_role checks)
- Teacher dashboard, homework creation -- working (RLS: teacher_id = auth.uid())
- Student homework view, submission -- working (RLS: is_classroom_student, student_id = auth.uid())
- AI grading via grade-homework edge function -- working (service role + Lovable AI)
- Teacher grade override -- working (UPDATE policy added in previous fix)
- Admin homework analytics -- working (institute owner SELECT policy)

## Issues Found

### Issue 1: Role Promotion Gap When Adding Teachers (HIGH)

**Scenario**: Admin adds a user who signed up as 'student' to a classroom as a teacher. That user still sees the Student Dashboard when they log in because:

- `handleInviteTeacher` inserts into `classroom_teachers` and `institute_members` -- but does NOT update `user_roles`
- Dashboard.tsx line 86 checks: `roleData?.some(r => r.role === 'teacher') || data.role === 'teacher'`
- If their `profiles.role` is 'student' and `user_roles` has no 'teacher' entry, they see Student Dashboard

**Why this matters for demo**: If the demo teacher account was initially created as a student (common mistake), they won't see TeacherDashboard even after being added.

**Fix**: Create a database trigger on `classroom_teachers` INSERT that automatically adds the 'teacher' role to `user_roles`. Same for `classroom_students` to ensure 'student' role exists.

```sql
-- Trigger function: auto-add teacher role when assigned to classroom
CREATE OR REPLACE FUNCTION public.auto_assign_teacher_role()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.user_roles (user_id, role)
  VALUES (NEW.teacher_id, 'teacher')
  ON CONFLICT (user_id, role) DO NOTHING;
  RETURN NEW;
END;
$$;

CREATE TRIGGER auto_teacher_role_on_assignment
  AFTER INSERT ON public.classroom_teachers
  FOR EACH ROW
  EXECUTE FUNCTION auto_assign_teacher_role();

-- Same for students
CREATE OR REPLACE FUNCTION public.auto_assign_student_role()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.user_roles (user_id, role)
  VALUES (NEW.student_id, 'student')
  ON CONFLICT (user_id, role) DO NOTHING;
  RETURN NEW;
END;
$$;

CREATE TRIGGER auto_student_role_on_enrollment
  AFTER INSERT ON public.classroom_students
  FOR EACH ROW
  EXECUTE FUNCTION auto_assign_student_role();
```

This is a SECURITY DEFINER function, so it bypasses the `user_roles` RLS policy (which correctly blocks client-side role manipulation with `qual: false`).

---

### Issue 2: Institute Data Double-Entry (MEDIUM)

**Scenario**: During signup, the admin fills in institute name, type, city, state, board affiliation. This data is stored in `auth.users.raw_user_meta_data` but the `InstituteDashboard` create form does NOT pre-fill from it — forcing the admin to type everything again.

**Fix**: In `InstituteDashboard.tsx`, pre-fill the `newInstitute` state from `profile` metadata when the create form is shown.

Change the initial state (around line 102-105):

```typescript
const [newInstitute, setNewInstitute] = useState({
  name: profile?.institute_name || "",
  institute_type: profile?.institute_type || "school",
  board_affiliation: profile?.board_affiliation || "",
  city: profile?.city || "",
  state: profile?.state || "",
  contact_email: profile?.contact_email || profile?.email || "",
});
```

However, the `handle_new_user` trigger does NOT extract `institute_name` or `institute_type` from `raw_user_meta_data` into the profiles table. So we also need to read from the auth user metadata directly. The simplest approach: fetch user metadata via `supabase.auth.getUser()` and pre-fill from `user.user_metadata`.

In `loadInstituteData`, after getting the user, extract metadata:

```typescript
const { data: { user } } = await supabase.auth.getUser();
if (!user) return;

// Pre-fill institute form from signup metadata
const meta = user.user_metadata || {};
setNewInstitute({
  name: meta.institute_name || "",
  institute_type: meta.institute_type || "school",
  board_affiliation: meta.board_affiliation || "",
  city: meta.city || "",
  state: meta.state || "",
  contact_email: meta.contact_phone ? profile?.email : profile?.email || "",
});
```

---

## What is NOT Broken (Verified Working)

| Component | Status | Verified By |
|---|---|---|
| Signup triggers (handle_new_user + sync_user_roles) | Working | Database trigger inspection confirms both exist and fire on INSERT |
| find-student-by-email for all 3 caller roles | Working | Code review: has_role checks pass for institute_admin, teacher, parent |
| grade-homework AI grading | Working | Auth fixed (getUser), service role bypass for DB writes, AI gateway call correct |
| Teacher grade override (UPDATE RLS) | Working | Policy confirmed in pg_policies query |
| Institute admin homework analytics tab | Working | Data loading verified via parallel queries with correct RLS |
| Student homework submission flow | Working | INSERT RLS: student_id = auth.uid() |
| Dashboard role routing | Working | Priority hierarchy: admin > institute_admin > reviewer > teacher > parent > student |

## Summary of Changes

| # | Severity | File | Fix |
|---|---|---|---|
| 1 | HIGH | Database migration | Add triggers on classroom_teachers and classroom_students to auto-assign roles in user_roles |
| 2 | MEDIUM | InstituteDashboard.tsx | Pre-fill institute creation form from user signup metadata |

No new files. No new dependencies. Only 1 migration + 1 component update.


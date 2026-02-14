

# Pratibimb Dashboard — Bug Fixes for 100% Working Functionality

## Issues Found Through Code Analysis

### CRITICAL BUG 1: `grade-homework` Edge Function Uses Non-Existent API Method
**File**: `supabase/functions/grade-homework/index.ts` (lines 42-47)

The function calls `anonClient.auth.getClaims(token)` — this method does NOT exist in the Supabase JS client library. It will throw a runtime error every time, meaning **AI grading is completely broken**.

**Fix**: Replace `getClaims()` with `getUser(token)` using the service role client (matching the auth pattern used by all other edge functions in this project, per memory `tech/edge-function-auth-pattern`).

Replace lines 34-47 with:
```typescript
const supabase = createClient(supabaseUrl, serviceRoleKey);
const { data: { user }, error: authError } = await supabase.auth.getUser(token);
if (authError || !user) {
  return new Response(JSON.stringify({ error: "Unauthorized" }), {
    status: 401,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}
```

Also remove the unused `anonClient` creation (lines 37-39).

---

### CRITICAL BUG 2: Teachers Cannot Override Grades (Missing RLS UPDATE Policy)
**Table**: `homework_submissions`

Teachers have only a `SELECT` policy on `homework_submissions`. When a teacher tries to save a grade override or remarks via `TeacherHomeworkTab.handleTeacherOverride()`, the UPDATE will be silently rejected by RLS.

**Fix**: Add an UPDATE policy for teachers:
```sql
CREATE POLICY "Teachers can update classroom submissions"
  ON public.homework_submissions
  FOR UPDATE
  TO authenticated
  USING (
    is_classroom_teacher(auth.uid(), (
      SELECT homework_assignments.classroom_id
      FROM homework_assignments
      WHERE homework_assignments.id = homework_submissions.homework_id
    ))
  )
  WITH CHECK (
    is_classroom_teacher(auth.uid(), (
      SELECT homework_assignments.classroom_id
      FROM homework_assignments
      WHERE homework_assignments.id = homework_submissions.homework_id
    ))
  );
```

---

### BUG 3: Institute Dashboard Shows Teacher/Student IDs Instead of Names
**File**: `src/components/dashboard/InstituteDashboard.tsx` (lines 571-582, 620-628)

The Teachers and Students tabs display raw UUIDs truncated to 8 characters (e.g., `a1b2c3d4...`) instead of actual names. This is because the component loads `classroom_teachers` and `classroom_students` records but never fetches the associated profiles.

**Fix**: After loading teachers and students, fetch their profiles from the `profiles` table (same pattern as `TeacherDashboard` lines 110-118). Then display `full_name` and `email` instead of truncated UUIDs.

---

### BUG 4: Institute Admin Cannot Use `find-student-by-email` for Adding Teachers
**File**: `supabase/functions/find-student-by-email/index.ts` (line 41)

The role check only allows `parent` and `institute_admin`. When an institute admin adds a **teacher** (who has the `teacher` role in `user_roles`), the lookup works because the caller is `institute_admin`. However, the function at line 71 validates that the found account must be a student if the caller is a parent — this is correct.

But there's a subtle issue: the function also needs to allow the `teacher` role as a caller, because teachers may need to look up student profiles to view their work. Currently teachers calling this function get a 403 error.

**Fix**: Add `teacher` to the allowed roles check:
```typescript
const [{ data: isParent }, { data: isInstituteAdmin }, { data: isTeacher }] = await Promise.all([
  serviceClient.rpc('has_role', { _user_id: user.id, _role: 'parent' }),
  serviceClient.rpc('has_role', { _user_id: user.id, _role: 'institute_admin' }),
  serviceClient.rpc('has_role', { _user_id: user.id, _role: 'teacher' }),
]);

if (!isParent && !isInstituteAdmin && !isTeacher) {
  return new Response(
    JSON.stringify({ error: 'Only parents, teachers, and institute admins can search for users' }),
    { status: 403, ... }
  );
}
```

**Note**: Currently no teacher-facing code actually calls this function, so this is a low-priority improvement. The existing institute admin flow works correctly.

---

### BUG 5: Institute Admin Overview Has No Homework Analytics
**File**: `src/components/dashboard/InstituteDashboard.tsx`

The Institute Admin dashboard has Overview, Classrooms, Teachers, Students tabs — but no visibility into homework assignments or AI grading activity across the institute. The admin created the system but can't see how it's being used.

**Fix**: Add a "Homework" tab to the Institute Dashboard showing:
- Total homework assignments created
- Total submissions received
- Submissions pending AI grading vs graded vs teacher-reviewed
- List of recent homework with submission counts

This uses existing RLS policies (institute owner has ALL on `homework_assignments` and SELECT on `homework_submissions`).

---

## Summary of Changes

| # | Severity | File | Issue | Fix |
|---|----------|------|-------|-----|
| 1 | CRITICAL | `grade-homework/index.ts` | `getClaims()` doesn't exist — AI grading completely broken | Replace with `getUser(token)` |
| 2 | CRITICAL | DB Migration | Teachers can't save grade overrides — UPDATE denied by RLS | Add UPDATE policy for teachers on `homework_submissions` |
| 3 | HIGH | `InstituteDashboard.tsx` | Shows UUIDs instead of teacher/student names | Fetch profiles and display names |
| 4 | LOW | `find-student-by-email/index.ts` | Teachers can't call this function | Add teacher role to allowed callers |
| 5 | MEDIUM | `InstituteDashboard.tsx` | No homework visibility for institute admin | Add Homework tab |

### Files Modified
- `supabase/functions/grade-homework/index.ts` — fix auth pattern
- `supabase/functions/find-student-by-email/index.ts` — add teacher role
- `src/components/dashboard/InstituteDashboard.tsx` — fetch profiles for names + add homework tab
- 1 database migration — add teacher UPDATE policy on `homework_submissions`

### No new files or dependencies needed


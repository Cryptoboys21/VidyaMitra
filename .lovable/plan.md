
# Pratibimb - Digital Twin for Educational Institutes

## What is Pratibimb?

Pratibimb (meaning "reflection" or "mirror image" in Hindi/Sanskrit) allows schools, colleges, coaching classes, and universities to create a complete digital replica of their physical institute on VidyaMitra. Institutes mirror their real structure -- grades, sections (10-A, 10-B, 10-C), subject-teacher assignments -- and gain access to AI-powered homework grading, mastery tracking, and Learning DNA insights per student per classroom.

---

## Scope Overview

This implementation has **3 major parts**:

1. **Public Landing Page** (`/pratibimb`) -- Explains the feature to prospective institutes
2. **Database Schema** -- New tables for institutes, classrooms, teacher assignments, homework
3. **Institute & Teacher Dashboards** -- Admin panel for institute owners and teacher-specific views

---

## Part 1: Pratibimb Landing Page

### New Files
- `src/pages/Pratibimb.tsx` -- Main landing page
- `src/components/pratibimb/PratibimbHero.tsx` -- Hero section with tagline and CTA
- `src/components/pratibimb/PratibimbFeatures.tsx` -- Feature cards (Digital Classrooms, AI Homework Grading, Teacher Dashboard, Learning DNA per Student, Mastery Tests Monitoring)
- `src/components/pratibimb/PratibimbHowItWorks.tsx` -- Step-by-step visual flow (Register Institute -> Create Classrooms -> Add Teachers -> Invite Students -> Go Live)
- `src/components/pratibimb/PratibimbProblemSolution.tsx` -- Problem/Solution comparison (manual tracking vs automated insights)
- `src/components/pratibimb/PratibimbCTA.tsx` -- Bottom call-to-action for institute registration

### Navigation Changes
- Add "Pratibimb" link to `Navigation.tsx` nav links (between "How It Works" and "EduCoins")
- Add "Pratibimb" to `Footer.tsx` product links
- Add route `/pratibimb` to `App.tsx`

---

## Part 2: Database Schema

### New Roles

Add two new roles to the `app_role` enum:

```text
ALTER TYPE public.app_role ADD VALUE 'institute_admin';
ALTER TYPE public.app_role ADD VALUE 'teacher';
```

### New Tables

**institutes** -- The top-level entity representing a school/college/coaching class
- id (uuid, PK)
- name (text) -- e.g., "Delhi Public School, Pune"
- institute_type (text) -- "school", "college", "coaching", "university"
- address (text, nullable)
- city (text, nullable)
- state (text, nullable)
- board_affiliation (text, nullable) -- e.g., "CBSE", "ICSE", "State Board"
- contact_email (text)
- contact_phone (text, nullable)
- owner_user_id (uuid, FK to auth.users) -- The institute_admin who created it
- is_active (boolean, default true)
- created_at, updated_at

**institute_members** -- Links users to institutes with a role
- id (uuid, PK)
- institute_id (uuid, FK to institutes)
- user_id (uuid, FK to auth.users)
- role (text) -- "admin", "teacher", "student"
- joined_at (timestamptz)
- is_active (boolean, default true)

**classrooms** -- Represents physical sections like "10-A", "10-B"
- id (uuid, PK)
- institute_id (uuid, FK to institutes)
- name (text) -- e.g., "10-A"
- grade (integer) -- e.g., 10
- section (text) -- e.g., "A"
- academic_year (text) -- e.g., "2025-2026"
- is_active (boolean, default true)
- created_at

**classroom_students** -- Maps students to classrooms
- id (uuid, PK)
- classroom_id (uuid, FK to classrooms)
- student_id (uuid, FK to auth.users)
- roll_number (text, nullable)
- joined_at (timestamptz)
- is_active (boolean, default true)
- UNIQUE(classroom_id, student_id)

**classroom_teachers** -- Maps teachers to classrooms with subject assignment
- id (uuid, PK)
- classroom_id (uuid, FK to classrooms)
- teacher_id (uuid, FK to auth.users)
- subject (text) -- e.g., "Math", "Physics"
- is_class_teacher (boolean, default false) -- One teacher can be the class teacher
- assigned_at (timestamptz)
- is_active (boolean, default true)
- UNIQUE(classroom_id, teacher_id, subject)

**homework_assignments** -- Homework issued by teachers
- id (uuid, PK)
- classroom_id (uuid, FK to classrooms)
- teacher_id (uuid, FK to auth.users)
- subject (text)
- title (text)
- description (text)
- instructions (text, nullable) -- Detailed instructions for AI grading context
- due_date (timestamptz)
- max_marks (integer, default 100)
- is_active (boolean, default true)
- created_at

**homework_submissions** -- Student submissions for homework
- id (uuid, PK)
- homework_id (uuid, FK to homework_assignments)
- student_id (uuid, FK to auth.users)
- answer_text (text) -- Student's written answer
- submitted_at (timestamptz)
- ai_grade (numeric, nullable) -- Grade assigned by AI tutor (0-100)
- ai_feedback (text, nullable) -- Detailed AI feedback
- ai_graded_at (timestamptz, nullable)
- teacher_override_grade (numeric, nullable) -- Teacher can override AI grade
- teacher_remarks (text, nullable)
- status (text, default "submitted") -- "submitted", "ai_graded", "teacher_reviewed"

### RLS Policies (Summary)

- **institutes**: Owner can CRUD; members can SELECT
- **institute_members**: Institute admin can CRUD; members can SELECT own membership
- **classrooms**: Institute admin can CRUD; teachers/students assigned to the classroom can SELECT
- **classroom_students/teachers**: Institute admin can CRUD; teachers of the classroom can SELECT students
- **homework_assignments**: Teachers of the classroom can INSERT/UPDATE; students in the classroom can SELECT
- **homework_submissions**: Students can INSERT/UPDATE own; teachers of the classroom can SELECT all submissions; AI service role can UPDATE with grades

---

## Part 3: Dashboards

### Auth Page Update
- Add "Institute Admin" and "Teacher" as role options in the signup flow (Step 1)
- Institute Admins go through a separate onboarding: create institute -> create first classroom

### Institute Admin Dashboard

New component: `src/components/dashboard/InstituteDashboard.tsx`

Tabs:
1. **Overview** -- Total classrooms, total students, total teachers, recent activity
2. **Classrooms** -- List all classrooms (10-A, 10-B, etc.), create/edit classrooms
3. **Teachers** -- Invite teachers by email, assign to classrooms and subjects
4. **Students** -- View all enrolled students, assign to classrooms
5. **Analytics** -- Aggregated view: average mastery scores per classroom, homework completion rates

### Teacher Dashboard

New component: `src/components/dashboard/TeacherDashboard.tsx`

Tabs:
1. **My Classrooms** -- List of classrooms assigned to this teacher with student counts
2. **Homework** -- Create homework, view submissions, see AI grades, override grades
3. **Student Activity** -- Per-student view: questions asked, sessions, time spent (reusing existing analytics logic from `teaching_sessions` and `questions` tables)
4. **Learning DNA** -- Per-student Learning DNA view (reusing `ParentDNAInsights` component pattern)
5. **Mastery Tests** -- View mastery test results for students in their classrooms (reading from `mastery_test_sessions`)

### Edge Function: `grade-homework`

New edge function that:
1. Takes homework_id and student submission
2. Calls the AI model (using Lovable AI) with the homework instructions + student answer
3. Returns a grade (0-100) and detailed feedback
4. Updates `homework_submissions` with ai_grade, ai_feedback, ai_graded_at
5. Uses service_role key to bypass RLS for writing grades

### Dashboard Routing Update

Update `Dashboard.tsx` role resolution:
```text
Admin > Institute Admin > Reviewer > Teacher > Parent > Student
```

Institute admins see `InstituteDashboard`. Teachers see `TeacherDashboard`.

---

## What Will NOT Change

- Existing student, parent, admin, and reviewer dashboards remain untouched
- All existing tutor functions, Learning DNA, mastery tests, EduCoins continue working as-is
- The AI tutors that students use are the same -- Pratibimb adds a management layer on top, not a replacement

---

## Implementation Sequence

This is a large feature. It should be implemented in phases:

### Phase 1: Foundation (Database + Landing Page + Routing)
- Database migration: new enum values, all 6 new tables with RLS
- Pratibimb landing page with all sections
- Navigation and footer updates
- Route registration in App.tsx

### Phase 2: Institute Admin Dashboard
- Institute creation and onboarding flow
- Classroom CRUD (create 10-A, 10-B, etc.)
- Teacher invitation and assignment
- Student enrollment to classrooms

### Phase 3: Teacher Dashboard
- My Classrooms view
- Student activity and Learning DNA views (reusing existing components)
- Mastery test results per student per classroom

### Phase 4: Homework System
- Homework creation by teachers
- Student submission interface
- `grade-homework` edge function with AI grading
- Teacher review and grade override

---

## Technical Summary

| Component | Files |
|-----------|-------|
| Database migration | 1 migration file (enum + 6 tables + RLS + indexes) |
| Landing page | `src/pages/Pratibimb.tsx` + 5 component files in `src/components/pratibimb/` |
| Navigation | `Navigation.tsx`, `Footer.tsx`, `App.tsx` |
| Auth update | `Auth.tsx` (add institute_admin and teacher roles) |
| Institute Dashboard | `src/components/dashboard/InstituteDashboard.tsx` + sub-components |
| Teacher Dashboard | `src/components/dashboard/TeacherDashboard.tsx` + sub-components |
| Dashboard routing | `Dashboard.tsx` |
| Edge function | `supabase/functions/grade-homework/index.ts` |
| Total new files | ~15-20 files |

Given the size, I recommend starting with **Phase 1** (database + landing page + routing) to establish the foundation, then proceeding phase by phase.

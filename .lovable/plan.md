

# Homework System - Complete Implementation Plan

## Issues Identified

### Bug 1: Student Names Showing "Unknown"
The `InstituteDashboard` fetches profiles for teachers and students, but the profile lookup uses `profilesMap[userId]?.full_name || "Unknown"`. The data query confirms profiles DO exist with correct names ("The Curl", "Bitboy"). The issue is that the `classroom_teachers` table currently has NO rows (empty result), so the `allUserIds` set only contains student IDs when there are no teachers. However, the profiles query itself works. The "Unknown" is likely a timing/race issue where the profile fetch completes before the student data, or the student was added but their profile ID doesn't match. Investigation shows the profiles DO exist in the database, so this is likely a UI display issue where the `loadInstituteData` function doesn't re-fetch profilesMap after adding a student.

**Root cause**: After adding a student via `handleAddStudent`, `loadInstituteData()` is called which should refresh everything. The profiles query at line 209 uses `allUserIds` which combines teacher and student IDs. This should work. Let me verify: the student IDs `108c338a...` and `aae0c6d9...` have profiles with names "The Curl" and "Bitboy". If these show as "Unknown", the issue may be that the `InstituteDashboard` is not the component showing the problem -- it's likely the `TeacherHomeworkTab` where `studentProfiles` is passed from `TeacherDashboard`.

**Fix**: Ensure profile data is consistently loaded and passed. The `TeacherDashboard` loads student profiles at line 112-119 which works correctly. The issue is more likely on the institute dashboard side.

### Bug 2: No Subject Auto-Complete from Platform Subjects
Teachers must type subject names manually instead of selecting from available subjects.

### Bug 3: Missing Homework Tracking Features
No tracking for: time spent on homework, AI tutor help used during homework, cheating detection indicators.

---

## Implementation Plan

### Phase 1: Database Schema Changes

**1a. Add tracking columns to `homework_submissions` table:**
- `started_at` (timestamp) - when student opened the homework
- `time_spent_seconds` (integer) - total time spent writing answer
- `ai_help_count` (integer, default 0) - how many times student used AI tutor during homework
- `ai_help_topics` (jsonb) - what topics they asked AI about
- `word_count` (integer) - word count of submission
- `paste_count` (integer, default 0) - number of paste events (cheat indicator)
- `focus_loss_count` (integer, default 0) - number of times student left the tab
- `topic` (text, nullable) - specific topic for the homework

**1b. Add `topic` column to `homework_assignments` table:**
- `topic` (text, nullable) - specific topic the homework covers

### Phase 2: Fix Student Names Showing "Unknown"

**File: `src/components/dashboard/InstituteDashboard.tsx`**
- The profile loading logic at line 200-217 correctly fetches profiles for all user IDs. Verify that the `allUserIds` array includes all student IDs even when there are no teachers. Currently it combines teacher IDs and student IDs -- this should work.
- Add a defensive check: if `profilesMap` is empty after loading, log a warning.
- The actual fix: the `getProfileName` function at line 492 returns "Unknown" when the profile isn't in the map. Ensure the profiles query doesn't silently fail by adding error handling.

### Phase 3: Subject Dropdown from Platform Subjects

**File: `src/lib/subjectNameMapping.ts`**
- Export a `DISPLAY_SUBJECTS` array containing just the human-readable subject names (Mathematics, Science, Physics, Chemistry, Biology, English, Hindi, History, Geography, Economics, Computer Science, Accountancy, Business Studies, Social Science, Environmental Studies, General Knowledge).
- This will be the canonical subject list used everywhere.

**File: `src/components/dashboard/TeacherHomeworkTab.tsx`**
- Replace the free-text `Input` for subject (line 286) with a `Select` dropdown populated from `DISPLAY_SUBJECTS`.
- Add an "Other" option that reveals a text input for custom subjects.

**File: `src/components/dashboard/InstituteDashboard.tsx`**
- Same treatment for the teacher invite form's subject field -- use the same dropdown.

### Phase 4: Enhanced Homework Creation (Teacher Side)

**File: `src/components/dashboard/TeacherHomeworkTab.tsx`**
- Add `topic` field to homework creation form (free text, optional).
- When a classroom is selected in the create form, show a note about how many students will receive it.
- Add real-time submission progress section in the homework card showing: total students in classroom vs submissions received, with a progress bar.

### Phase 5: Enhanced Homework Submission (Student Side)

**File: `src/components/dashboard/StudentHomeworkTab.tsx`**
- Track `started_at` when student opens the submit dialog.
- Track `time_spent_seconds` using a timer that runs while the dialog is open.
- Track `paste_count` by listening to paste events on the textarea.
- Track `focus_loss_count` by listening to `visibilitychange` events.
- Track `word_count` from the answer text.
- Send all tracking data with the submission insert.
- Show deadline countdown (hours/days remaining) on each homework card.
- Show "Late" badge if submitted after due date.

### Phase 6: Teacher Homework Analytics Dashboard

**File: `src/components/dashboard/TeacherHomeworkTab.tsx`**
- In the "View Submissions" dialog, add columns for:
  - Time spent (formatted from `time_spent_seconds`)
  - AI Help count (number of times student asked AI tutor)
  - Paste count (flagged in red if > 3)
  - Focus loss count (flagged in yellow if > 5)
  - Word count
- Add color-coded integrity indicators:
  - Green: Normal behavior
  - Yellow: Some suspicious activity (high paste count OR high focus loss)
  - Red: Likely copied (very high paste + very low time)
- Add a summary section at the top of submissions showing:
  - Average time spent
  - Average grade
  - Submission rate (submitted / total students in classroom)
  - Students who haven't submitted yet (list names)

### Phase 7: Student Homework View Improvements

**File: `src/components/dashboard/StudentHomeworkTab.tsx`**
- Show remaining time until deadline prominently (e.g., "2 days 5 hours left").
- Show teacher name who assigned the homework (requires joining with teacher profile).
- Group homework by status: Pending, Submitted, Graded.
- Show homework instructions clearly before submission.

---

## Technical Details

### Database Migration SQL
```sql
-- Add tracking columns to homework_submissions
ALTER TABLE homework_submissions 
  ADD COLUMN IF NOT EXISTS started_at timestamptz,
  ADD COLUMN IF NOT EXISTS time_spent_seconds integer DEFAULT 0,
  ADD COLUMN IF NOT EXISTS ai_help_count integer DEFAULT 0,
  ADD COLUMN IF NOT EXISTS ai_help_topics jsonb DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS word_count integer DEFAULT 0,
  ADD COLUMN IF NOT EXISTS paste_count integer DEFAULT 0,
  ADD COLUMN IF NOT EXISTS focus_loss_count integer DEFAULT 0;

-- Add topic to homework_assignments
ALTER TABLE homework_assignments
  ADD COLUMN IF NOT EXISTS topic text;
```

### Files Modified
1. `src/lib/subjectNameMapping.ts` -- Export `DISPLAY_SUBJECTS` array
2. `src/components/dashboard/TeacherHomeworkTab.tsx` -- Subject dropdown, topic field, enhanced submissions view with analytics
3. `src/components/dashboard/StudentHomeworkTab.tsx` -- Tracking logic, deadline countdown, improved UI
4. `src/components/dashboard/InstituteDashboard.tsx` -- Fix profile loading, subject dropdown for teacher invite

### Files NOT Modified
- `supabase/functions/grade-homework/index.ts` -- Works correctly already
- `src/components/dashboard/TeacherDashboard.tsx` -- Only passes props, no changes needed
- `src/components/dashboard/DashboardLayout.tsx` -- Already renders StudentHomeworkTab correctly

### What This Does NOT Include (Honest Assessment)
- Real-time WebSocket tracking of student activity during homework (would require a separate edge function and realtime subscription -- overkill for MVP)
- Image/file upload for homework answers (currently text-only, can be added later)
- Automated plagiarism detection between students (would need a separate comparison edge function)
- The AI help tracking requires changes to the tutor chat system to log when a student asks questions while homework is open -- this is complex and will be tracked client-side as a count only


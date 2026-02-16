

# Homework System Enhancement - Complete Plan

## Overview

This plan adds 5 major features to the existing homework system:

1. A dedicated homework solving workspace where students complete homework inside the platform with AI tutor assistance
2. Paper-based homework upload and AI grading via image analysis
3. Teacher homework assignment mode selection (online vs. paper)
4. Institute admin classroom-level homework analytics dashboard
5. AI grading for both online and paper submissions

---

## Phase 1: Database Schema Changes

### 1a. New columns on `homework_assignments`
- `submission_mode` (text, default 'online') -- 'online' or 'paper' -- lets teacher choose
- `allow_ai_tutor` (boolean, default true) -- whether students can use the AI tutor during this homework

### 1b. New columns on `homework_submissions`
- `submission_type` (text, default 'online') -- 'online' or 'paper_upload'
- `paper_image_urls` (jsonb, default '[]') -- array of storage URLs for uploaded paper photos
- Make `answer_text` nullable (currently NOT NULL) so paper uploads don't need text

### 1c. New storage bucket
- `homework-papers` -- private bucket for uploaded paper homework images
- RLS policies: students can upload to their own folder, teachers can read their classroom submissions

---

## Phase 2: Teacher Homework Creation Enhancement

### File: `src/components/dashboard/TeacherHomeworkTab.tsx`
- Add "Submission Mode" toggle in the create homework form: "Online (on platform)" or "Paper (upload photo)"
- Add "Allow AI Tutor Help" checkbox (default checked)
- When "Paper" mode is selected, show a note explaining students will photograph and upload their paper work
- These settings are saved to `homework_assignments.submission_mode` and `homework_assignments.allow_ai_tutor`

---

## Phase 3: Student Homework Solving Workspace

### New File: `src/components/dashboard/HomeworkSolvingWorkspace.tsx`
This is the core new component -- a dedicated full-width workspace for solving homework online.

**Layout:**
- Left panel (60%): Answer writing area with the homework question, instructions, and a large textarea
- Right panel (40%): Embedded AI Tutor chat (reuses existing TutorChat component) linked to the homework subject/topic
- Top bar: Timer, word count, deadline countdown, homework title

**Functionality:**
- Opens when student clicks "Start Homework" on a pending homework card
- Timer starts automatically and tracks `time_spent_seconds`
- Paste events tracked (`paste_count`)
- Tab visibility changes tracked (`focus_loss_count`)
- AI tutor interactions counted (`ai_help_count`) -- each message sent to tutor increments this
- DNA tracking is active through the existing tutor integration
- Auto-save draft every 30 seconds to localStorage
- Submit button sends all tracking data with the answer

**AI Tutor Integration:**
- The right panel loads the TutorChat component with the homework's subject pre-selected
- Each question the student asks to the tutor increments `ai_help_count` in the submission
- The tutor is aware this is a homework session and provides guidance without giving direct answers (system prompt modification)

### File: `src/components/dashboard/StudentHomeworkTab.tsx` (Modified)
- For "online" homework: Replace the simple submit dialog with a button that opens the HomeworkSolvingWorkspace
- For "paper" homework: Show an upload interface where students can photograph and upload paper images
- Group by status: Pending, In Progress (draft saved), Submitted, Graded

---

## Phase 4: Paper Homework Upload & AI Grading

### New File: `src/components/dashboard/PaperHomeworkUpload.tsx`
- Camera capture or file upload for paper homework photos (up to 5 images)
- Preview uploaded images before submitting
- Uploads go to `homework-papers/{student_id}/{homework_id}/` in storage
- On submit, creates a `homework_submissions` record with `submission_type: 'paper_upload'` and `paper_image_urls` array

### Modified Edge Function: `supabase/functions/grade-homework/index.ts`
- Detect `submission_type` from the submission record
- For 'online': Grade using existing text-based logic (unchanged)
- For 'paper_upload': 
  - Fetch images from storage using signed URLs
  - Send images to Gemini 3 Flash (vision-capable) with the homework details
  - AI reads the handwritten/printed paper and grades it
  - Returns grade + feedback same as text submissions
- Use the existing `processImageForVision` utility from `_shared/imageProcessing.ts` for image handling

---

## Phase 5: Institute Admin Classroom Analytics

### File: `src/components/dashboard/InstituteDashboard.tsx` (Modified)
Enhance the existing "Homework" tab with a classroom-level drill-down analytics view:

**Classroom-Level View:**
- Grid of classroom cards showing: total homework assigned, submission rate %, average grade, students falling behind
- Color-coded performance indicators (green/yellow/red) per classroom
- Click a classroom to drill into per-homework details

**Per-Classroom Drill-Down:**
- List of all homework for that classroom
- Per homework: submission count, average grade, average time spent, integrity flags
- Per student within a homework: individual grade, time, integrity status
- Highlight students who haven't submitted (with names)
- "Falling Behind" indicator: classrooms where average grade < 50% or submission rate < 60%

**Summary Metrics (top of tab):**
- Completion rate across all classrooms
- Average grade across all classrooms  
- Number of flagged submissions (integrity issues)
- Classrooms falling behind count

---

## Technical Details

### Database Migration SQL
```sql
-- Add submission mode to assignments
ALTER TABLE homework_assignments
  ADD COLUMN IF NOT EXISTS submission_mode text NOT NULL DEFAULT 'online',
  ADD COLUMN IF NOT EXISTS allow_ai_tutor boolean NOT NULL DEFAULT true;

-- Add paper upload support to submissions
ALTER TABLE homework_submissions
  ADD COLUMN IF NOT EXISTS submission_type text NOT NULL DEFAULT 'online',
  ADD COLUMN IF NOT EXISTS paper_image_urls jsonb DEFAULT '[]'::jsonb;

-- Make answer_text nullable for paper uploads
ALTER TABLE homework_submissions
  ALTER COLUMN answer_text DROP NOT NULL;

-- Create storage bucket for paper homework
INSERT INTO storage.buckets (id, name, public)
VALUES ('homework-papers', 'homework-papers', false)
ON CONFLICT (id) DO NOTHING;

-- RLS: Students can upload to their own folder
CREATE POLICY "Students upload own homework papers"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'homework-papers' AND
    (storage.foldername(name))[1] = auth.uid()::text
  );

-- RLS: Students can view their own papers
CREATE POLICY "Students view own homework papers"
  ON storage.objects FOR SELECT TO authenticated
  USING (
    bucket_id = 'homework-papers' AND
    (storage.foldername(name))[1] = auth.uid()::text
  );

-- RLS: Teachers and admins can view all homework papers
CREATE POLICY "Teachers view homework papers"
  ON storage.objects FOR SELECT TO authenticated
  USING (
    bucket_id = 'homework-papers' AND
    (
      public.has_role(auth.uid(), 'teacher') OR
      public.has_role(auth.uid(), 'admin') OR
      public.has_role(auth.uid(), 'institute_admin')
    )
  );
```

### Files Created
1. `src/components/dashboard/HomeworkSolvingWorkspace.tsx` -- Full-screen homework solving environment with embedded AI tutor
2. `src/components/dashboard/PaperHomeworkUpload.tsx` -- Camera/file upload for paper homework

### Files Modified
1. `src/components/dashboard/TeacherHomeworkTab.tsx` -- Add submission mode and AI tutor toggle to create form
2. `src/components/dashboard/StudentHomeworkTab.tsx` -- Route to workspace or paper upload based on mode; add "In Progress" state
3. `src/components/dashboard/InstituteDashboard.tsx` -- Classroom-level homework analytics with drill-down
4. `supabase/functions/grade-homework/index.ts` -- Add vision-based grading for paper uploads using Gemini
5. `src/integrations/supabase/types.ts` -- Auto-updated after migration

### Edge Function Changes (grade-homework)
The function will check `submission.submission_type`:
- If 'online': use existing text prompt (no changes)
- If 'paper_upload': 
  - Fetch each image from `homework-papers` bucket via signed URL
  - Convert to base64 using existing `processImageForVision` helper
  - Send multimodal prompt to Gemini with images + homework context
  - Parse grade/feedback from response

### What This Does NOT Include
- Real-time WebSocket live-tracking of student activity (would need separate infrastructure)
- Plagiarism detection between students (requires separate comparison engine)
- OCR text extraction from paper uploads (Gemini handles this natively via vision)
- Video recording of students during homework (privacy concerns, out of scope)


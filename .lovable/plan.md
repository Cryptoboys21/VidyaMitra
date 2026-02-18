
# Homework System Enhancement - AI-Generated Questions & Full Solving Dashboard

## Problem Summary

The current homework solving workspace (`HomeworkSolvingWorkspace.tsx`) only shows the teacher's description text and a blank textarea. There are no actual questions for students to solve. Teachers must manually type everything (title, description, topic) without access to chapters/topics from the reference textbook database. There is no AI-powered homework generation.

## What Needs to Change

### 1. Database: Add `homework_questions` column to `homework_assignments`

Currently `homework_assignments` has `description` and `instructions` but no structured questions. We need a `questions` JSONB column to store AI-generated or teacher-written questions.

**Structure:**
```json
[
  { "id": "q1", "question_text": "Solve: 2x + 3 = 7", "marks": 5, "type": "short_answer" },
  { "id": "q2", "question_text": "Explain the concept of...", "marks": 10, "type": "long_answer" },
  { "id": "q3", "question_text": "Which of the following...", "marks": 2, "type": "mcq", "options": ["A", "B", "C", "D"], "correct_answer": "B" }
]
```

Also add `chapter_name` and `reference_id` columns so we know which textbook chapter the homework is from.

### 2. New Edge Function: `generate-homework`

A new backend function that takes subject, chapter, topic, grade level, question count, and difficulty -- then calls Lovable AI (Gemini) to generate structured homework questions.

- Uses tool calling to return structured JSON (array of questions with id, text, marks, type)
- Supports question types: short_answer, long_answer, mcq, true_false, fill_in_blank
- Teacher can specify number of questions and difficulty level
- Returns questions that the teacher can review/edit before assigning

### 3. Teacher Homework Creation - Complete Overhaul

**Replace the current simple form with a 3-step creation flow:**

**Step 1: Select Subject & Chapter**
- When teacher selects a subject, fetch matching published references from `curriculum_textbook_references`
- Show chapters from the selected reference as a dropdown
- Show topics within the selected chapter (if available)

**Step 2: Generate or Write Questions**
Two modes:
- **AI Generate**: Teacher clicks "Generate with AI" -- calls the new `generate-homework` edge function. Questions appear in an editable list. Teacher can add/remove/edit individual questions.
- **Manual Write**: Teacher writes questions manually in a structured form (question text + marks + type)
- **AI Tutor Assist**: An embedded AI tutor chat (using the subject's tutor function e.g. `tutor-math`) where teachers can discuss and refine homework questions conversationally. When the tutor suggests questions, teacher clicks "Use These Questions" to populate the form.

**Step 3: Review & Assign**
- Preview all questions with total marks calculated
- Set due date, submission mode, AI tutor toggle
- Assign to classroom

### 4. Student Homework Solving Workspace - Complete Overhaul

**Replace the blank textarea with a structured question-by-question interface:**

- Display each question from `homework_assignments.questions` individually
- For MCQ: radio buttons for options
- For short_answer/fill_in_blank: single-line input
- For long_answer: textarea with word count
- For true_false: two radio buttons
- Navigation between questions (Previous/Next)
- Progress indicator showing answered/total questions
- All existing tracking (timer, paste count, focus loss, AI help) remains
- AI Tutor panel remains on the right side
- Auto-save answers to localStorage draft
- On submit: concatenate all answers into a structured JSON stored in `answer_text` (as JSON string) along with all tracking metrics
- MCQ questions get auto-graded on the client side for immediate feedback

### 5. Update `grade-homework` Edge Function

- Detect if `answer_text` is JSON (structured answers) vs plain text
- If structured: grade each question individually, return per-question feedback
- Total grade = sum of individual question grades
- Store per-question grades in `ai_feedback` as structured JSON

### 6. Update Student Feedback View

- If structured answers exist, show per-question grade and feedback
- Show which questions were correct/incorrect for MCQs

## Technical Details

### Database Migration
```sql
ALTER TABLE homework_assignments
  ADD COLUMN IF NOT EXISTS questions jsonb DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS chapter_name text,
  ADD COLUMN IF NOT EXISTS reference_id uuid REFERENCES curriculum_textbook_references(id);
```

### New Edge Function: `supabase/functions/generate-homework/index.ts`
- Accepts: subject, chapter, topic, grade_level, num_questions, difficulty, question_types
- Uses LOVABLE_API_KEY with Gemini to generate questions
- Uses tool calling for structured output
- Returns: array of question objects

### Files Modified
1. `src/components/dashboard/TeacherHomeworkTab.tsx` -- Complete overhaul of create dialog with 3-step flow, chapter/topic selection from references, AI generation, and embedded tutor chat
2. `src/components/dashboard/HomeworkSolvingWorkspace.tsx` -- Replace blank textarea with structured question-by-question interface with MCQ/short/long answer support
3. `src/components/dashboard/StudentHomeworkTab.tsx` -- Update feedback dialog to show per-question results
4. `supabase/functions/grade-homework/index.ts` -- Support structured question-based grading
5. `src/integrations/supabase/types.ts` -- Auto-updated after migration

### Files Created
1. `supabase/functions/generate-homework/index.ts` -- AI homework question generator

### How Teacher-AI Tutor Interaction Works
- The create homework dialog includes an "Ask AI Tutor" button that opens TutorChat embedded in the dialog
- Teacher converses with the subject-specific tutor (e.g., `tutor-math`)
- The tutor's `ai_tutor_function` is read from `curriculum_textbook_references`
- Teacher can copy suggested questions from the chat into the homework form
- This reuses the existing TutorChat component with a special `onMessageSent` callback

### How Chapter/Topic Selection Works
- Teacher selects subject from DISPLAY_SUBJECTS dropdown
- System queries `curriculum_textbook_references` filtered by subject + institute's grade/board
- Shows matching textbook(s) with their chapters
- Teacher picks a chapter, and optionally a topic
- This data feeds into the AI generation prompt for contextually relevant questions

### What This Does NOT Include
- Real-time collaborative editing of homework between teachers
- Question bank/library for reusing past questions (can be added later)
- Student-to-student answer comparison (plagiarism detection)



# Three Features: Real-Time Collaborative Homework Editing, Question Bank, and Plagiarism Detection

## Overview

This plan implements three independent features that enhance the homework system:

1. **Real-time collaborative homework editing** between teachers -- multiple teachers can work on the same homework assignment simultaneously, seeing each other's edits live
2. **Question bank/library** -- teachers can save homework questions for future reuse, search, and filter past questions by subject/chapter/type
3. **Student-to-student answer comparison (plagiarism detection)** -- AI-powered similarity detection between student submissions within the same homework

---

## Feature 1: Real-Time Collaborative Homework Editing

### What It Does
- When a teacher opens the "Create Homework" dialog, other teachers in the same classroom can join the session
- All teachers see the same question list updating in real time
- A "collaborator" indicator shows who is currently editing
- Changes are synced through the database using Supabase Realtime

### How It Works
Instead of complex operational transforms (like Google Docs), we use a practical approach:
- A new `homework_drafts` table stores in-progress homework with a JSONB `questions` column
- When a teacher starts creating homework, a draft record is created
- Other teachers for the same classroom can see the draft and join it
- All edits (add/remove/edit questions) update the draft row
- Supabase Realtime subscription pushes changes to all connected teachers
- The "creator" teacher has final authority to publish (assign) the homework

### Database Changes
- New table: `homework_drafts` with columns: `id`, `classroom_id`, `created_by`, `subject`, `chapter_name`, `reference_id`, `questions` (jsonb), `collaborators` (jsonb -- array of user IDs currently editing), `title`, `description`, `status` (draft/published), `created_at`, `updated_at`
- Enable Realtime on `homework_drafts`
- RLS: teachers of the classroom can read/write; institute owners can read

### Frontend Changes
- **TeacherHomeworkTab.tsx**: Add "Active Drafts" section showing drafts from other teachers in the same classrooms. Teachers can click "Join" to open the draft in the create dialog
- New state: `draftId` -- if set, the create dialog syncs with the draft row via Realtime
- When a teacher adds/removes/edits a question, it writes to the draft row (not just local state)
- A small avatar bar at the top of the dialog shows who is currently editing
- On "Assign", the draft is published and the `homework_assignments` row is created from the draft data

---

## Feature 2: Question Bank / Library

### What It Does
- Teachers can save individual questions or entire homework question sets to a personal/institute-level library
- When creating new homework, teachers can browse the library and pick questions to include
- Questions can be searched by subject, chapter, type, and keyword
- Reusing questions saves time and ensures consistency across homework assignments

### Database Changes
- New table: `homework_question_bank` with columns:
  - `id` (uuid, primary key)
  - `teacher_id` (uuid, references auth.users -- who created it)
  - `institute_id` (uuid, nullable, references institutes -- for shared bank)
  - `subject` (text)
  - `chapter_name` (text, nullable)
  - `topic` (text, nullable)
  - `question_text` (text)
  - `marks` (integer)
  - `type` (text -- short_answer, long_answer, mcq, true_false, fill_in_blank)
  - `options` (jsonb, nullable -- for MCQ)
  - `correct_answer` (text, nullable)
  - `difficulty` (text -- easy, medium, hard)
  - `times_used` (integer, default 0)
  - `tags` (text[], nullable)
  - `created_at` (timestamptz)
- RLS policies:
  - Teachers can manage their own questions
  - Teachers in the same institute can view institute-level questions
  - Institute owners can manage all institute questions

### Frontend Changes
- **TeacherHomeworkTab.tsx**: 
  - Step 2 of the create flow gets a third mode tab: "From Library"
  - Library browser shows a searchable/filterable list of saved questions with checkboxes
  - Selected questions get added to the current homework's question list
  - A "Save to Library" button on each question in the review list (Step 3)
  - A "Save All to Library" button that saves the entire homework's question set
  - After a homework is assigned, a prompt asks "Save these questions to your library?"

---

## Feature 3: Student-to-Student Plagiarism Detection

### What It Does
- After all (or most) submissions for a homework are in, the teacher can run a "Check Plagiarism" action
- The system compares each student's answers against all other students' answers for the same homework
- For text answers: AI analyzes similarity using the Gemini model
- Results show pairs of students with high similarity scores, with highlighted matching sections
- Teachers see a plagiarism report per homework with flagged pairs

### Database Changes
- New table: `homework_plagiarism_checks` with columns:
  - `id` (uuid, primary key)
  - `homework_id` (uuid, references homework_assignments)
  - `initiated_by` (uuid, references auth.users -- the teacher)
  - `status` (text -- pending, processing, completed, failed)
  - `results` (jsonb -- array of pairs with similarity scores)
  - `total_submissions_checked` (integer)
  - `flagged_pairs` (integer)
  - `created_at` (timestamptz)
  - `completed_at` (timestamptz, nullable)
- RLS: teachers of the classroom + institute owners can read/write

### New Edge Function: `check-homework-plagiarism`
- Accepts: `homework_id`
- Fetches all submissions for that homework
- For structured answers: compares per-question text answers between students (skips MCQ/true_false since those naturally match)
- Uses Gemini to compare pairs and return a similarity score (0-100) with reasoning
- To avoid O(n^2) API calls for large classes, uses a two-pass approach:
  1. First pass: compute basic text similarity (Levenshtein/word overlap) locally for all pairs
  2. Second pass: only send pairs with >40% basic similarity to AI for detailed analysis
- Stores results in `homework_plagiarism_checks`
- Returns flagged pairs (>70% AI similarity)

### Frontend Changes
- **TeacherHomeworkTab.tsx**: In the submissions view for a homework:
  - Add a "Check Plagiarism" button (only visible when there are 2+ text-based submissions)
  - When clicked, calls the edge function and shows a loading state
  - Results dialog shows:
    - List of flagged pairs with similarity percentage
    - Click a pair to see side-by-side answer comparison
    - Student names and their answers highlighted
  - Badge on the homework card if plagiarism was detected
  - Previous check results are cached and shown if already run

---

## Technical Implementation Details

### Database Migration SQL

```sql
-- 1. Homework Drafts (for real-time collaboration)
CREATE TABLE public.homework_drafts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  classroom_id uuid NOT NULL REFERENCES classrooms(id) ON DELETE CASCADE,
  created_by uuid NOT NULL,
  subject text NOT NULL,
  chapter_name text,
  reference_id uuid REFERENCES curriculum_textbook_references(id),
  title text DEFAULT '',
  description text DEFAULT '',
  instructions text DEFAULT '',
  questions jsonb DEFAULT '[]'::jsonb,
  collaborators jsonb DEFAULT '[]'::jsonb,
  difficulty text DEFAULT 'medium',
  status text NOT NULL DEFAULT 'draft',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.homework_drafts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Teachers can manage drafts for their classrooms"
  ON public.homework_drafts FOR ALL TO authenticated
  USING (is_classroom_teacher(auth.uid(), classroom_id))
  WITH CHECK (is_classroom_teacher(auth.uid(), classroom_id));

CREATE POLICY "Institute owners can view drafts"
  ON public.homework_drafts FOR SELECT TO authenticated
  USING (is_institute_owner(auth.uid(), get_classroom_institute(classroom_id)));

-- Enable realtime
ALTER PUBLICATION supabase_realtime ADD TABLE public.homework_drafts;

-- Trigger for updated_at
CREATE TRIGGER update_homework_drafts_updated_at
  BEFORE UPDATE ON public.homework_drafts
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- 2. Question Bank
CREATE TABLE public.homework_question_bank (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  teacher_id uuid NOT NULL,
  institute_id uuid REFERENCES institutes(id) ON DELETE CASCADE,
  subject text NOT NULL,
  chapter_name text,
  topic text,
  question_text text NOT NULL,
  marks integer NOT NULL DEFAULT 5,
  type text NOT NULL DEFAULT 'short_answer',
  options jsonb,
  correct_answer text,
  difficulty text DEFAULT 'medium',
  times_used integer NOT NULL DEFAULT 0,
  tags text[],
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.homework_question_bank ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Teachers manage own questions"
  ON public.homework_question_bank FOR ALL TO authenticated
  USING (teacher_id = auth.uid())
  WITH CHECK (teacher_id = auth.uid());

CREATE POLICY "Teachers view institute questions"
  ON public.homework_question_bank FOR SELECT TO authenticated
  USING (
    institute_id IS NOT NULL AND
    is_institute_member(auth.uid(), institute_id)
  );

CREATE POLICY "Institute owners manage all institute questions"
  ON public.homework_question_bank FOR ALL TO authenticated
  USING (
    institute_id IS NOT NULL AND
    is_institute_owner(auth.uid(), institute_id)
  )
  WITH CHECK (
    institute_id IS NOT NULL AND
    is_institute_owner(auth.uid(), institute_id)
  );

-- 3. Plagiarism Checks
CREATE TABLE public.homework_plagiarism_checks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  homework_id uuid NOT NULL REFERENCES homework_assignments(id) ON DELETE CASCADE,
  initiated_by uuid NOT NULL,
  status text NOT NULL DEFAULT 'pending',
  results jsonb DEFAULT '[]'::jsonb,
  total_submissions_checked integer DEFAULT 0,
  flagged_pairs integer DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  completed_at timestamptz
);

ALTER TABLE public.homework_plagiarism_checks ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Teachers can manage plagiarism checks"
  ON public.homework_plagiarism_checks FOR ALL TO authenticated
  USING (
    is_classroom_teacher(auth.uid(), (
      SELECT classroom_id FROM homework_assignments WHERE id = homework_id
    ))
  )
  WITH CHECK (
    is_classroom_teacher(auth.uid(), (
      SELECT classroom_id FROM homework_assignments WHERE id = homework_id
    ))
  );

CREATE POLICY "Institute owners can view plagiarism checks"
  ON public.homework_plagiarism_checks FOR SELECT TO authenticated
  USING (
    is_institute_owner(auth.uid(), get_classroom_institute((
      SELECT classroom_id FROM homework_assignments WHERE id = homework_id
    )))
  );
```

### New Edge Function: `supabase/functions/check-homework-plagiarism/index.ts`

- Input: `{ homework_id: string }`
- Process:
  1. Fetch all submissions for the homework
  2. Extract text answers (skip MCQ/true_false for structured submissions)
  3. For each pair of students, compute basic word-overlap similarity
  4. For pairs with >40% basic similarity, send to Gemini for detailed analysis
  5. Use tool calling to get structured output: `{ similarity_score, reasoning, matching_sections }`
  6. Store results and return flagged pairs
- Output: `{ check_id, flagged_pairs: [{ student_a_id, student_b_id, similarity_score, reasoning }] }`

### Files Created
1. `supabase/functions/check-homework-plagiarism/index.ts` -- Plagiarism detection edge function

### Files Modified
1. `src/components/dashboard/TeacherHomeworkTab.tsx` -- Major changes:
   - Active drafts section with "Join" button
   - Realtime subscription for draft collaboration
   - Question bank browser in Step 2 ("From Library" tab)
   - "Save to Library" buttons on questions
   - "Check Plagiarism" button in submissions view
   - Plagiarism results dialog with side-by-side comparison
2. `supabase/config.toml` -- Add `check-homework-plagiarism` function entry

### Realtime Collaboration Flow

```text
Teacher A opens Create Homework
  -> Creates homework_drafts row (status: draft)
  -> Subscribes to Realtime changes on that row

Teacher B sees "Active Draft" in their homework tab
  -> Clicks "Join"
  -> Opens create dialog in "collaborative mode"
  -> Subscribes to same draft row

Teacher A adds a question
  -> Updates draft.questions via Supabase UPDATE
  -> Realtime pushes change to Teacher B
  -> Teacher B's UI updates automatically

Teacher B edits a question
  -> Same flow in reverse

Teacher A clicks "Assign"
  -> Creates homework_assignments from draft data
  -> Marks draft as "published"
  -> Both teachers see the new homework in their list
```

### Plagiarism Detection Flow

```text
Teacher clicks "Check Plagiarism"
  -> Frontend calls check-homework-plagiarism edge function
  -> Edge function:
     1. Fetches all submissions
     2. Extracts text answers per student
     3. Computes basic similarity for all pairs
     4. Sends high-similarity pairs to Gemini
     5. Returns flagged pairs with scores
  -> Frontend shows results in a dialog
  -> Flagged pairs highlighted with side-by-side view
```

### What This Includes
- Full real-time sync between teachers editing the same homework draft
- Complete question bank with search, filter, save, and reuse functionality
- AI-powered plagiarism detection with two-pass optimization for scalability
- Per-question comparison for structured homework (ignoring objective questions)
- Side-by-side answer comparison view for flagged pairs

### What This Does NOT Include
- Conflict resolution for simultaneous edits to the same question text (last-write-wins)
- Cross-homework plagiarism detection (only within the same homework)
- External plagiarism detection against internet sources
- Question bank sharing across institutes (only within one institute)


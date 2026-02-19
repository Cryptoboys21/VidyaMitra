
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

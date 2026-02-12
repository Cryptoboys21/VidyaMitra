
-- Add new roles to app_role enum
ALTER TYPE public.app_role ADD VALUE IF NOT EXISTS 'institute_admin';
ALTER TYPE public.app_role ADD VALUE IF NOT EXISTS 'teacher';

-- Institutes table
CREATE TABLE public.institutes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  institute_type TEXT NOT NULL CHECK (institute_type IN ('school', 'college', 'coaching', 'university')),
  address TEXT,
  city TEXT,
  state TEXT,
  board_affiliation TEXT,
  contact_email TEXT NOT NULL,
  contact_phone TEXT,
  owner_user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.institutes ENABLE ROW LEVEL SECURITY;

CREATE TRIGGER update_institutes_updated_at
  BEFORE UPDATE ON public.institutes
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Institute members table
CREATE TABLE public.institute_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  institute_id UUID NOT NULL REFERENCES public.institutes(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('admin', 'teacher', 'student')),
  joined_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  is_active BOOLEAN NOT NULL DEFAULT true,
  UNIQUE(institute_id, user_id, role)
);

ALTER TABLE public.institute_members ENABLE ROW LEVEL SECURITY;

-- Classrooms table
CREATE TABLE public.classrooms (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  institute_id UUID NOT NULL REFERENCES public.institutes(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  grade INTEGER NOT NULL,
  section TEXT NOT NULL,
  academic_year TEXT NOT NULL DEFAULT '2025-2026',
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.classrooms ENABLE ROW LEVEL SECURITY;

-- Classroom students
CREATE TABLE public.classroom_students (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  classroom_id UUID NOT NULL REFERENCES public.classrooms(id) ON DELETE CASCADE,
  student_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  roll_number TEXT,
  joined_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  is_active BOOLEAN NOT NULL DEFAULT true,
  UNIQUE(classroom_id, student_id)
);

ALTER TABLE public.classroom_students ENABLE ROW LEVEL SECURITY;

-- Classroom teachers
CREATE TABLE public.classroom_teachers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  classroom_id UUID NOT NULL REFERENCES public.classrooms(id) ON DELETE CASCADE,
  teacher_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  subject TEXT NOT NULL,
  is_class_teacher BOOLEAN NOT NULL DEFAULT false,
  assigned_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  is_active BOOLEAN NOT NULL DEFAULT true,
  UNIQUE(classroom_id, teacher_id, subject)
);

ALTER TABLE public.classroom_teachers ENABLE ROW LEVEL SECURITY;

-- Homework assignments
CREATE TABLE public.homework_assignments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  classroom_id UUID NOT NULL REFERENCES public.classrooms(id) ON DELETE CASCADE,
  teacher_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  subject TEXT NOT NULL,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  instructions TEXT,
  due_date TIMESTAMPTZ NOT NULL,
  max_marks INTEGER NOT NULL DEFAULT 100,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.homework_assignments ENABLE ROW LEVEL SECURITY;

-- Homework submissions
CREATE TABLE public.homework_submissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  homework_id UUID NOT NULL REFERENCES public.homework_assignments(id) ON DELETE CASCADE,
  student_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  answer_text TEXT NOT NULL,
  submitted_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  ai_grade NUMERIC,
  ai_feedback TEXT,
  ai_graded_at TIMESTAMPTZ,
  teacher_override_grade NUMERIC,
  teacher_remarks TEXT,
  status TEXT NOT NULL DEFAULT 'submitted' CHECK (status IN ('submitted', 'ai_graded', 'teacher_reviewed')),
  UNIQUE(homework_id, student_id)
);

ALTER TABLE public.homework_submissions ENABLE ROW LEVEL SECURITY;

-- Helper function: check if user is institute owner
CREATE OR REPLACE FUNCTION public.is_institute_owner(_user_id UUID, _institute_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.institutes
    WHERE id = _institute_id AND owner_user_id = _user_id
  )
$$;

-- Helper function: check if user is institute member
CREATE OR REPLACE FUNCTION public.is_institute_member(_user_id UUID, _institute_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.institute_members
    WHERE institute_id = _institute_id AND user_id = _user_id AND is_active = true
  )
$$;

-- Helper function: check if user is teacher in classroom
CREATE OR REPLACE FUNCTION public.is_classroom_teacher(_user_id UUID, _classroom_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.classroom_teachers
    WHERE classroom_id = _classroom_id AND teacher_id = _user_id AND is_active = true
  )
$$;

-- Helper function: check if user is student in classroom
CREATE OR REPLACE FUNCTION public.is_classroom_student(_user_id UUID, _classroom_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.classroom_students
    WHERE classroom_id = _classroom_id AND student_id = _user_id AND is_active = true
  )
$$;

-- Helper: get institute_id from classroom
CREATE OR REPLACE FUNCTION public.get_classroom_institute(_classroom_id UUID)
RETURNS UUID
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT institute_id FROM public.classrooms WHERE id = _classroom_id
$$;

-- RLS: institutes
CREATE POLICY "Owner can manage institutes" ON public.institutes
  FOR ALL TO authenticated
  USING (owner_user_id = auth.uid());

CREATE POLICY "Members can view institutes" ON public.institutes
  FOR SELECT TO authenticated
  USING (public.is_institute_member(auth.uid(), id));

-- RLS: institute_members
CREATE POLICY "Institute owner can manage members" ON public.institute_members
  FOR ALL TO authenticated
  USING (public.is_institute_owner(auth.uid(), institute_id));

CREATE POLICY "Members can view own membership" ON public.institute_members
  FOR SELECT TO authenticated
  USING (user_id = auth.uid());

-- RLS: classrooms
CREATE POLICY "Institute owner can manage classrooms" ON public.classrooms
  FOR ALL TO authenticated
  USING (public.is_institute_owner(auth.uid(), institute_id));

CREATE POLICY "Teachers can view assigned classrooms" ON public.classrooms
  FOR SELECT TO authenticated
  USING (public.is_classroom_teacher(auth.uid(), id));

CREATE POLICY "Students can view their classrooms" ON public.classrooms
  FOR SELECT TO authenticated
  USING (public.is_classroom_student(auth.uid(), id));

-- RLS: classroom_students
CREATE POLICY "Institute owner manages classroom students" ON public.classroom_students
  FOR ALL TO authenticated
  USING (public.is_institute_owner(auth.uid(), public.get_classroom_institute(classroom_id)));

CREATE POLICY "Teachers can view classroom students" ON public.classroom_students
  FOR SELECT TO authenticated
  USING (public.is_classroom_teacher(auth.uid(), classroom_id));

CREATE POLICY "Students can view own enrollment" ON public.classroom_students
  FOR SELECT TO authenticated
  USING (student_id = auth.uid());

-- RLS: classroom_teachers
CREATE POLICY "Institute owner manages classroom teachers" ON public.classroom_teachers
  FOR ALL TO authenticated
  USING (public.is_institute_owner(auth.uid(), public.get_classroom_institute(classroom_id)));

CREATE POLICY "Teachers can view own assignments" ON public.classroom_teachers
  FOR SELECT TO authenticated
  USING (teacher_id = auth.uid());

-- RLS: homework_assignments
CREATE POLICY "Teachers can manage homework" ON public.homework_assignments
  FOR ALL TO authenticated
  USING (teacher_id = auth.uid());

CREATE POLICY "Institute owner can manage homework" ON public.homework_assignments
  FOR ALL TO authenticated
  USING (public.is_institute_owner(auth.uid(), public.get_classroom_institute(classroom_id)));

CREATE POLICY "Students can view homework" ON public.homework_assignments
  FOR SELECT TO authenticated
  USING (public.is_classroom_student(auth.uid(), classroom_id));

-- RLS: homework_submissions
CREATE POLICY "Students can manage own submissions" ON public.homework_submissions
  FOR ALL TO authenticated
  USING (student_id = auth.uid());

CREATE POLICY "Teachers can view classroom submissions" ON public.homework_submissions
  FOR SELECT TO authenticated
  USING (
    public.is_classroom_teacher(
      auth.uid(),
      (SELECT classroom_id FROM public.homework_assignments WHERE id = homework_id)
    )
  );

CREATE POLICY "Institute owner can view all submissions" ON public.homework_submissions
  FOR SELECT TO authenticated
  USING (
    public.is_institute_owner(
      auth.uid(),
      public.get_classroom_institute(
        (SELECT classroom_id FROM public.homework_assignments WHERE id = homework_id)
      )
    )
  );

-- Indexes
CREATE INDEX idx_institutes_owner ON public.institutes(owner_user_id);
CREATE INDEX idx_institute_members_user ON public.institute_members(user_id);
CREATE INDEX idx_institute_members_institute ON public.institute_members(institute_id);
CREATE INDEX idx_classrooms_institute ON public.classrooms(institute_id);
CREATE INDEX idx_classroom_students_classroom ON public.classroom_students(classroom_id);
CREATE INDEX idx_classroom_students_student ON public.classroom_students(student_id);
CREATE INDEX idx_classroom_teachers_classroom ON public.classroom_teachers(classroom_id);
CREATE INDEX idx_classroom_teachers_teacher ON public.classroom_teachers(teacher_id);
CREATE INDEX idx_homework_assignments_classroom ON public.homework_assignments(classroom_id);
CREATE INDEX idx_homework_submissions_homework ON public.homework_submissions(homework_id);
CREATE INDEX idx_homework_submissions_student ON public.homework_submissions(student_id);

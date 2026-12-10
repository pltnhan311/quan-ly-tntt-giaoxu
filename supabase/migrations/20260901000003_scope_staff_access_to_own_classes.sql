-- Scope staff access to the classes they actually teach.
--
-- Before: is_staff() is true for every admin AND every glv, so policies such as
-- "Staff can manage scores" let any GLV read and write the data of every class.
-- Because RLS policies are OR-ed, the broad policies made the narrower ones useless.
--
-- After:
--   admin          full access (unchanged)
--   glv            read/write only classes they are assigned to in class_catechists
--   truong_nganh   read all classes of the branch they lead (existing policies, unchanged),
--                  read/write only classes they teach themselves
--   schedules and parish events: admin, glv and truong_nganh can read, only admin can write

BEGIN;

-- ---------------------------------------------------------------
-- Helper functions (SECURITY DEFINER so they bypass RLS and avoid recursion)
-- ---------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.can_teach_class(_user_id uuid, _class_id uuid)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT _class_id IS NOT NULL AND EXISTS (
    SELECT 1
    FROM public.class_catechists cc
    JOIN public.catechists c ON c.id = cc.catechist_id
    JOIN public.user_roles r ON r.user_id = c.user_id
    WHERE cc.class_id = _class_id
      AND c.user_id = _user_id
      AND c.is_active = true
      AND r.role IN ('glv'::public.app_role, 'truong_nganh'::public.app_role)
  );
$$;

CREATE OR REPLACE FUNCTION public.can_teach_student(_user_id uuid, _student_id uuid)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.students s
    WHERE s.id = _student_id
      AND public.can_teach_class(_user_id, s.class_id)
  );
$$;

CREATE OR REPLACE FUNCTION public.can_view_schedule(_user_id uuid)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = _user_id
      AND role IN ('admin'::public.app_role, 'glv'::public.app_role, 'truong_nganh'::public.app_role)
  );
$$;

REVOKE ALL ON FUNCTION public.can_teach_class(uuid, uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.can_teach_student(uuid, uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.can_view_schedule(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.can_teach_class(uuid, uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.can_teach_student(uuid, uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.can_view_schedule(uuid) TO authenticated;

-- ---------------------------------------------------------------
-- attendance_records (has class_id)
-- ---------------------------------------------------------------
DROP POLICY IF EXISTS "Staff can manage attendance" ON public.attendance_records;
DROP POLICY IF EXISTS "Staff can view all attendance" ON public.attendance_records;

CREATE POLICY "Admins can manage attendance" ON public.attendance_records
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::public.app_role))
  WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));

CREATE POLICY "Teachers can manage attendance of their classes" ON public.attendance_records
  FOR ALL TO authenticated
  USING (public.can_teach_class(auth.uid(), class_id))
  WITH CHECK (public.can_teach_class(auth.uid(), class_id));

-- ---------------------------------------------------------------
-- attendance_sessions (has class_id)
-- ---------------------------------------------------------------
DROP POLICY IF EXISTS "Staff can create attendance sessions" ON public.attendance_sessions;
DROP POLICY IF EXISTS "Staff can delete attendance sessions" ON public.attendance_sessions;
DROP POLICY IF EXISTS "Staff can update attendance sessions" ON public.attendance_sessions;
DROP POLICY IF EXISTS "Staff can view all attendance sessions" ON public.attendance_sessions;

CREATE POLICY "Admins can manage attendance sessions" ON public.attendance_sessions
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::public.app_role))
  WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));

CREATE POLICY "Teachers can manage attendance sessions of their classes" ON public.attendance_sessions
  FOR ALL TO authenticated
  USING (public.can_teach_class(auth.uid(), class_id))
  WITH CHECK (public.can_teach_class(auth.uid(), class_id));

-- ---------------------------------------------------------------
-- mass_attendance (linked to a class through the student)
-- ---------------------------------------------------------------
DROP POLICY IF EXISTS "Staff can manage mass attendance" ON public.mass_attendance;
DROP POLICY IF EXISTS "Staff can view all mass attendance" ON public.mass_attendance;

CREATE POLICY "Admins can manage mass attendance" ON public.mass_attendance
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::public.app_role))
  WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));

CREATE POLICY "Teachers can manage mass attendance of their students" ON public.mass_attendance
  FOR ALL TO authenticated
  USING (public.can_teach_student(auth.uid(), student_id))
  WITH CHECK (public.can_teach_student(auth.uid(), student_id));

-- ---------------------------------------------------------------
-- scores (has class_id)
-- ---------------------------------------------------------------
DROP POLICY IF EXISTS "Staff can manage scores" ON public.scores;
DROP POLICY IF EXISTS "Staff can view all scores" ON public.scores;

CREATE POLICY "Admins can manage scores" ON public.scores
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::public.app_role))
  WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));

CREATE POLICY "Teachers can manage scores of their classes" ON public.scores
  FOR ALL TO authenticated
  USING (public.can_teach_class(auth.uid(), class_id))
  WITH CHECK (public.can_teach_class(auth.uid(), class_id));

-- ---------------------------------------------------------------
-- students: remove the "view all" policy. Admin, teacher-of-class and
-- truong_nganh-of-branch policies already exist and remain.
-- ---------------------------------------------------------------
DROP POLICY IF EXISTS "Staff can view all students" ON public.students;

-- ---------------------------------------------------------------
-- student_enrollments (written by a SECURITY DEFINER trigger, so only reads matter)
-- ---------------------------------------------------------------
DROP POLICY IF EXISTS "Staff can manage student enrollment history" ON public.student_enrollments;
DROP POLICY IF EXISTS "Staff can view student enrollment history" ON public.student_enrollments;

CREATE POLICY "Admins can manage student enrollment history" ON public.student_enrollments
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::public.app_role))
  WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));

CREATE POLICY "Teachers can view enrollment history of their classes" ON public.student_enrollments
  FOR SELECT TO authenticated
  USING (public.can_teach_class(auth.uid(), class_id));

CREATE POLICY "Truong nganh can view enrollment history in their branches" ON public.student_enrollments
  FOR SELECT TO authenticated
  USING (
    public.has_role(auth.uid(), 'truong_nganh'::public.app_role)
    AND class_id IN (
      SELECT cl.id FROM public.classes cl
      WHERE cl.branch_id IN (SELECT public.get_led_branches(auth.uid()))
    )
  );

-- ---------------------------------------------------------------
-- Schedules and parish events: everyone on staff reads, only admin writes
-- ---------------------------------------------------------------
DROP POLICY IF EXISTS "Staff can view class schedules" ON public.class_schedules;
DROP POLICY IF EXISTS "Staff can manage class schedules" ON public.class_schedules;
CREATE POLICY "Staff can view class schedules" ON public.class_schedules
  FOR SELECT TO authenticated USING (public.can_view_schedule(auth.uid()));
CREATE POLICY "Admins can manage class schedules" ON public.class_schedules
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::public.app_role))
  WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));

DROP POLICY IF EXISTS "Staff can view schedule exceptions" ON public.schedule_exceptions;
DROP POLICY IF EXISTS "Staff can manage schedule exceptions" ON public.schedule_exceptions;
CREATE POLICY "Staff can view schedule exceptions" ON public.schedule_exceptions
  FOR SELECT TO authenticated USING (public.can_view_schedule(auth.uid()));
CREATE POLICY "Admins can manage schedule exceptions" ON public.schedule_exceptions
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::public.app_role))
  WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));

DROP POLICY IF EXISTS "Staff can view parish events" ON public.parish_events;
DROP POLICY IF EXISTS "Staff can manage parish events" ON public.parish_events;
CREATE POLICY "Staff can view parish events" ON public.parish_events
  FOR SELECT TO authenticated USING (public.can_view_schedule(auth.uid()));
CREATE POLICY "Admins can manage parish events" ON public.parish_events
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::public.app_role))
  WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));

COMMIT;

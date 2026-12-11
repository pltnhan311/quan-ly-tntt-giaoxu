-- Protect the history of a class and allow deleting a class that was created by mistake.
--
-- Before: deleting a class (or an academic year, which owns classes) silently deleted every
-- attendance record, score, class material and enrollment history linked to it.
-- After:  students, attendance, scores and class materials block the deletion instead.
--         A class or academic year can only be removed while it holds none of them.
--
-- Data that only describes a class goes away with it: teacher assignments, weekly schedule,
-- schedule exceptions and the enrollment history lines of that class.

BEGIN;

-- ---------------------------------------------------------------
-- 1) History blocks deletion (ON DELETE RESTRICT instead of CASCADE)
-- ---------------------------------------------------------------
ALTER TABLE public.attendance_records
  DROP CONSTRAINT IF EXISTS attendance_records_class_id_fkey,
  ADD CONSTRAINT attendance_records_class_id_fkey
    FOREIGN KEY (class_id) REFERENCES public.classes(id) ON DELETE RESTRICT;

ALTER TABLE public.scores
  DROP CONSTRAINT IF EXISTS scores_class_id_fkey,
  ADD CONSTRAINT scores_class_id_fkey
    FOREIGN KEY (class_id) REFERENCES public.classes(id) ON DELETE RESTRICT;

ALTER TABLE public.learning_materials
  DROP CONSTRAINT IF EXISTS learning_materials_class_id_fkey,
  ADD CONSTRAINT learning_materials_class_id_fkey
    FOREIGN KEY (class_id) REFERENCES public.classes(id) ON DELETE RESTRICT;

-- A student who is still assigned to the class blocks deleting it (it used to be silently unassigned).
ALTER TABLE public.students
  DROP CONSTRAINT IF EXISTS students_class_id_fkey,
  ADD CONSTRAINT students_class_id_fkey
    FOREIGN KEY (class_id) REFERENCES public.classes(id) ON DELETE RESTRICT;

-- The enrollment history lines of an empty class carry no value on their own, so they go with it.
ALTER TABLE public.student_enrollments
  DROP CONSTRAINT IF EXISTS student_enrollments_class_fkey,
  ADD CONSTRAINT student_enrollments_class_fkey
    FOREIGN KEY (class_id) REFERENCES public.classes(id) ON DELETE CASCADE;

-- An academic year must not wipe enrollment history by cascading to it either.
ALTER TABLE public.student_enrollments
  DROP CONSTRAINT IF EXISTS student_enrollments_academic_year_fkey,
  ADD CONSTRAINT student_enrollments_academic_year_fkey
    FOREIGN KEY (academic_year_id) REFERENCES public.academic_years(id) ON DELETE RESTRICT;

-- ---------------------------------------------------------------
-- 2) Delete a class only while it is empty
-- ---------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.delete_empty_class(p_class_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path TO 'public'
AS $$
DECLARE
  v_count integer;
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin'::public.app_role) THEN
    RAISE EXCEPTION 'Chỉ quản trị viên mới được xóa chi đoàn' USING ERRCODE = '42501';
  END IF;

  IF NOT EXISTS (SELECT 1 FROM public.classes WHERE id = p_class_id) THEN
    RAISE EXCEPTION 'Không tìm thấy chi đoàn' USING ERRCODE = 'P0002';
  END IF;

  SELECT count(*) INTO v_count FROM public.students WHERE class_id = p_class_id;
  IF v_count > 0 THEN
    RAISE EXCEPTION 'Chi đoàn đang có % đoàn viên (kể cả em đã nghỉ), không thể xóa', v_count
      USING ERRCODE = '23503';
  END IF;

  IF EXISTS (SELECT 1 FROM public.attendance_records WHERE class_id = p_class_id) THEN
    RAISE EXCEPTION 'Chi đoàn đã có dữ liệu điểm danh, không thể xóa' USING ERRCODE = '23503';
  END IF;

  IF EXISTS (SELECT 1 FROM public.scores WHERE class_id = p_class_id) THEN
    RAISE EXCEPTION 'Chi đoàn đã có điểm số, không thể xóa' USING ERRCODE = '23503';
  END IF;

  IF EXISTS (SELECT 1 FROM public.learning_materials WHERE class_id = p_class_id) THEN
    RAISE EXCEPTION 'Chi đoàn đã có tài liệu, không thể xóa' USING ERRCODE = '23503';
  END IF;

  DELETE FROM public.classes WHERE id = p_class_id;
END;
$$;

REVOKE ALL ON FUNCTION public.delete_empty_class(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.delete_empty_class(uuid) TO authenticated;

COMMIT;

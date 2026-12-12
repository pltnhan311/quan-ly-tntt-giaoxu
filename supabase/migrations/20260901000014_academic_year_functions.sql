-- Academic years: atomic "activate" and cheap counts.
--
-- set_active_academic_year: switches the active year in one statement block, so the app can never be
-- left without an active year if something fails half way. Admin only.
-- get_academic_year_counts: number of classes and active students per year (replaces loading every
-- student into the browser just to count them). Runs with the caller's rights (RLS applies).

BEGIN;

CREATE OR REPLACE FUNCTION public.set_active_academic_year(_year_id uuid)
RETURNS void
LANGUAGE plpgsql SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin'::public.app_role) THEN
    RAISE EXCEPTION 'Chỉ quản trị viên được đổi niên khóa hoạt động';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.academic_years WHERE id = _year_id) THEN
    RAISE EXCEPTION 'Không tìm thấy niên khóa';
  END IF;

  UPDATE public.academic_years SET is_active = (id = _year_id)
  WHERE is_active IS DISTINCT FROM (id = _year_id);
END;
$$;

REVOKE ALL ON FUNCTION public.set_active_academic_year(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.set_active_academic_year(uuid) TO authenticated;

CREATE OR REPLACE FUNCTION public.get_academic_year_counts()
RETURNS TABLE (academic_year_id uuid, class_count bigint, student_count bigint)
LANGUAGE sql STABLE
SET search_path TO 'public'
AS $$
  SELECT c.academic_year_id,
         COUNT(DISTINCT c.id) AS class_count,
         COUNT(s.id) FILTER (WHERE s.is_active) AS student_count
  FROM public.classes c
  LEFT JOIN public.students s ON s.class_id = c.id
  GROUP BY c.academic_year_id;
$$;

REVOKE ALL ON FUNCTION public.get_academic_year_counts() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_academic_year_counts() TO authenticated;

COMMIT;
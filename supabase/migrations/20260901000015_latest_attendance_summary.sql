-- Latest attendance summary for the dashboard.
--
-- Finds the most recent date that has catechism attendance the caller may see, and returns for each
-- class: how many students were present (present or late), how many were recorded, and how many
-- active students the class has. Runs with the caller's rights, so row level security decides which
-- classes appear (admin all, branch head their branch, teacher their own classes).

BEGIN;

CREATE OR REPLACE FUNCTION public.get_latest_attendance_summary()
RETURNS TABLE (
  attendance_date date,
  class_id uuid,
  present_count bigint,
  recorded_count bigint,
  student_count bigint
)
LANGUAGE sql STABLE
SET search_path TO 'public'
AS $$
  WITH latest AS (SELECT max(date) AS d FROM public.attendance_records)
  SELECT l.d,
         c.id,
         (SELECT count(*) FROM public.attendance_records a
           WHERE a.class_id = c.id AND a.date = l.d AND a.status IN ('present', 'late')),
         (SELECT count(*) FROM public.attendance_records a
           WHERE a.class_id = c.id AND a.date = l.d),
         (SELECT count(*) FROM public.students s
           WHERE s.class_id = c.id AND s.is_active)
  FROM latest l
  CROSS JOIN public.classes c
  WHERE l.d IS NOT NULL;
$$;

REVOKE ALL ON FUNCTION public.get_latest_attendance_summary() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_latest_attendance_summary() TO authenticated;

COMMIT;
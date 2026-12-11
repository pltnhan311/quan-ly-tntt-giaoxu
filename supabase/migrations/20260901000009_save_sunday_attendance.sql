-- Save the whole Sunday (catechism attendance and Mass attendance) in one transaction.
--
-- The attendance page now records both for a class and a date at once. Running both writes
-- inside one function means either both are saved or neither is.
--
-- The function runs with the caller's rights (SECURITY INVOKER), so the row level security
-- policies still decide who may write: admins anywhere, teachers only for their own classes.
-- Only students who belong to the given class are written, so a teacher cannot save
-- attendance for a student of another class by passing a different student id.

BEGIN;

CREATE OR REPLACE FUNCTION public.save_sunday_attendance(
  p_class_id uuid,
  p_date date,
  p_records jsonb
)
RETURNS void
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path TO 'public'
AS $$
BEGIN
  IF p_records IS NULL OR jsonb_typeof(p_records) <> 'array' THEN
    RAISE EXCEPTION 'p_records must be a JSON array' USING ERRCODE = '22023';
  END IF;

  -- Catechism attendance
  INSERT INTO public.attendance_records (student_id, class_id, date, status, note, recorded_by)
  SELECT s.id,
         p_class_id,
         p_date,
         (r.value ->> 'status')::public.attendance_status,
         NULLIF(btrim(r.value ->> 'note'), ''),
         auth.uid()
  FROM jsonb_array_elements(p_records) AS r(value)
  JOIN public.students s
    ON s.id = (r.value ->> 'student_id')::uuid
   AND s.class_id = p_class_id
  ON CONFLICT (student_id, date) DO UPDATE
  SET class_id = EXCLUDED.class_id,
      status = EXCLUDED.status,
      note = EXCLUDED.note,
      recorded_by = EXCLUDED.recorded_by;

  -- Mass attendance
  INSERT INTO public.mass_attendance (student_id, date, attended, recorded_by)
  SELECT s.id,
         p_date,
         (r.value ->> 'attended')::boolean,
         auth.uid()
  FROM jsonb_array_elements(p_records) AS r(value)
  JOIN public.students s
    ON s.id = (r.value ->> 'student_id')::uuid
   AND s.class_id = p_class_id
  ON CONFLICT (student_id, date) DO UPDATE
  SET attended = EXCLUDED.attended,
      recorded_by = EXCLUDED.recorded_by;
END;
$$;

REVOKE ALL ON FUNCTION public.save_sunday_attendance(uuid, date, jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.save_sunday_attendance(uuid, date, jsonb) TO authenticated;

COMMIT;

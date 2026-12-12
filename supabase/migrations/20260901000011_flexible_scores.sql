-- Flexible scores: every class has 2 terms, each term has a variable number of tests
-- (1 to 5, set per class and term) and one final exam.
--
-- A score is now identified by (student, class, term, kind, seq):
--   term = 1 or 2
--   kind = 'test' (seq 1..5) or 'final' (seq 1)
--
-- Existing scores are converted, nothing is lost:
--   presentation  -> term 1, test 1      semester1 -> term 1, final
--   presentation2 -> term 2, test 1      semester2 -> term 2, final
-- The old "type" column is kept (now optional) so the change can be rolled back.

BEGIN;

-- ---------------------------------------------------------------
-- 1) New columns on scores, filled from the old type
-- ---------------------------------------------------------------
ALTER TABLE public.scores
  ADD COLUMN IF NOT EXISTS term smallint,
  ADD COLUMN IF NOT EXISTS kind text,
  ADD COLUMN IF NOT EXISTS seq smallint;

UPDATE public.scores
SET term = CASE type::text
             WHEN 'presentation'  THEN 1
             WHEN 'semester1'     THEN 1
             WHEN 'presentation2' THEN 2
             WHEN 'semester2'     THEN 2
           END,
    kind = CASE type::text
             WHEN 'presentation'  THEN 'test'
             WHEN 'presentation2' THEN 'test'
             ELSE 'final'
           END,
    seq = 1
WHERE term IS NULL AND type IS NOT NULL;

ALTER TABLE public.scores
  ALTER COLUMN term SET NOT NULL,
  ALTER COLUMN kind SET NOT NULL,
  ALTER COLUMN seq SET DEFAULT 1,
  ALTER COLUMN seq SET NOT NULL,
  ALTER COLUMN type DROP NOT NULL;

ALTER TABLE public.scores DROP CONSTRAINT IF EXISTS scores_student_id_class_id_type_key;
ALTER TABLE public.scores DROP CONSTRAINT IF EXISTS scores_term_check;
ALTER TABLE public.scores DROP CONSTRAINT IF EXISTS scores_kind_seq_check;
ALTER TABLE public.scores DROP CONSTRAINT IF EXISTS scores_student_class_term_kind_seq_key;

ALTER TABLE public.scores
  ADD CONSTRAINT scores_term_check CHECK (term IN (1, 2)),
  ADD CONSTRAINT scores_kind_seq_check CHECK (
    (kind = 'final' AND seq = 1) OR (kind = 'test' AND seq BETWEEN 1 AND 5)
  ),
  ADD CONSTRAINT scores_student_class_term_kind_seq_key
    UNIQUE (student_id, class_id, term, kind, seq);

-- ---------------------------------------------------------------
-- 2) How many tests a class has in each term (default 1)
-- ---------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.class_term_settings (
  class_id uuid NOT NULL REFERENCES public.classes(id) ON DELETE CASCADE,
  term smallint NOT NULL CHECK (term IN (1, 2)),
  test_count smallint NOT NULL DEFAULT 1 CHECK (test_count BETWEEN 1 AND 5),
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (class_id, term)
);

ALTER TABLE public.class_term_settings ENABLE ROW LEVEL SECURITY;

-- Everyone on staff may read it. Changes go through set_class_test_count() below.
DROP POLICY IF EXISTS "Staff can view class term settings" ON public.class_term_settings;
CREATE POLICY "Staff can view class term settings" ON public.class_term_settings
  FOR SELECT TO authenticated
  USING (public.is_staff_member(auth.uid()));

-- ---------------------------------------------------------------
-- 3) Change the number of tests of a class in a term
--    Admin, or a teacher of that class. A test column that already has scores cannot be removed.
-- ---------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.set_class_test_count(
  p_class_id uuid,
  p_term integer,
  p_test_count integer
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  IF auth.uid() IS NULL
     OR NOT (public.has_role(auth.uid(), 'admin'::public.app_role)
             OR public.can_teach_class(auth.uid(), p_class_id)) THEN
    RAISE EXCEPTION 'Bạn không có quyền thay đổi số bài kiểm tra của lớp này' USING ERRCODE = '42501';
  END IF;

  IF p_term NOT IN (1, 2) THEN
    RAISE EXCEPTION 'Học kỳ không hợp lệ' USING ERRCODE = '22023';
  END IF;

  IF p_test_count IS NULL OR p_test_count < 1 OR p_test_count > 5 THEN
    RAISE EXCEPTION 'Số bài kiểm tra mỗi học kỳ phải từ 1 đến 5' USING ERRCODE = '22023';
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.scores
    WHERE class_id = p_class_id AND term = p_term AND kind = 'test' AND seq > p_test_count
  ) THEN
    RAISE EXCEPTION 'Bài kiểm tra bị bớt đã có điểm, không thể xóa cột này' USING ERRCODE = '23503';
  END IF;

  INSERT INTO public.class_term_settings (class_id, term, test_count)
  VALUES (p_class_id, p_term, p_test_count)
  ON CONFLICT (class_id, term) DO UPDATE
  SET test_count = EXCLUDED.test_count,
      updated_at = now();
END;
$$;

-- ---------------------------------------------------------------
-- 4) Save the scores of one term of a class in one go
--    p_changes: [{ student_id, kind, seq, score }]  (score null = clear that score)
--    Runs with the caller's rights, so row level security still decides who may write.
--    Only students of that class are written.
-- ---------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.save_class_scores(
  p_class_id uuid,
  p_term integer,
  p_changes jsonb
)
RETURNS void
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path TO 'public'
AS $$
DECLARE
  v_test_count integer;
  rec record;
BEGIN
  IF p_term NOT IN (1, 2) THEN
    RAISE EXCEPTION 'Học kỳ không hợp lệ' USING ERRCODE = '22023';
  END IF;

  IF p_changes IS NULL OR jsonb_typeof(p_changes) <> 'array' THEN
    RAISE EXCEPTION 'p_changes must be a JSON array' USING ERRCODE = '22023';
  END IF;

  SELECT COALESCE(
    (SELECT test_count FROM public.class_term_settings WHERE class_id = p_class_id AND term = p_term),
    1
  ) INTO v_test_count;

  FOR rec IN
    SELECT s.id AS student_id,
           r.value ->> 'kind' AS kind,
           COALESCE((r.value ->> 'seq')::integer, 1) AS seq,
           CASE WHEN jsonb_typeof(r.value -> 'score') = 'number'
                THEN (r.value ->> 'score')::numeric
                ELSE NULL
           END AS score
    FROM jsonb_array_elements(p_changes) AS r(value)
    JOIN public.students s
      ON s.id = (r.value ->> 'student_id')::uuid
     AND s.class_id = p_class_id
  LOOP
    IF NOT (
      (rec.kind = 'final' AND rec.seq = 1)
      OR (rec.kind = 'test' AND rec.seq BETWEEN 1 AND v_test_count)
    ) THEN
      RAISE EXCEPTION 'Cột điểm không hợp lệ: % %', rec.kind, rec.seq USING ERRCODE = '22023';
    END IF;

    IF rec.score IS NULL THEN
      DELETE FROM public.scores
      WHERE student_id = rec.student_id
        AND class_id = p_class_id
        AND term = p_term
        AND kind = rec.kind
        AND seq = rec.seq;
    ELSE
      INSERT INTO public.scores (student_id, class_id, term, kind, seq, score, graded_by)
      VALUES (rec.student_id, p_class_id, p_term, rec.kind, rec.seq, rec.score, auth.uid())
      ON CONFLICT (student_id, class_id, term, kind, seq) DO UPDATE
      SET score = EXCLUDED.score,
          graded_by = EXCLUDED.graded_by
      WHERE public.scores.score IS DISTINCT FROM EXCLUDED.score;
    END IF;
  END LOOP;
END;
$$;

REVOKE ALL ON FUNCTION public.set_class_test_count(uuid, integer, integer) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.save_class_scores(uuid, integer, jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.set_class_test_count(uuid, integer, integer) TO authenticated;
GRANT EXECUTE ON FUNCTION public.save_class_scores(uuid, integer, jsonb) TO authenticated;

COMMIT;

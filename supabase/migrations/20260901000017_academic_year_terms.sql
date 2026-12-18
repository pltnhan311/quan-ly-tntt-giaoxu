-- Term dates per academic year (Học kỳ 1 and Học kỳ 2), set by the admin on the Niên khóa page.
-- Used by the Scores page (which term is open by default) and the Reports period filter.
-- Days between the two terms (or after Học kỳ 2) belong to neither term; they still count in "Cả năm".

BEGIN;

ALTER TABLE public.academic_years
  ADD COLUMN IF NOT EXISTS term1_start date,
  ADD COLUMN IF NOT EXISTS term1_end date,
  ADD COLUMN IF NOT EXISTS term2_start date,
  ADD COLUMN IF NOT EXISTS term2_end date;

-- Existing years: Học kỳ 1 = start of the year to 31/12, Học kỳ 2 = 1/1 to the end of the year.
UPDATE public.academic_years
SET term1_start = start_date,
    term1_end = LEAST(end_date, make_date(EXTRACT(YEAR FROM start_date)::int, 12, 31)),
    term2_start = LEAST(end_date, make_date(EXTRACT(YEAR FROM start_date)::int + 1, 1, 1)),
    term2_end = end_date
WHERE term1_start IS NULL;

ALTER TABLE public.academic_years DROP CONSTRAINT IF EXISTS academic_years_terms_order_check;
ALTER TABLE public.academic_years ADD CONSTRAINT academic_years_terms_order_check CHECK (
  term1_start IS NULL OR term1_end IS NULL OR term2_start IS NULL OR term2_end IS NULL
  OR (term1_start <= term1_end AND term1_end < term2_start AND term2_start <= term2_end)
);

COMMIT;
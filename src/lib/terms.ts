// Học kỳ dates come from the academic year (set on the Niên khóa page).
// When a year has no dates yet, fall back to: Học kỳ 1 = August–December, Học kỳ 2 = January–July.

export interface TermDates {
  term1_start: string | null;
  term1_end: string | null;
  term2_start: string | null;
  term2_end: string | null;
}

export type Term = 1 | 2;

const inRange = (date: string, start: string | null, end: string | null) =>
  !!start && !!end && date >= start && date <= end;

const hasDates = (year: TermDates | null | undefined): year is TermDates =>
  !!year && !!year.term1_start && !!year.term1_end && !!year.term2_start && !!year.term2_end;

// Which term a date (yyyy-MM-dd) belongs to, or null when it is outside both terms.
export function termOfDate(date: string, year?: TermDates | null): Term | null {
  if (hasDates(year)) {
    if (inRange(date, year.term1_start, year.term1_end)) return 1;
    if (inRange(date, year.term2_start, year.term2_end)) return 2;
    return null;
  }
  return Number(date.slice(5, 7)) >= 8 ? 1 : 2;
}

// Term to open by default: the term of today, else the next one, else the last one.
export function currentTermOf(year?: TermDates | null, today = new Date()): Term {
  const iso = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
  const term = termOfDate(iso, year);
  if (term) return term;
  if (hasDates(year)) return iso < year.term2_start! ? (iso < year.term1_start! ? 1 : 2) : 2;
  return 1;
}

// "15/08 – 31/12" for labels, or the month fallback.
export function termRangeLabel(term: Term, year?: TermDates | null): string {
  const short = (value: string) => `${value.slice(8, 10)}/${value.slice(5, 7)}`;
  if (hasDates(year)) {
    return term === 1 ? `${short(year.term1_start!)} – ${short(year.term1_end!)}` : `${short(year.term2_start!)} – ${short(year.term2_end!)}`;
  }
  return term === 1 ? 'tháng 8 – 12' : 'tháng 1 – 7';
}

// Defaults when creating a year: Học kỳ 1 = start to 31/12, Học kỳ 2 = 1/1 to end.
export function defaultTerms(start: string, end: string): TermDates {
  if (!start || !end) return { term1_start: start || null, term1_end: null, term2_start: null, term2_end: end || null };
  const startYear = Number(start.slice(0, 4));
  const dec31 = `${startYear}-12-31`;
  const jan1 = `${startYear + 1}-01-01`;
  return {
    term1_start: start,
    term1_end: dec31 < end ? dec31 : end,
    term2_start: jan1 < end ? jan1 : end,
    term2_end: end,
  };
}

// Problems with the four dates, in Vietnamese, or null when they are fine.
export function termDatesError(year: { start_date: string; end_date: string } & TermDates): string | null {
  const { term1_start, term1_end, term2_start, term2_end, start_date, end_date } = year;
  if (!term1_start || !term1_end || !term2_start || !term2_end) return 'Vui lòng nhập đủ ngày bắt đầu và kết thúc của hai học kỳ';
  if (term1_start > term1_end) return 'Học kỳ 1: ngày kết thúc phải sau ngày bắt đầu';
  if (term2_start > term2_end) return 'Học kỳ 2: ngày kết thúc phải sau ngày bắt đầu';
  if (term1_end >= term2_start) return 'Học kỳ 2 phải bắt đầu sau khi Học kỳ 1 kết thúc';
  if (term1_start < start_date || term2_end > end_date) return 'Hai học kỳ phải nằm trong thời gian của niên khóa';
  return null;
}
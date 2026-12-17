// How scores are structured and averaged. Used by the Scores and Reports pages so both
// always show the same numbers.
//
// Every class has 2 terms. Each term has 1 to 5 tests (the number is set per class and term)
// and one final exam. A score is identified by (student, term, kind, seq):
//   kind 'test'  -> seq 1..5
//   kind 'final' -> seq 1

export const TERMS = [1, 2] as const;
export const MAX_TESTS_PER_TERM = 5;
export const DEFAULT_TEST_COUNT = 1;

export type ScoreKind = 'test' | 'final';

export interface ScoreRecord {
  student_id: string;
  term: number;
  kind: string;
  seq: number;
  score: number;
}

export type ScoreIndex = Map<string, number>;

export const scoreKey = (studentId: string, term: number, kind: ScoreKind, seq: number) =>
  `${studentId}|${term}|${kind}|${seq}`;

export function buildScoreIndex(records: ScoreRecord[]): ScoreIndex {
  const index: ScoreIndex = new Map();
  for (const record of records) {
    index.set(scoreKey(record.student_id, record.term, record.kind as ScoreKind, record.seq), Number(record.score));
  }
  return index;
}

const mean = (values: number[]) => values.reduce((sum, value) => sum + value, 0) / values.length;

// Round to one decimal, the way scores are shown.
export function round1(value: number): number {
  return Math.round((value + Number.EPSILON) * 10) / 10;
}

// Term average: the tests count together as ONE score (their mean), and the final exam is the
// other half. So the final is always 50%, whether the class has 1, 2 or 3 tests.
// Needs the final exam and at least one test, otherwise there is no average yet.
export function termAverage(
  tests: Array<number | null | undefined>,
  final: number | null | undefined
): number | null {
  const entered = tests.filter((value): value is number => typeof value === 'number');
  if (entered.length === 0 || typeof final !== 'number') return null;
  return (mean(entered) + final) / 2;
}

// Year average: mean of the two term averages. Needs both.
export function yearAverage(term1: number | null, term2: number | null): number | null {
  if (term1 === null || term2 === null) return null;
  return (term1 + term2) / 2;
}

// A student's average for one term, read from the score index.
export function studentTermAverage(index: ScoreIndex, studentId: string, term: number): number | null {
  const tests: Array<number | null> = [];
  for (let seq = 1; seq <= MAX_TESTS_PER_TERM; seq++) {
    tests.push(index.get(scoreKey(studentId, term, 'test', seq)) ?? null);
  }
  return termAverage(tests, index.get(scoreKey(studentId, term, 'final', 1)) ?? null);
}

export interface StudentAverages {
  term1: number | null;
  term2: number | null;
  year: number | null;
}

// Unrounded values. Round with round1() when showing them.
export function studentAverages(index: ScoreIndex, studentId: string): StudentAverages {
  const term1 = studentTermAverage(index, studentId, 1);
  const term2 = studentTermAverage(index, studentId, 2);
  return { term1, term2, year: yearAverage(term1, term2) };
}

// Class average of a list of student averages: students without an average yet are left out.
export function classAverage(values: Array<number | null>): number | null {
  const present = values.filter((value): value is number => value !== null);
  return present.length === 0 ? null : mean(present);
}

export const MIN_SCORE = 0;
export const MAX_SCORE = 10;

// Reads what a user typed into a score box. '' means "no score".
// Returns { ok: false } for anything that is not a number from 0 to 10.
export function parseScoreInput(text: string): { ok: true; value: number | null } | { ok: false } {
  const trimmed = text.trim().replace(',', '.');
  if (trimmed === '') return { ok: true, value: null };
  if (!/^\d+(\.\d+)?$/.test(trimmed)) return { ok: false };
  const value = Number(trimmed);
  if (value < MIN_SCORE || value > MAX_SCORE) return { ok: false };
  return { ok: true, value: round1(value) };
}

// Ranking from the year average: 8 and above Giỏi, 6.5 and above Khá, 5 and above Trung bình, below 5 Yếu.
export type RankTone = 'success' | 'brand' | 'warning' | 'danger';

export function rankOf(average: number): { label: string; tone: RankTone } {
  const shown = round1(average);
  if (shown >= 8) return { label: 'Giỏi', tone: 'success' };
  if (shown >= 6.5) return { label: 'Khá', tone: 'brand' };
  if (shown >= 5) return { label: 'Trung bình', tone: 'warning' };
  return { label: 'Yếu', tone: 'danger' };
}

// Term that is being taught now: học kỳ 2 runs from January to July, học kỳ 1 from August to December.
export function currentTerm(today = new Date()): 1 | 2 {
  return today.getMonth() <= 6 ? 2 : 1;
}

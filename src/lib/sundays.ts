import { addDays, format, startOfDay } from 'date-fns';

export const toISODate = (date: Date) => format(date, 'yyyy-MM-dd');

// The most recent Sunday that has already come (today when today is Sunday).
export function latestSunday(today = new Date()): Date {
  const day = startOfDay(today);
  return addDays(day, -day.getDay());
}

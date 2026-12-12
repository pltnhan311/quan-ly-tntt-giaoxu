export interface Rate {
  present: number;
  recorded: number;
}

export const ratePercent = (rate: Rate | null) =>
  rate && rate.recorded > 0 ? Math.round((rate.present / rate.recorded) * 100) : null;

// Attendance levels, shared by every page: from 80% good (green), from 50% fair (amber), below 50% low (red).
export type RateLevel = 'good' | 'fair' | 'low';

export const rateLevel = (percent: number): RateLevel => (percent >= 80 ? 'good' : percent >= 50 ? 'fair' : 'low');

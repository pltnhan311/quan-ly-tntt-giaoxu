import { cn } from '@/lib/utils';
import { Rate, RateLevel, rateLevel, ratePercent } from '@/lib/rate';

const barColor: Record<RateLevel, string> = { good: 'bg-success', fair: 'bg-warning', low: 'bg-destructive' };

// Attendance bar with the percentage next to it. "Chưa điểm danh" when nothing was recorded.
export function RateBar({ rate, className }: { rate: Rate | null; className?: string }) {
  const percent = ratePercent(rate);
  if (percent === null) {
    return <span className={cn('text-xs text-muted-foreground', className)}>Chưa điểm danh</span>;
  }
  return (
    <div className={cn('flex items-center gap-2', className)}>
      <div className="h-2 min-w-[48px] flex-1 overflow-hidden rounded-full bg-muted">
        <div className={cn('h-full rounded-full', barColor[rateLevel(percent)])} style={{ width: `${percent}%` }} />
      </div>
      <span className="w-10 text-right text-sm font-semibold tabular-nums">{percent}%</span>
    </div>
  );
}
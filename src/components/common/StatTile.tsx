import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { cn } from '@/lib/utils';

interface StatTileProps {
  label: string;
  value: ReactNode;
  hint?: string;
  icon: LucideIcon;
  // "alert" only for a number that needs attention.
  tone?: 'default' | 'alert';
  // When set, the tile works as a filter button; "active" marks the chosen filter.
  onClick?: () => void;
  active?: boolean;
}

export function StatTile({ label, value, hint, icon: Icon, tone = 'default', onClick, active = false }: StatTileProps) {
  const body = (
    <Card variant="elevated" className={cn('h-full hover:shadow-custom-lg', active && 'border-primary/60')}>
      <CardContent className="flex items-start justify-between gap-4 p-3 sm:p-5">
        <div className="min-w-0">
          <p className="line-clamp-2 text-xs text-muted-foreground sm:truncate sm:text-sm">{label}</p>
          <p className="mt-1 font-heading text-2xl font-semibold tabular-nums text-foreground sm:text-3xl">{value}</p>
          {hint && <p className="mt-1 truncate text-xs text-muted-foreground">{hint}</p>}
        </div>
        <div
          className={cn(
            'hidden h-10 w-10 shrink-0 items-center justify-center rounded-lg sm:flex',
            tone === 'alert' ? 'bg-destructive/10 text-destructive' : 'bg-secondary text-primary',
          )}
        >
          <Icon className="h-5 w-5" />
        </div>
      </CardContent>
    </Card>
  );
  if (!onClick) return body;
  return (
    <button type="button" onClick={onClick} aria-pressed={active} className="rounded-xl text-left">
      {body}
    </button>
  );
}
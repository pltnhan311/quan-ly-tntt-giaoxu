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
}

export function StatTile({ label, value, hint, icon: Icon, tone = 'default' }: StatTileProps) {
  return (
    <Card variant="elevated" className="hover:shadow-custom-lg">
      <CardContent className="flex items-start justify-between gap-4 p-5">
        <div className="min-w-0">
          <p className="truncate text-sm text-muted-foreground">{label}</p>
          <p className="mt-1 font-heading text-3xl font-semibold tabular-nums text-foreground">{value}</p>
          {hint && <p className="mt-1 truncate text-xs text-muted-foreground">{hint}</p>}
        </div>
        <div
          className={cn(
            'flex h-10 w-10 shrink-0 items-center justify-center rounded-lg',
            tone === 'alert' ? 'bg-destructive/10 text-destructive' : 'bg-secondary text-primary',
          )}
        >
          <Icon className="h-5 w-5" />
        </div>
      </CardContent>
    </Card>
  );
}
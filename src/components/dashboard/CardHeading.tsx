import { LucideIcon } from 'lucide-react';
import { CardDescription, CardTitle } from '@/components/ui/card';
import { cn } from '@/lib/utils';

// Card title with the same soft icon tile the stat cards use.
export function CardHeading({ icon: Icon, title, description, gold = false }: {
  icon: LucideIcon;
  title: string;
  description?: string;
  gold?: boolean;
}) {
  return (
    <div className="flex items-center gap-3">
      <div className={cn('flex h-10 w-10 shrink-0 items-center justify-center rounded-xl', gold ? 'bg-accent/20 text-accent' : 'bg-primary/10 text-primary')}>
        <Icon className="h-5 w-5" />
      </div>
      <div className="min-w-0">
        <CardTitle className="font-heading text-lg">{title}</CardTitle>
        {description && <CardDescription>{description}</CardDescription>}
      </div>
    </div>
  );
}
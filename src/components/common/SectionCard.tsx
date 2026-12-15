import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import { IconTile } from './IconTile';

interface SectionCardProps {
  title?: string;
  description?: ReactNode;
  icon?: LucideIcon;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
  contentClassName?: string;
}

// A content block: white card, 16px title with optional icon, description, actions on the right.
export function SectionCard({ title, description, icon, actions, children, className, contentClassName }: SectionCardProps) {
  const hasHeader = title || description || actions;
  return (
    <Card variant="elevated" className={className}>
      {hasHeader && (
        <CardHeader className="flex flex-row items-start justify-between gap-4 space-y-0 pb-4">
          <div className="flex min-w-0 items-center gap-3">
            {icon && <IconTile icon={icon} />}
            <div className="min-w-0">
              {title && <CardTitle>{title}</CardTitle>}
              {description && <CardDescription className="mt-1">{description}</CardDescription>}
            </div>
          </div>
          {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
        </CardHeader>
      )}
      <CardContent className={cn(!hasHeader && 'pt-6', contentClassName)}>{children}</CardContent>
    </Card>
  );
}
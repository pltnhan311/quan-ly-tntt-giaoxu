import type { ReactNode } from 'react';
import { Card, CardContent } from '@/components/ui/card';

// The filter card at the top of a list page: white card, 16px padding. Search, selects and the
// page's actions go inside, so nothing else on the page repeats the filter.
export function FilterBar({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <Card variant="elevated" className={className}>
      <CardContent className="p-4">{children}</CardContent>
    </Card>
  );
}

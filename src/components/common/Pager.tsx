import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Pagination, PaginationContent, PaginationEllipsis, PaginationItem } from '@/components/ui/pagination';

interface PagerProps {
  page: number;
  totalPages: number;
  onChange: (page: number) => void;
  // "compact" = ‹ 2/6 › for the top of a list; "full" = Trước · 1 2 3 … 6 · Sau for the bottom.
  variant?: 'compact' | 'full';
}

// Pages to show: first, last, the current one and its neighbours, with gaps as "…".
function pageList(page: number, total: number): Array<number | 'gap'> {
  const pages = new Set([1, total, page - 1, page, page + 1].filter(p => p >= 1 && p <= total));
  const sorted = [...pages].sort((a, b) => a - b);
  const result: Array<number | 'gap'> = [];
  sorted.forEach((p, i) => {
    if (i > 0 && p - sorted[i - 1] > 1) result.push('gap');
    result.push(p);
  });
  return result;
}

// Shared pager built on the shadcn/ui Pagination layout, with buttons (pages are client-side).
export function Pager({ page, totalPages, onChange, variant = 'full' }: PagerProps) {
  if (totalPages <= 1) return null;
  const compact = variant === 'compact';
  return (
    <Pagination className="mx-0 w-auto justify-start">
      <PaginationContent>
        <PaginationItem>
          <Button
            variant="outline"
            size={compact ? 'icon' : 'sm'}
            className={compact ? 'h-8 w-8' : undefined}
            onClick={() => onChange(page - 1)}
            disabled={page <= 1}
            aria-label="Trang trước"
          >
            <ChevronLeft aria-hidden="true" />
            {!compact && 'Trước'}
          </Button>
        </PaginationItem>
        {compact ? (
          <PaginationItem>
            <span className="min-w-[3.5rem] text-center text-sm text-muted-foreground">{page}/{totalPages}</span>
          </PaginationItem>
        ) : (
          pageList(page, totalPages).map((item, index) => (
            <PaginationItem key={item === 'gap' ? `gap-${index}` : item}>
              {item === 'gap' ? (
                <PaginationEllipsis />
              ) : (
                <Button
                  variant={item === page ? 'outline' : 'ghost'}
                  size="sm"
                  className="h-9 min-w-9 px-2"
                  onClick={() => onChange(item)}
                  aria-current={item === page ? 'page' : undefined}
                  aria-label={`Trang ${item}`}
                >
                  {item}
                </Button>
              )}
            </PaginationItem>
          ))
        )}
        <PaginationItem>
          <Button
            variant="outline"
            size={compact ? 'icon' : 'sm'}
            className={compact ? 'h-8 w-8' : undefined}
            onClick={() => onChange(page + 1)}
            disabled={page >= totalPages}
            aria-label="Trang sau"
          >
            {!compact && 'Sau'}
            <ChevronRight aria-hidden="true" />
          </Button>
        </PaginationItem>
      </PaginationContent>
    </Pagination>
  );
}
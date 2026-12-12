import { Link } from 'react-router-dom';
import { format } from 'date-fns';
import { vi } from 'date-fns/locale';
import { CalendarDays } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { ParishEvent } from '@/hooks/useSchedule';
import { CardHeading } from './CardHeading';

export function UpcomingEventsCard({ events, delay = 0 }: { events: ParishEvent[]; delay?: number }) {
  return (
    <Card variant="elevated" className="animate-fade-in" style={{ animationDelay: `${delay}ms` }}>
      <CardHeader className="flex flex-row items-start justify-between gap-3 space-y-0">
        <CardHeading icon={CalendarDays} gold title="Sự kiện sắp tới" description="Trong 7 ngày tới" />
        <Button variant="outline" asChild>
          <Link to="/schedule">Xem lịch</Link>
        </Button>
      </CardHeader>
      <CardContent>
        {events.length ? (
          <div className="space-y-3">
            {events.map(event => {
              const date = new Date(`${event.event_date}T00:00:00`);
              return (
                <div key={event.id} className="flex items-center gap-4 rounded-xl border border-border/80 bg-background/60 p-3">
                  <div className="flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-lg bg-primary/10 text-primary">
                    <span className="text-lg font-bold leading-none">{format(date, 'dd')}</span>
                    <span className="mt-0.5 text-[10px] font-semibold uppercase leading-none text-muted-foreground">{format(date, 'MMM', { locale: vi })}</span>
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold">{event.title}</p>
                    <p className="truncate text-xs text-muted-foreground">
                      {format(date, 'EEEE', { locale: vi })} · {event.start_time?.slice(0, 5) || 'Cả ngày'}
                      {event.location ? ` · ${event.location}` : ''}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">Chưa có sự kiện sắp tới.</p>
        )}
      </CardContent>
    </Card>
  );
}
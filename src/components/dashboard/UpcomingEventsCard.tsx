import { Link } from 'react-router-dom';
import { format } from 'date-fns';
import { vi } from 'date-fns/locale';
import { CalendarDays } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { SectionCard } from '@/components/common/SectionCard';
import { ParishEvent } from '@/hooks/useSchedule';

export function UpcomingEventsCard({ events }: { events: ParishEvent[] }) {
  return (
    <SectionCard
      icon={CalendarDays}
      title="Sự kiện sắp tới"
      description="Trong 7 ngày tới"
      actions={<Button variant="outline" asChild><Link to="/schedule">Xem lịch</Link></Button>}
    >
      {events.length ? (
        <div className="divide-y">
          {events.map(event => {
            const date = new Date(`${event.event_date}T00:00:00`);
            return (
              <div key={event.id} className="flex items-center gap-4 py-3 first:pt-0 last:pb-0">
                <div className="flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-lg bg-muted">
                  <span className="font-heading text-lg font-semibold leading-none">{format(date, 'dd')}</span>
                  <span className="mt-0.5 text-[10px] font-medium uppercase leading-none text-muted-foreground">{format(date, 'MMM', { locale: vi })}</span>
                </div>
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{event.title}</p>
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
    </SectionCard>
  );
}
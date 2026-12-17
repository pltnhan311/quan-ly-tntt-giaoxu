import { useState } from 'react';
import { addDays, format, isSameDay, parseISO } from 'date-fns';
import { vi } from 'date-fns/locale';
import { CalendarDays, Check, ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { latestSunday, toISODate } from '@/lib/sundays';


interface SundayPickerProps {
  value: string; // yyyy-MM-dd
  onChange: (value: string) => void;
  // Sundays that already have attendance for the selected class (yyyy-MM-dd).
  recordedDates?: Set<string>;
}

// One control for the Sunday: ‹ previous week · date (opens a calendar) · next week ›.
// Only Sundays up to the latest one can be picked, so attendance is never saved ahead of time.
export function SundayPicker({ value, onChange, recordedDates }: SundayPickerProps) {
  const [open, setOpen] = useState(false);
  const selected = parseISO(value);
  const last = latestSunday();
  const isLatest = !selected || selected >= last;
  const recorded = recordedDates?.has(value);

  const move = (weeks: number) => {
    const next = addDays(selected, weeks * 7);
    if (next > last) return;
    onChange(toISODate(next));
  };

  return (
    <div className="flex items-center gap-2">
      <Button variant="outline" size="icon" onClick={() => move(-1)} aria-label="Chủ nhật tuần trước">
        <ChevronLeft />
      </Button>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button variant="outline" className="min-w-[190px] justify-start font-normal" aria-label="Chọn Chủ nhật">
            <CalendarDays className="text-muted-foreground" />
            <span className="font-medium">CN {format(selected, 'dd/MM/yyyy')}</span>
            {recorded && <Check className="ml-auto text-success" aria-label="Đã điểm danh" />}
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-auto p-0" align="start">
          <Calendar
            mode="single"
            locale={vi}
            weekStartsOn={1}
            selected={selected}
            defaultMonth={selected}
            onSelect={date => {
              if (date) {
                onChange(toISODate(date));
                setOpen(false);
              }
            }}
            disabled={date => date.getDay() !== 0 || date > last}
            modifiers={{ recorded: date => !!recordedDates?.has(toISODate(date)) }}
            modifiersClassNames={{
              recorded: 'relative after:absolute after:bottom-1 after:left-1/2 after:h-1 after:w-1 after:-translate-x-1/2 after:rounded-full after:bg-success',
            }}
          />
          <div className="flex items-center gap-2 border-t px-3 py-2 text-xs text-muted-foreground">
            <span className="h-1.5 w-1.5 rounded-full bg-success" aria-hidden="true" />
            Đã điểm danh
          </div>
        </PopoverContent>
      </Popover>
      <Button variant="outline" size="icon" onClick={() => move(1)} disabled={isLatest} aria-label="Chủ nhật tuần sau">
        <ChevronRight />
      </Button>
      {!isSameDay(selected, last) && (
        <Button variant="ghost" onClick={() => onChange(toISODate(last))}>Chủ nhật gần nhất</Button>
      )}
    </div>
  );
}
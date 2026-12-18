import { useMemo, useState } from 'react';
import { toast } from 'sonner';
import { addDays, addMonths, endOfMonth, format, isSameDay, startOfMonth, startOfWeek } from 'date-fns';
import { vi } from 'date-fns/locale';
import { CalendarDays, ChevronLeft, ChevronRight, Clock, Loader2, MapPin, Plus } from 'lucide-react';
import { MainLayout } from '@/components/layout/MainLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { useAuth } from '@/contexts/AuthContext';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { useCreateParishEvent, useDeleteParishEvent, useParishEvents, useUpdateParishEvent } from '@/hooks/useSchedule';

const toTime = (value: string) => value.slice(0, 5);

const emptyEventForm = () => ({
  title: '',
  event_date: format(new Date(), 'yyyy-MM-dd'),
  start_time: '',
  end_time: '',
  location: '',
  description: '',
});

export default function Schedule() {
  const { userRole } = useAuth();
  const isAdmin = userRole === 'admin';
  const [view, setView] = useState<'week' | 'month'>('week');
  const [cursor, setCursor] = useState(new Date());
  const [eventOpen, setEventOpen] = useState(false);
  const [editingEventId, setEditingEventId] = useState<string | null>(null);
  const { data: events, isLoading: eventsLoading, isError: eventsError } = useParishEvents();
  const createEvent = useCreateParishEvent();
  const updateEvent = useUpdateParishEvent();
  const deleteEvent = useDeleteParishEvent();
  const [eventForm, setEventForm] = useState(emptyEventForm);
  const [eventToDelete, setEventToDelete] = useState<{ id: string; title: string } | null>(null);

  const days = useMemo(() => {
    if (view === 'week') {
      const start = startOfWeek(cursor, { weekStartsOn: 1 });
      return Array.from({ length: 7 }, (_, index) => addDays(start, index));
    }
    return Array.from({ length: endOfMonth(cursor).getDate() }, (_, index) => addDays(startOfMonth(cursor), index));
  }, [cursor, view]);

  const shiftCursor = (amount: number) => setCursor(current => view === 'week' ? addDays(current, amount * 7) : addMonths(current, amount));
  const title = view === 'week'
    ? `${format(days[0], 'dd/MM')} - ${format(days[6], 'dd/MM/yyyy')}`
    : format(cursor, 'MMMM yyyy', { locale: vi });

  const getDayItems = (day: Date) =>
    (events || [])
      .filter(event => isSameDay(new Date(`${event.event_date}T00:00:00`), day))
      .map(event => ({
        id: event.id,
        title: event.title,
        start: event.start_time ? toTime(event.start_time) : '',
        end: event.end_time ? toTime(event.end_time) : '',
        note: event.location || event.description,
      }))
      .sort((a, b) => a.start.localeCompare(b.start));

  const handleCreateEvent = () => {
    if (!eventForm.title || !eventForm.event_date) return;
    // Empty time inputs must be null; the DB columns are of type time.
    const payload = { ...eventForm, start_time: eventForm.start_time || null, end_time: eventForm.end_time || null };
    if (payload.start_time && payload.end_time && payload.end_time <= payload.start_time) {
      toast.error('Giờ kết thúc phải sau giờ bắt đầu (kiểm tra AM/PM)');
      return;
    }
    const onSuccess = () => { setEventOpen(false); setEditingEventId(null); setEventForm(emptyEventForm()); };
    if (editingEventId) updateEvent.mutate({ id: editingEventId, ...payload }, { onSuccess });
    else createEvent.mutate(payload, { onSuccess });
  };

  return (
    <MainLayout title="Lịch sinh hoạt" subtitle="Các sự kiện chung của xứ đoàn">
      <div className="space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2">
            <Button variant="outline" size="icon" onClick={() => shiftCursor(-1)} aria-label="Khoảng thời gian trước"><ChevronLeft className="h-4 w-4" /></Button>
            <Button variant="outline" size="icon" onClick={() => setCursor(new Date())} aria-label="Về hôm nay"><CalendarDays className="h-4 w-4" /></Button>
            <Button variant="outline" size="icon" onClick={() => shiftCursor(1)} aria-label="Khoảng thời gian sau"><ChevronRight className="h-4 w-4" /></Button>
            <h2 className="ml-2 font-heading text-lg font-semibold capitalize">{title}</h2>
          </div>
          <div className="flex flex-wrap gap-2">
            <Tabs value={view} onValueChange={(value) => setView(value as 'week' | 'month')}>
              <TabsList><TabsTrigger value="week">Tuần</TabsTrigger><TabsTrigger value="month">Tháng</TabsTrigger></TabsList>
            </Tabs>
            {isAdmin && (
              <Dialog open={eventOpen} onOpenChange={setEventOpen}>
                <DialogTrigger asChild>
                  <Button onClick={() => { setEditingEventId(null); setEventForm(emptyEventForm()); }}>
                    <Plus className="mr-2 h-4 w-4" />Sự kiện chung
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader><DialogTitle>{editingEventId ? 'Sửa sự kiện chung' : 'Thêm sự kiện chung'}</DialogTitle></DialogHeader>
                  <div className="space-y-4 py-3">
                    <div className="space-y-2"><Label>Tên sự kiện</Label><Input value={eventForm.title} onChange={event => setEventForm({ ...eventForm, title: event.target.value })} placeholder="Ví dụ: Thánh lễ khai giảng" /></div>
                    <div className="space-y-2"><Label>Ngày</Label><Input type="date" value={eventForm.event_date} onChange={event => setEventForm({ ...eventForm, event_date: event.target.value })} /></div>
                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-2"><Label>Bắt đầu</Label><Input type="time" value={eventForm.start_time} onChange={event => setEventForm({ ...eventForm, start_time: event.target.value })} /></div>
                      <div className="space-y-2"><Label>Kết thúc</Label><Input type="time" value={eventForm.end_time} onChange={event => setEventForm({ ...eventForm, end_time: event.target.value })} /></div>
                    </div>
                    <div className="space-y-2"><Label>Địa điểm</Label><Input value={eventForm.location} onChange={event => setEventForm({ ...eventForm, location: event.target.value })} placeholder="Ví dụ: Nhà thờ Xóm Chiếu" /></div>
                    <div className="space-y-2"><Label>Ghi chú</Label><Input value={eventForm.description} onChange={event => setEventForm({ ...eventForm, description: event.target.value })} /></div>
                  </div>
                  <DialogFooter>
                    <Button variant="outline" onClick={() => setEventOpen(false)}>Hủy</Button>
                    <Button onClick={handleCreateEvent} disabled={createEvent.isPending || updateEvent.isPending}>
                      {(createEvent.isPending || updateEvent.isPending) && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Lưu sự kiện
                    </Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            )}
          </div>
        </div>

        {eventsError && (
          <Card className="border-destructive/30 bg-destructive/5">
            <CardContent className="py-5">
              <p className="font-medium text-destructive">Không thể tải dữ liệu lịch.</p>
              <p className="mt-1 text-sm text-muted-foreground">Hãy kiểm tra migration lịch trên Supabase rồi tải lại trang.</p>
            </CardContent>
          </Card>
        )}

        {eventsLoading ? (
          <Card><CardContent className="flex justify-center py-14"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /></CardContent></Card>
        ) : view === 'week' ? (
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
            {days.map(day => <DayCard key={day.toISOString()} day={day} items={getDayItems(day)} />)}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {days.map(day => <DayCard key={day.toISOString()} day={day} items={getDayItems(day)} compact />)}
          </div>
        )}

        <Card>
          <CardHeader><CardTitle className="text-base">Tất cả sự kiện chung</CardTitle></CardHeader>
          <CardContent>
            {events?.length ? (
              <div className="space-y-2">
                {events.map(event => (
                  <div key={event.id} className="flex items-center justify-between gap-3 rounded-lg border p-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">{event.title}</p>
                      <p className="text-xs text-muted-foreground">
                        {format(new Date(`${event.event_date}T00:00:00`), 'dd/MM/yyyy')}
                        {event.start_time && ` · ${toTime(event.start_time)}`}
                        {event.location && ` · ${event.location}`}
                      </p>
                    </div>
                    {isAdmin && (
                      <div className="flex shrink-0 gap-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            setEditingEventId(event.id);
                            setEventForm({
                              title: event.title,
                              event_date: event.event_date,
                              start_time: event.start_time ? toTime(event.start_time) : '',
                              end_time: event.end_time ? toTime(event.end_time) : '',
                              location: event.location || '',
                              description: event.description || '',
                            });
                            setEventOpen(true);
                          }}
                        >
                          Sửa
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-destructive hover:text-destructive"
                          onClick={() => setEventToDelete({ id: event.id, title: event.title })}
                        >
                          Xóa
                        </Button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">Chưa có sự kiện chung.</p>
            )}
          </CardContent>
        </Card>
      </div>
      <AlertDialog open={!!eventToDelete} onOpenChange={open => !open && setEventToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Xóa sự kiện "{eventToDelete?.title}"?</AlertDialogTitle>
            <AlertDialogDescription>Sự kiện sẽ bị xóa khỏi lịch của cả xứ đoàn. Không thể hoàn tác.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Hủy</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={() => { if (eventToDelete) deleteEvent.mutate(eventToDelete.id); setEventToDelete(null); }}
            >
              Xóa sự kiện
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </MainLayout>
  );
}

function DayCard({ day, items, compact = false }: { day: Date; items: Array<{ id: string; title: string; start: string; end: string; note?: string | null }>; compact?: boolean }) {
  return (
    <Card className={isSameDay(day, new Date()) ? 'border-primary/30 bg-secondary' : ''}>
      <CardHeader className={compact ? 'p-4 pb-2' : 'pb-3'}>
        <CardTitle className="flex items-center justify-between text-sm">
          <span>{format(day, 'EEEE', { locale: vi })}</span>
          <span className="text-muted-foreground">{format(day, 'dd/MM')}</span>
        </CardTitle>
      </CardHeader>
      <CardContent className={compact ? 'p-4 pt-1' : 'pt-0'}>
        {items.length ? (
          <div className="space-y-2">
            {items.map(item => (
              <div key={item.id} className="rounded-lg border border-primary/30 bg-secondary px-3 py-2">
                <p className="font-medium leading-5">{item.title}</p>
                {(item.start || item.end) && (
                  <p className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
                    <Clock className="h-3 w-3" />{item.start}{item.end && ` - ${item.end}`}
                  </p>
                )}
                {item.note && <p className="mt-1 flex items-center gap-1 truncate text-xs text-muted-foreground"><MapPin className="h-3 w-3 shrink-0" />{item.note}</p>}
              </div>
            ))}
          </div>
        ) : (
          <p className="py-2 text-xs text-muted-foreground">Không có sự kiện</p>
        )}
      </CardContent>
    </Card>
  );
}

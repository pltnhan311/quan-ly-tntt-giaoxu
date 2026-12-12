import { useEffect, useState } from 'react';
import { Clock, Loader2, Save } from 'lucide-react';
import { MainLayout } from '@/components/layout/MainLayout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';
import {
  DEFAULT_PARISH_SETTINGS,
  ParishSettings,
  WEEKDAY_OPTIONS,
  formatSessionTime,
  useParishSettings,
  useUpdateParishSettings,
} from '@/hooks/useParishSettings';

const toInputTime = (value: string) => value.slice(0, 5);

export default function Settings() {
  const { data: settings, isLoading, isError } = useParishSettings();
  const updateSettings = useUpdateParishSettings();
  const [form, setForm] = useState<ParishSettings>(DEFAULT_PARISH_SETTINGS);

  useEffect(() => {
    if (settings) {
      setForm({
        session_weekday: settings.session_weekday,
        session_start: toInputTime(settings.session_start),
        session_end: toInputTime(settings.session_end),
      });
    }
  }, [settings]);

  const handleSave = () => {
    if (!form.session_start || !form.session_end) {
      toast.error('Vui lòng nhập giờ bắt đầu và kết thúc');
      return;
    }
    if (form.session_end <= form.session_start) {
      toast.error('Giờ kết thúc phải sau giờ bắt đầu (kiểm tra AM/PM)');
      return;
    }
    updateSettings.mutate(form);
  };

  return (
    <MainLayout title="Cài đặt hệ thống" subtitle="Cấu hình chung cho toàn xứ đoàn">
      <div className="max-w-3xl space-y-6">
        <Card variant="elevated">
          <CardHeader>
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent/20 text-accent">
                <Clock className="h-5 w-5" />
              </div>
              <div>
                <CardTitle>Giờ sinh hoạt</CardTitle>
                <CardDescription>Áp dụng chung cho tất cả chi đoàn trong xứ đoàn.</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-5">
            {isError && (
              <p className="rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive">
                Không tải được cài đặt. Hãy kiểm tra migration cài đặt trên Supabase.
              </p>
            )}
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-2">
                <Label>Ngày</Label>
                <Select
                  value={String(form.session_weekday)}
                  onValueChange={value => setForm({ ...form, session_weekday: Number(value) })}
                  disabled={isLoading}
                >
                  <SelectTrigger className="h-11"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {WEEKDAY_OPTIONS.map(day => (
                      <SelectItem key={day.value} value={String(day.value)}>{day.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Bắt đầu</Label>
                <Input type="time" className="h-11" value={form.session_start} disabled={isLoading}
                  onChange={event => setForm({ ...form, session_start: event.target.value })} />
              </div>
              <div className="space-y-2">
                <Label>Kết thúc</Label>
                <Input type="time" className="h-11" value={form.session_end} disabled={isLoading}
                  onChange={event => setForm({ ...form, session_end: event.target.value })} />
              </div>
            </div>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm text-muted-foreground">
                Hiển thị: <span className="font-semibold text-foreground">{form.session_start && form.session_end ? formatSessionTime(form) : '-'}</span>
              </p>
              <Button variant="gold" className="h-11" onClick={handleSave} disabled={isLoading || updateSettings.isPending}>
                {updateSettings.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                Lưu giờ sinh hoạt
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </MainLayout>
  );
}
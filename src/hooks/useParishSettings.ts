import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';

export interface ParishSettings {
  session_weekday: number;
  session_start: string;
  session_end: string;
}

// Used until the settings row is loaded (and if the migration has not been run yet).
export const DEFAULT_PARISH_SETTINGS: ParishSettings = {
  session_weekday: 0,
  session_start: '09:00',
  session_end: '10:30',
};

export const WEEKDAY_OPTIONS = [
  { value: 0, label: 'Chúa Nhật', short: 'CN' },
  { value: 1, label: 'Thứ Hai', short: 'T2' },
  { value: 2, label: 'Thứ Ba', short: 'T3' },
  { value: 3, label: 'Thứ Tư', short: 'T4' },
  { value: 4, label: 'Thứ Năm', short: 'T5' },
  { value: 5, label: 'Thứ Sáu', short: 'T6' },
  { value: 6, label: 'Thứ Bảy', short: 'T7' },
];

const shortTime = (value: string) => {
  const [hours, minutes] = value.split(':');
  return `${Number(hours)}:${minutes}`;
};

// "CN | 9:00 - 10:30"
export const formatSessionTime = (settings: ParishSettings) =>
  `${WEEKDAY_OPTIONS.find(day => day.value === settings.session_weekday)?.short ?? 'CN'} | ${shortTime(settings.session_start)} - ${shortTime(settings.session_end)}`;

export function useParishSettings() {
  return useQuery({
    queryKey: ['parish-settings'],
    staleTime: 5 * 60_000,
    queryFn: async (): Promise<ParishSettings> => {
      const { data, error } = await supabase
        .from('parish_settings')
        .select('session_weekday, session_start, session_end')
        .maybeSingle();
      if (error) throw error;
      return data ?? DEFAULT_PARISH_SETTINGS;
    },
  });
}

// The shared session time as text, with the default while loading.
export function useSessionTimeLabel() {
  const { data } = useParishSettings();
  return formatSessionTime(data ?? DEFAULT_PARISH_SETTINGS);
}

export function useUpdateParishSettings() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (settings: ParishSettings) => {
      const { error } = await supabase.from('parish_settings').update(settings).eq('id', true);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['parish-settings'] });
      toast.success('Đã lưu giờ sinh hoạt');
    },
    onError: (error) => {
      console.error('Error updating parish settings:', error);
      toast.error('Không thể lưu giờ sinh hoạt');
    },
  });
}
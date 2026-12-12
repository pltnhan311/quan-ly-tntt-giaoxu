import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

export interface ParishEvent {
  id: string;
  title: string;
  description: string | null;
  event_date: string;
  start_time: string | null;
  end_time: string | null;
  location: string | null;
}

export function useParishEvents() {
  return useQuery({
    queryKey: ['parish-events'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('parish_events')
        .select('id, title, description, event_date, start_time, end_time, location')
        .order('event_date')
        .order('start_time');
      if (error) throw error;
      return (data || []) as ParishEvent[];
    },
  });
}

export function useCreateParishEvent() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (event: Omit<ParishEvent, 'id'>) => {
      const { data, error } = await supabase.from('parish_events').insert(event).select().single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['parish-events'] });
      toast.success('Đã thêm sự kiện');
    },
    onError: () => toast.error('Không thể thêm sự kiện'),
  });
}

export function useUpdateParishEvent() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...event }: Partial<ParishEvent> & { id: string }) => {
      const { data, error } = await supabase.from('parish_events').update(event).eq('id', id).select().single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['parish-events'] }); toast.success('Đã cập nhật sự kiện'); },
    onError: () => toast.error('Không thể cập nhật sự kiện'),
  });
}

export function useDeleteParishEvent() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('parish_events').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['parish-events'] }); toast.success('Đã xóa sự kiện'); },
    onError: () => toast.error('Không thể xóa sự kiện'),
  });
}

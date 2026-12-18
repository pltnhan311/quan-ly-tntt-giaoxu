import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

export interface AcademicYear {
  id: string;
  name: string;
  start_date: string;
  end_date: string;
  term1_start: string | null;
  term1_end: string | null;
  term2_start: string | null;
  term2_end: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export function useAcademicYears() {
  return useQuery({
    queryKey: ['academic-years'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('academic_years')
        .select('*')
        .order('start_date', { ascending: false });

      if (error) {
        throw error;
      }

      return data as AcademicYear[];
    },
  });
}

export function useActiveAcademicYear() {
  return useQuery({
    queryKey: ['academic-year', 'active'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('academic_years')
        .select('*')
        .eq('is_active', true)
        .maybeSingle();

      if (error) {
        throw error;
      }

      return data as AcademicYear | null;
    },
  });
}

export function useCreateAcademicYear() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (academicYear: { name: string; start_date: string; end_date: string; is_active?: boolean; term1_start?: string | null; term1_end?: string | null; term2_start?: string | null; term2_end?: string | null }) => {
      const { data, error } = await supabase
        .from('academic_years')
        .insert(academicYear)
        .select()
        .single();

      if (error) {
        throw error;
      }

      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['academic-years'] });
      toast.success('Đã tạo năm học thành công');
    },
    onError: (error) => {
      console.error('Error creating academic year:', error);
      toast.error('Không thể tạo năm học');
    },
  });
}

export function useUpdateAcademicYear() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, ...updates }: Partial<AcademicYear> & { id: string }) => {
      const { data, error } = await supabase
        .from('academic_years')
        .update(updates)
        .eq('id', id)
        .select()
        .single();

      if (error) {
        throw error;
      }

      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['academic-years'] });
      toast.success('Đã cập nhật năm học thành công');
    },
    onError: (error) => {
      console.error('Error updating academic year:', error);
      toast.error('Không thể cập nhật năm học');
    },
  });
}

export function useDeleteAcademicYear() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from('academic_years')
        .delete()
        .eq('id', id);

      if (error) {
        throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['academic-years'] });
      toast.success('Đã xóa năm học thành công');
    },
    onError: (error: { code?: string }) => {
      console.error('Error deleting academic year:', error);
      // 23503 = still referenced: a class of this year already has students, attendance, scores or materials.
      toast.error(
        error?.code === '23503'
          ? 'Không thể xóa niên khóa đã có dữ liệu (đoàn viên, điểm danh, điểm số hoặc tài liệu).'
          : 'Không thể xóa niên khóa'
      );
    },
  });
}

export function useAcademicYearCounts() {
  return useQuery({
    queryKey: ['academic-year-counts'],
    queryFn: async () => {
      const { data, error } = await supabase.rpc('get_academic_year_counts');
      if (error) throw error;
      return new Map((data ?? []).map(row => [row.academic_year_id, {
        classCount: Number(row.class_count),
        studentCount: Number(row.student_count),
      }]));
    },
  });
}

export function useSetActiveAcademicYear() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.rpc('set_active_academic_year', { _year_id: id });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['academic-years'] });
      queryClient.invalidateQueries({ queryKey: ['academic-year'] });
      toast.success('Đã đổi niên khóa hoạt động');
    },
    onError: (error) => {
      console.error('Error activating academic year:', error);
      toast.error('Không thể đổi niên khóa hoạt động');
    },
  });
}
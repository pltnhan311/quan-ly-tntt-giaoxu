import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

export interface ClassInfo {
  id: string;
  name: string;
  academic_year_id: string;
  branch_id: string | null;
  description: string | null;
  schedule: string | null;
  created_at: string;
  updated_at: string;
  academic_years?: {
    id: string;
    name: string;
  } | null;
  branches?: {
    id: string;
    name: string;
  } | null;
  class_catechists?: {
    id: string;
    is_primary: boolean;
    catechists: {
      id: string;
      name: string;
      is_active?: boolean;
    };
  }[];
  students?: { count: number }[];
}

// A catechist who has left (is_active = false) is no longer shown as in charge of a class.
// Their assignment is kept, so it comes back if they are restored.
function keepActiveCatechists<T extends { class_catechists?: Array<{ catechists: { is_active?: boolean } | null }> }>(cls: T): T {
  return {
    ...cls,
    class_catechists: cls.class_catechists?.filter(cc => cc.catechists?.is_active !== false),
  };
}

export function useClasses(academicYearId?: string, branchId?: string) {
  return useQuery({
    queryKey: ['classes', academicYearId, branchId],
    queryFn: async () => {
      let query = supabase
        .from('classes')
        .select(`
          *,
          academic_years (
            id,
            name
          ),
          branches (
            id,
            name
          ),
          class_catechists (
            id,
            is_primary,
            catechists (
              id,
              name,
              is_active
            )
          ),
          students (count)
        `)
        .order('name');

      // Count only students still in the class (not those who left).
      query = query.eq('students.is_active', true);

      if (academicYearId) {
        query = query.eq('academic_year_id', academicYearId);
      }

      if (branchId) {
        query = query.eq('branch_id', branchId);
      }

      const { data, error } = await query;

      if (error) {
        throw error;
      }

      return (data as ClassInfo[]).map(keepActiveCatechists);
    },
  });
}

export function useClass(id: string) {
  return useQuery({
    queryKey: ['class', id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('classes')
        .select(`
          *,
          academic_years (
            id,
            name
          ),
          class_catechists (
            id,
            is_primary,
            catechists (
              id,
              name,
              phone,
              email,
              is_active
            )
          )
        `)
        .eq('id', id)
        .maybeSingle();

      if (error) {
        throw error;
      }

      return data ? keepActiveCatechists(data) : data;
    },
    enabled: !!id,
  });
}

export function useCreateClass() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (classData: { name: string; academic_year_id: string; branch_id?: string | null; description?: string; schedule?: string }) => {
      const { data, error } = await supabase
        .from('classes')
        .insert(classData)
        .select()
        .single();

      if (error) {
        throw error;
      }

      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['classes'] });
      toast.success('Đã tạo lớp học thành công');
    },
    onError: (error) => {
      console.error('Error creating class:', error);
      toast.error('Không thể tạo lớp học');
    },
  });
}

export function useUpdateClass() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, ...updates }: { id: string; name?: string; description?: string; schedule?: string; academic_year_id?: string; branch_id?: string | null }) => {
      const { data, error } = await supabase
        .from('classes')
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
      queryClient.invalidateQueries({ queryKey: ['classes'] });
      toast.success('Đã cập nhật lớp học thành công');
    },
    onError: (error) => {
      console.error('Error updating class:', error);
      toast.error('Không thể cập nhật lớp học');
    },
  });
}

// Only an empty class can be deleted. The database function refuses otherwise and its error
// message says why (students, attendance, scores or materials exist).
export function useDeleteClass() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.rpc('delete_empty_class', { p_class_id: id });

      if (error) {
        throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['classes'] });
      toast.success('Đã xóa chi đoàn');
    },
    onError: (error: Error) => {
      console.error('Error deleting class:', error);
      toast.error(error.message || 'Không thể xóa chi đoàn');
    },
  });
}

export function useAssignCatechist() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ classId, catechistId, isPrimary = false }: { classId: string; catechistId: string; isPrimary?: boolean }) => {
      const { data, error } = await supabase
        .from('class_catechists')
        .insert({
          class_id: classId,
          catechist_id: catechistId,
          is_primary: isPrimary,
        })
        .select()
        .single();

      if (error) {
        throw error;
      }

      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['classes'] });
      queryClient.invalidateQueries({ queryKey: ['class'] });
      toast.success('Đã gán giáo lý viên thành công');
    },
    onError: (error) => {
      console.error('Error assigning catechist:', error);
      if ((error as { code?: string }).code === '23505') {
        toast.error('Giáo lý viên này đã được gán vào một lớp khác');
      } else {
        toast.error('Không thể gán giáo lý viên');
      }
    },
  });
}

export function useRemoveCatechist() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ classId, catechistId }: { classId: string; catechistId: string }) => {
      const { error } = await supabase
        .from('class_catechists')
        .delete()
        .eq('class_id', classId)
        .eq('catechist_id', catechistId);

      if (error) {
        throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['classes'] });
      queryClient.invalidateQueries({ queryKey: ['class'] });
      toast.success('Đã xóa giáo lý viên khỏi lớp');
    },
    onError: (error) => {
      console.error('Error removing catechist:', error);
      toast.error('Không thể xóa giáo lý viên');
    },
  });
}

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { compareByGivenName } from '@/lib/names';
import { toast } from 'sonner';
import { fetchAllRows } from '@/lib/fetchAll';

export interface Student {
  id: string;
  name: string;
  birth_date: string;
  gender: 'male' | 'female';
  phone: string | null;
  parent_phone: string | null;
  address: string | null;
  baptism_name: string | null;
  avatar_url: string | null;
  class_id: string | null;
  enrollment_date: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  classes?: {
    id: string;
    name: string;
  } | null;
}

export interface StudentEnrollment {
  id: string;
  student_id: string;
  class_id: string;
  academic_year_id: string;
  started_on: string;
  ended_on: string | null;
  classes?: { name: string } | null;
  academic_years?: { name: string } | null;
}

// By default the students who are still in the class. Pass 'inactive' to list only the ones
// who left, so they can be restored.
// enabled lets a page wait (for example until a class is chosen) instead of loading everyone.
export function useStudents(classId?: string, status: 'active' | 'inactive' = 'active', enabled = true) {
  return useQuery({
    queryKey: ['students', classId, status],
    enabled,
    staleTime: 30_000,
    queryFn: async () => {
      const rows = await fetchAllRows((from, to) => {
        let query = supabase
          .from('students')
          .select(`
            *,
            classes (
              id,
              name
            )
          `)
          .eq('is_active', status === 'active')
          .order('name')
          .order('id');

        if (classId) {
          query = query.eq('class_id', classId);
        }

        return query.range(from, to);
      });

      // Roll order: by given name, like the paper attendance sheet.
      return (rows as Student[]).sort((a, b) => compareByGivenName(a.name, b.name));
    },
  });
}

export function useStudent(id: string) {
  return useQuery({
    queryKey: ['student', id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('students')
        .select(`
          *,
          classes (
            id,
            name
          )
        `)
        .eq('id', id)
        .maybeSingle();

      if (error) {
        throw error;
      }

      return data as Student | null;
    },
    enabled: !!id,
  });
}

export function useStudentEnrollments(studentId?: string) {
  return useQuery({
    queryKey: ['student-enrollments', studentId],
    queryFn: async () => {
      if (!studentId) return [];

      const { data, error } = await supabase
        .from('student_enrollments')
        .select(`
          id,
          student_id,
          class_id,
          academic_year_id,
          started_on,
          ended_on,
          classes (name),
          academic_years (name)
        `)
        .eq('student_id', studentId)
        .order('started_on', { ascending: false });

      if (error) throw error;
      return data as StudentEnrollment[];
    },
    enabled: !!studentId,
  });
}

export function useCreateStudent() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (student: Omit<Student, 'id' | 'created_at' | 'updated_at' | 'classes'>) => {
      const { data, error } = await supabase
        .from('students')
        .insert(student)
        .select()
        .single();

      if (error) {
        throw error;
      }

      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['students'] });
      toast.success('Đã thêm đoàn viên thành công');
    },
    onError: (error) => {
      console.error('Error creating student:', error);
      toast.error('Không thể thêm đoàn viên');
    },
  });
}

export function useUpdateStudent() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, ...updates }: Partial<Student> & { id: string }) => {
      const { data, error } = await supabase
        .from('students')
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
      queryClient.invalidateQueries({ queryKey: ['students'] });
      toast.success('Đã cập nhật đoàn viên thành công');
    },
    onError: (error) => {
      console.error('Error updating student:', error);
      toast.error('Không thể cập nhật đoàn viên');
    },
  });
}

// Soft delete: the student stays in the database (attendance, scores and class history are
// kept) but no longer appears in class lists.
export function useDeleteStudent() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from('students')
        .update({ is_active: false })
        .eq('id', id);

      if (error) {
        throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['students'] });
      toast.success('Đã cho đoàn viên nghỉ sinh hoạt');
    },
    onError: (error) => {
      console.error('Error deactivating student:', error);
      toast.error('Không thể cho đoàn viên nghỉ');
    },
  });
}

export function useRestoreStudent() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from('students')
        .update({ is_active: true })
        .eq('id', id);

      if (error) {
        throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['students'] });
      toast.success('Đã khôi phục đoàn viên');
    },
    onError: (error) => {
      console.error('Error restoring student:', error);
      toast.error('Không thể khôi phục đoàn viên');
    },
  });
}

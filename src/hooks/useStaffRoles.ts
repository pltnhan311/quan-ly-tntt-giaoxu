import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

export type StaffRole = 'admin' | 'truong_nganh' | 'glv';

// The role of every staff member, by user id. Any signed-in staff member may read it.
export function useStaffRoles() {
  return useQuery({
    queryKey: ['staff-roles'],
    staleTime: 60_000,
    queryFn: async (): Promise<Map<string, StaffRole>> => {
      const { data, error } = await supabase.rpc('get_staff_roles');
      if (error) throw error;
      return new Map((data ?? []).map(row => [row.user_id, row.role as StaffRole]));
    },
  });
}

export const STAFF_ROLE_LABELS: Record<StaffRole, string> = {
  admin: 'Quản trị viên',
  truong_nganh: 'Trưởng Ngành',
  glv: 'Giáo lý viên',
};

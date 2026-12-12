import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

export type AppRole = 'admin' | 'truong_nganh' | 'glv';

export interface UserWithRole {
  id: string;
  user_id: string;
  name: string;
  email: string | null;
  phone: string | null;
  role: AppRole;
  created_at: string;
}

export function useUsers() {
  return useQuery({
    queryKey: ['users-with-roles'],
    queryFn: async (): Promise<UserWithRole[]> => {
      // Fetch all roles
      const { data: roles, error: rolesError } = await supabase
        .from('user_roles')
        .select('*')
        .order('created_at', { ascending: false });

      if (rolesError) throw rolesError;

      // Fetch catechists (admin/glv)
      const { data: catechists, error: catechistsError } = await supabase
        .from('catechists')
        .select('*')
        .eq('is_active', true);

      if (catechistsError) throw catechistsError;

      // Only people with an active profile; deactivated catechists are managed on the Catechists page.
      const usersWithRoles: UserWithRole[] = [];
      for (const roleRecord of roles || []) {
        const catechist = catechists?.find(c => c.user_id === roleRecord.user_id);
        if (!catechist) continue;
        usersWithRoles.push({
          id: catechist.id,
          user_id: catechist.user_id!,
          name: catechist.name,
          email: catechist.email,
          phone: catechist.phone,
          role: roleRecord.role as AppRole,
          created_at: roleRecord.created_at,
        });
      }

      return usersWithRoles;
    },
  });
}

export function useUpdateUserRole() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ userId, newRole }: { userId: string; newRole: AppRole }) => {
      if (newRole === 'truong_nganh') {
        throw new Error('Trưởng ngành chỉ được cấp thông qua phân công ngành');
      }

      const { error: roleError } = await supabase
        .from('user_roles')
        .update({ role: newRole })
        .eq('user_id', userId);

      if (roleError) throw roleError;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users-with-roles'] });
      queryClient.invalidateQueries({ queryKey: ['catechists'] });
      queryClient.invalidateQueries({ queryKey: ['staff-roles'] });
      toast.success('Cập nhật vai trò thành công!');
    },
    onError: (error) => {
      console.error('Error updating role:', error);
      toast.error('Không thể cập nhật vai trò');
    },
  });
}

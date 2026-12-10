import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

export interface MyProfile {
  id: string;
  user_id: string;
  name: string;
  email: string | null;
  phone: string | null;
  address: string | null;
  baptism_name: string | null;
  classes: { id: string; name: string; branchName: string | null }[];
}

export interface UpdateMyProfileInput {
  name: string;
  phone: string | null;
  address: string | null;
  baptism_name: string | null;
}

export function useMyProfile(userId?: string) {
  return useQuery({
    queryKey: ['my-profile', userId],
    enabled: !!userId,
    queryFn: async (): Promise<MyProfile | null> => {
      const { data: catechist, error } = await supabase
        .from('catechists')
        .select('id, user_id, name, email, phone, address, baptism_name')
        .eq('user_id', userId!)
        .maybeSingle();

      if (error) throw error;
      if (!catechist) return null;

      const { data: assignments, error: classError } = await supabase
        .from('class_catechists')
        .select('classes (id, name, branch_id)')
        .eq('catechist_id', catechist.id);

      if (classError) throw classError;

      const classRows = (assignments ?? [])
        .map((row) => row.classes as unknown as { id: string; name: string; branch_id: string | null } | null)
        .filter((row): row is { id: string; name: string; branch_id: string | null } => !!row);

      const branchIds = [...new Set(classRows.map((row) => row.branch_id).filter((id): id is string => !!id))];
      const branchNames = new Map<string, string>();

      if (branchIds.length > 0) {
        // The generated types do not include the branches table yet.
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const { data: branches } = await (supabase as any)
          .from('branches')
          .select('id, name')
          .in('id', branchIds);
        for (const branch of (branches ?? []) as { id: string; name: string }[]) {
          branchNames.set(branch.id, branch.name);
        }
      }

      return {
        ...catechist,
        classes: classRows.map((row) => ({
          id: row.id,
          name: row.name,
          branchName: row.branch_id ? branchNames.get(row.branch_id) ?? null : null,
        })),
      };
    },
  });
}

export function useUpdateMyProfile(userId?: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: UpdateMyProfileInput) => {
      if (!userId) throw new Error('Chưa đăng nhập');

      const { data, error } = await supabase
        .from('catechists')
        .update({
          name: input.name,
          phone: input.phone,
          address: input.address,
          baptism_name: input.baptism_name,
        })
        .eq('user_id', userId)
        .select('id');

      if (error) throw error;
      if (!data || data.length === 0) throw new Error('Không tìm thấy hồ sơ để cập nhật');

      // Keep the name shown in the menu in sync with the profile.
      const { error: metadataError } = await supabase.auth.updateUser({ data: { name: input.name } });
      if (metadataError) console.error('Could not sync display name:', metadataError);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['my-profile', userId] });
      queryClient.invalidateQueries({ queryKey: ['catechists'] });
      queryClient.invalidateQueries({ queryKey: ['users-with-roles'] });
      toast.success('Đã lưu hồ sơ');
    },
    onError: (error) => {
      console.error('Error updating profile:', error);
      toast.error('Không thể lưu hồ sơ');
    },
  });
}

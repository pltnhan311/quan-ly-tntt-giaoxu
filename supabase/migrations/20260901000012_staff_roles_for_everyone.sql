-- Let every staff member see who holds which role.
--
-- The list of catechists is visible to all staff, so the role of each person (admin, truong_nganh,
-- glv) is not secret either. user_roles itself stays private: a normal user can only read their
-- own row. This function exposes only (user_id, role) and only to active staff.

BEGIN;

CREATE OR REPLACE FUNCTION public.get_staff_roles()
RETURNS TABLE (user_id uuid, role public.app_role)
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT ur.user_id, ur.role
  FROM public.user_roles ur
  WHERE public.is_staff_member(auth.uid())
    AND ur.role IN ('admin'::public.app_role, 'truong_nganh'::public.app_role, 'glv'::public.app_role);
$$;

REVOKE ALL ON FUNCTION public.get_staff_roles() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_staff_roles() TO authenticated;

COMMIT;

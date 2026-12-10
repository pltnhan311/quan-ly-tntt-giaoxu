-- Soft-deleted staff (catechists.is_active = false) lose their role-based access
-- at the database level, without deleting their role, class assignments or history.
-- The deactivate-user edge function also bans their login; this closes the gap while
-- an already-issued token is still valid, and makes the block reversible by setting
-- is_active back to true.

BEGIN;

-- True unless the user has catechist record(s) and none of them is active.
CREATE OR REPLACE FUNCTION public.is_account_active(_user_id uuid)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT NOT (
    EXISTS (SELECT 1 FROM public.catechists c WHERE c.user_id = _user_id)
    AND NOT EXISTS (SELECT 1 FROM public.catechists c WHERE c.user_id = _user_id AND c.is_active = true)
  );
$$;

CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT public.is_account_active(_user_id)
    AND EXISTS (
      SELECT 1
      FROM public.user_roles
      WHERE user_id = _user_id
        AND role = _role
    );
$$;

CREATE OR REPLACE FUNCTION public.is_staff(_user_id uuid)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT public.is_account_active(_user_id)
    AND EXISTS (
      SELECT 1
      FROM public.user_roles
      WHERE user_id = _user_id
        AND role IN ('admin', 'glv')
    );
$$;

CREATE OR REPLACE FUNCTION public.can_view_schedule(_user_id uuid)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT public.is_account_active(_user_id)
    AND EXISTS (
      SELECT 1
      FROM public.user_roles
      WHERE user_id = _user_id
        AND role IN ('admin'::public.app_role, 'glv'::public.app_role, 'truong_nganh'::public.app_role)
    );
$$;

REVOKE ALL ON FUNCTION public.is_account_active(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_account_active(uuid) TO authenticated;

COMMIT;

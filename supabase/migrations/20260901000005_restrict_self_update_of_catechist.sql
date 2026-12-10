-- Let staff edit their own profile, but only the personal fields.
--
-- The old policy "Users can update own catechist" allowed updating every column of the
-- user's own catechist row, including is_active (the soft-delete switch), email and user_id.
-- Now the policy stays, and a trigger rejects changes to the protected columns unless the
-- caller is an admin. Calls without a user (service role, e.g. edge functions) are not affected.
--
-- Editable by the owner: name, phone, address, baptism_name, avatar_url.
-- Protected: id, user_id, email, is_active, created_at.

BEGIN;

DROP POLICY IF EXISTS "Users can update own catechist" ON public.catechists;
CREATE POLICY "Users can update own catechist" ON public.catechists
  FOR UPDATE TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE OR REPLACE FUNCTION public.guard_catechist_protected_columns()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  -- No JWT user (service role or direct database connection): not a client request.
  IF auth.uid() IS NULL THEN
    RETURN NEW;
  END IF;

  IF public.has_role(auth.uid(), 'admin'::public.app_role) THEN
    RETURN NEW;
  END IF;

  IF NEW.id IS DISTINCT FROM OLD.id
     OR NEW.user_id IS DISTINCT FROM OLD.user_id
     OR NEW.email IS DISTINCT FROM OLD.email
     OR NEW.is_active IS DISTINCT FROM OLD.is_active
     OR NEW.created_at IS DISTINCT FROM OLD.created_at THEN
    RAISE EXCEPTION 'Only admins can change id, user_id, email or is_active of a catechist'
      USING ERRCODE = '42501';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS guard_catechist_protected_columns ON public.catechists;
CREATE TRIGGER guard_catechist_protected_columns
  BEFORE UPDATE ON public.catechists
  FOR EACH ROW EXECUTE FUNCTION public.guard_catechist_protected_columns();

COMMIT;

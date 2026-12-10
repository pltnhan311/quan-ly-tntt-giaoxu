-- Stop new auth users from automatically becoming admins.
-- Previously every new auth.users row got a catechist record and the admin role,
-- which let anyone who called the public signup API become an admin.
-- Staff accounts are created by the create-glv-account edge function, which sets
-- the catechist record and role itself. Admins added by hand must get a user_roles row manually.

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
DROP FUNCTION IF EXISTS public.handle_new_user();

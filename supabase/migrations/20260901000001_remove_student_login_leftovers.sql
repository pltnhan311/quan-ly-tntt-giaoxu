-- Clean up leftovers from the removed student-login feature.
-- 1) Delete login accounts created for students (email = <id>@student.local).
--    Only accounts that are not staff (no catechist record, no role) are removed.
DELETE FROM auth.users u
WHERE u.email LIKE '%@student.local'
  AND NOT EXISTS (SELECT 1 FROM public.catechists c WHERE c.user_id = u.id)
  AND NOT EXISTS (SELECT 1 FROM public.user_roles r WHERE r.user_id = u.id);

-- 2) Drop the now-unused link from students to auth users.
ALTER TABLE public.students DROP COLUMN IF EXISTS user_id;

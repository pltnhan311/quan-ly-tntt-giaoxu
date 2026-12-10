-- Learning materials: storage bucket and new access rules.
--
-- Upload: every active staff member (admin, truong_nganh, glv) can upload, for any class,
--         any branch, or "Chung" (no class and no branch).
-- Delete: admin deletes anything; everyone else only their own uploads.
-- View:   Chung        -> every staff member
--         branch scope -> admin, the branch leader, glv/truong_nganh who teach a class in that branch
--         class scope  -> admin and the people who teach that class
--         plus the uploader always sees their own material.
--
-- The bucket is public: anyone with the file URL can open it. File names contain the
-- uploader id, a timestamp and a random string, and the list of materials stays protected
-- by the policies below.

BEGIN;

-- ---------------------------------------------------------------
-- Helper functions
-- ---------------------------------------------------------------

-- Active admin / truong_nganh / glv.
CREATE OR REPLACE FUNCTION public.is_staff_member(_user_id uuid)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT public.is_account_active(_user_id)
    AND EXISTS (
      SELECT 1
      FROM public.user_roles
      WHERE user_id = _user_id
        AND role IN ('admin'::public.app_role, 'truong_nganh'::public.app_role, 'glv'::public.app_role)
    );
$$;

CREATE OR REPLACE FUNCTION public.can_view_material(
  _user_id uuid,
  _class_id uuid,
  _branch_id uuid,
  _uploaded_by uuid
)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT public.is_staff_member(_user_id) AND (
    public.has_role(_user_id, 'admin'::public.app_role)
    OR _uploaded_by = _user_id
    OR (_class_id IS NULL AND _branch_id IS NULL)
    OR (_class_id IS NOT NULL AND public.can_teach_class(_user_id, _class_id))
    OR (
      _branch_id IS NOT NULL AND (
        _branch_id IN (SELECT public.get_led_branches(_user_id))
        OR EXISTS (
          SELECT 1
          FROM public.class_catechists cc
          JOIN public.catechists c ON c.id = cc.catechist_id
          JOIN public.classes cl ON cl.id = cc.class_id
          WHERE c.user_id = _user_id
            AND c.is_active = true
            AND cl.branch_id = _branch_id
        )
      )
    )
  );
$$;

-- Class names for the "upload to a class" picker. GLVs can only read their own classes
-- through RLS, but they may upload to any class, so they need this list.
CREATE OR REPLACE FUNCTION public.list_material_target_classes()
RETURNS TABLE (id uuid, name text, branch_id uuid, branch_name text)
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT cl.id, cl.name, cl.branch_id, b.name
  FROM public.classes cl
  JOIN public.academic_years ay ON ay.id = cl.academic_year_id
  LEFT JOIN public.branches b ON b.id = cl.branch_id
  WHERE public.is_staff_member(auth.uid())
    AND ay.is_active = true
  ORDER BY b.name NULLS LAST, cl.name;
$$;

REVOKE ALL ON FUNCTION public.is_staff_member(uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.can_view_material(uuid, uuid, uuid, uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.list_material_target_classes() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_staff_member(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.can_view_material(uuid, uuid, uuid, uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.list_material_target_classes() TO authenticated;

-- ---------------------------------------------------------------
-- learning_materials table policies
-- ("Admins can manage materials" stays as it is.)
-- ---------------------------------------------------------------
DROP POLICY IF EXISTS "Staff can manage materials for their assigned classes" ON public.learning_materials;
DROP POLICY IF EXISTS "Truong nganh can manage materials for their branches" ON public.learning_materials;
DROP POLICY IF EXISTS "Staff can view relevant materials" ON public.learning_materials;
DROP POLICY IF EXISTS "Staff can view materials" ON public.learning_materials;
DROP POLICY IF EXISTS "Staff can add own materials" ON public.learning_materials;
DROP POLICY IF EXISTS "Uploaders can delete own materials" ON public.learning_materials;

CREATE POLICY "Staff can view materials" ON public.learning_materials
  FOR SELECT TO authenticated
  USING (public.can_view_material(auth.uid(), class_id, branch_id, uploaded_by));

CREATE POLICY "Staff can add own materials" ON public.learning_materials
  FOR INSERT TO authenticated
  WITH CHECK (uploaded_by = auth.uid() AND public.is_staff_member(auth.uid()));

CREATE POLICY "Uploaders can delete own materials" ON public.learning_materials
  FOR DELETE TO authenticated
  USING (uploaded_by = auth.uid() AND public.is_staff_member(auth.uid()));

-- ---------------------------------------------------------------
-- Storage bucket and policies
-- ---------------------------------------------------------------
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'learning_materials',
  'learning_materials',
  true,
  10485760,
  ARRAY[
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  ]
)
ON CONFLICT (id) DO UPDATE
SET public = true,
    file_size_limit = 10485760,
    allowed_mime_types = EXCLUDED.allowed_mime_types;

DROP POLICY IF EXISTS "Staff can upload learning material files" ON storage.objects;
DROP POLICY IF EXISTS "Owners and admins can list learning material files" ON storage.objects;
DROP POLICY IF EXISTS "Owners and admins can delete learning material files" ON storage.objects;

-- Files go into a folder named after the uploader id.
CREATE POLICY "Staff can upload learning material files" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'learning_materials'
    AND (storage.foldername(name))[1] = auth.uid()::text
    AND public.is_staff_member(auth.uid())
  );

-- Reading a public file by URL needs no policy. This one lets the owner and admins
-- see objects through the API, which the delete call also needs.
CREATE POLICY "Owners and admins can list learning material files" ON storage.objects
  FOR SELECT TO authenticated
  USING (
    bucket_id = 'learning_materials'
    AND (
      (storage.foldername(name))[1] = auth.uid()::text
      OR public.has_role(auth.uid(), 'admin'::public.app_role)
    )
  );

CREATE POLICY "Owners and admins can delete learning material files" ON storage.objects
  FOR DELETE TO authenticated
  USING (
    bucket_id = 'learning_materials'
    AND (
      (storage.foldername(name))[1] = auth.uid()::text
      OR public.has_role(auth.uid(), 'admin'::public.app_role)
    )
  );

COMMIT;

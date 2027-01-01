-- ================================================================
-- Microfinance security: profiles, roles, ownership, backups bucket
-- Run after 20270101000000_baseline_schema.sql on a fresh project.
--
-- Fresh-project order:
--   1. Create the first Auth user in Supabase Dashboard.
--   2. Run the baseline migration, then this migration.
--      If exactly one Auth user exists and no admin profile exists,
--      that user becomes admin automatically.
--   3. Disable public signup in Authentication settings.
--
-- If several Auth users already exist and none is admin, this script
-- stops instead of guessing. Seed the intended admin (see README),
-- then run this migration again.
-- ================================================================

-- ----------------------------------------------------------------
-- profiles
-- ----------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users (id) ON DELETE CASCADE,
  email TEXT,
  role TEXT NOT NULL DEFAULT 'staff' CHECK (role IN ('admin', 'staff')),
  allow_own_edit BOOLEAN NOT NULL DEFAULT true,
  allow_own_delete BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Keep the migration usable if an older profiles table already exists.
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS allow_own_edit BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS allow_own_delete BOOLEAN NOT NULL DEFAULT true;

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.profiles FROM anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.profiles TO authenticated;
GRANT ALL ON TABLE public.profiles TO service_role;

-- ----------------------------------------------------------------
-- Helper functions. SECURITY DEFINER avoids profiles-policy recursion.
-- ----------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.has_profile()
RETURNS BOOLEAN
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid());
$$;

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND role = 'admin'
  );
$$;

CREATE OR REPLACE FUNCTION public.own_edit_allowed()
RETURNS BOOLEAN
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT COALESCE(
    (SELECT allow_own_edit FROM public.profiles WHERE id = auth.uid()),
    false
  );
$$;

CREATE OR REPLACE FUNCTION public.own_delete_allowed()
RETURNS BOOLEAN
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT COALESCE(
    (SELECT allow_own_delete FROM public.profiles WHERE id = auth.uid()),
    false
  );
$$;

-- ----------------------------------------------------------------
-- profiles policies and role protection
-- ----------------------------------------------------------------
DROP POLICY IF EXISTS "profiles read own" ON public.profiles;
CREATE POLICY "profiles read own"
  ON public.profiles FOR SELECT TO authenticated
  USING (id = auth.uid() OR public.is_admin());

DROP POLICY IF EXISTS "profiles admin manage" ON public.profiles;
CREATE POLICY "profiles admin manage"
  ON public.profiles FOR ALL TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "profiles update own toggles" ON public.profiles;
CREATE POLICY "profiles update own toggles"
  ON public.profiles FOR UPDATE TO authenticated
  USING (id = auth.uid())
  WITH CHECK (id = auth.uid());

CREATE OR REPLACE FUNCTION public.protect_profile_role()
RETURNS TRIGGER
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  IF NOT public.is_admin() THEN
    NEW.role := OLD.role;
    NEW.email := OLD.email;
    NEW.id := OLD.id;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trigger_protect_profile_role ON public.profiles;
CREATE TRIGGER trigger_protect_profile_role
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.protect_profile_role();

-- ----------------------------------------------------------------
-- Seed the first admin when the intended user is unambiguous.
-- ----------------------------------------------------------------
DO $$
DECLARE
  auth_user_count INTEGER;
  admin_count INTEGER;
BEGIN
  SELECT count(*) INTO auth_user_count FROM auth.users;
  SELECT count(*) INTO admin_count
  FROM public.profiles WHERE role = 'admin';

  IF admin_count = 0 AND auth_user_count = 1 THEN
    INSERT INTO public.profiles (id, email, role)
    SELECT id, email, 'admin' FROM auth.users
    ON CONFLICT (id) DO UPDATE
      SET role = 'admin', email = EXCLUDED.email;
  ELSIF admin_count = 0 AND auth_user_count > 1 THEN
    RAISE EXCEPTION
      'Several Auth users exist but no admin profile. Seed the intended admin first (see README), then rerun this migration.';
  ELSIF admin_count = 0 THEN
    RAISE NOTICE
      'No Auth user exists yet. Create the first user, seed its admin profile (see README), and keep public signup disabled.';
  END IF;
END $$;

-- ----------------------------------------------------------------
-- Ownership: owner_id, force-owner trigger, restrictive policies.
-- Viewing: any profile user. Edit/delete: owner subject to that
-- user's own Settings toggle. Admin is exempt for backup/restore
-- and corrections. Nobody else can edit/delete another user's row.
-- ----------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.force_owner()
RETURNS TRIGGER
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    -- Admin restore may preserve the original owner. Everyone else
    -- is always recorded as the owner of rows they insert.
    IF NOT public.is_admin() OR NEW.owner_id IS NULL THEN
      NEW.owner_id := auth.uid();
    END IF;
  ELSIF TG_OP = 'UPDATE' THEN
    IF NOT public.is_admin() THEN
      NEW.owner_id := OLD.owner_id;
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DO $$
DECLARE
  t TEXT;
  admin_id UUID;
  null_owner_rows BIGINT;
BEGIN
  SELECT id INTO admin_id
  FROM public.profiles
  WHERE role = 'admin'
  ORDER BY created_at ASC
  LIMIT 1;

  FOREACH t IN ARRAY ARRAY[
    'members', 'vo_groups', 'collections',
    'notes', 'loan_applications', 'book_collections'
  ]
  LOOP
    IF to_regclass('public.' || t) IS NULL THEN
      RAISE EXCEPTION 'Required table public.% is missing. Run the baseline migration first.', t;
    END IF;

    EXECUTE format(
      'ALTER TABLE public.%I
         ADD COLUMN IF NOT EXISTS owner_id UUID REFERENCES auth.users (id)',
      t);

    EXECUTE format('SELECT count(*) FROM public.%I WHERE owner_id IS NULL', t)
      INTO null_owner_rows;

    IF null_owner_rows > 0 AND admin_id IS NULL THEN
      RAISE EXCEPTION
        'Table public.% has % rows without owner_id and no admin profile exists to own them.',
        t, null_owner_rows;
    END IF;

    IF null_owner_rows > 0 THEN
      EXECUTE format(
        'UPDATE public.%I SET owner_id = %L WHERE owner_id IS NULL',
        t, admin_id);
    END IF;

    EXECUTE format(
      'ALTER TABLE public.%I ALTER COLUMN owner_id SET DEFAULT auth.uid()', t);
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t);

    EXECUTE format('DROP TRIGGER IF EXISTS trigger_force_owner ON public.%I', t);
    EXECUTE format(
      'CREATE TRIGGER trigger_force_owner
         BEFORE INSERT OR UPDATE ON public.%I
         FOR EACH ROW EXECUTE FUNCTION public.force_owner()', t);

    EXECUTE format('DROP POLICY IF EXISTS "step1 require profile select" ON public.%I', t);
    EXECUTE format(
      'CREATE POLICY "step1 require profile select" ON public.%I
         AS RESTRICTIVE FOR SELECT TO public
         USING (public.has_profile())', t);

    EXECUTE format('DROP POLICY IF EXISTS "step1 require profile insert" ON public.%I', t);
    EXECUTE format(
      'CREATE POLICY "step1 require profile insert" ON public.%I
         AS RESTRICTIVE FOR INSERT TO public
         WITH CHECK (public.has_profile())', t);

    -- Remove the intermediate Step 1 policies if this is rerun over
    -- an older database; owner policies below replace them.
    EXECUTE format('DROP POLICY IF EXISTS "step1 require profile update" ON public.%I', t);
    EXECUTE format('DROP POLICY IF EXISTS "step1 admin only delete" ON public.%I', t);

    EXECUTE format('DROP POLICY IF EXISTS "step1b owner edit" ON public.%I', t);
    EXECUTE format(
      'CREATE POLICY "step1b owner edit" ON public.%I
         AS RESTRICTIVE FOR UPDATE TO public
         USING (
           public.is_admin()
           OR (owner_id = auth.uid() AND public.own_edit_allowed())
         )
         WITH CHECK (
           public.is_admin()
           OR (owner_id = auth.uid() AND public.own_edit_allowed())
         )', t);

    EXECUTE format('DROP POLICY IF EXISTS "step1b owner delete" ON public.%I', t);
    EXECUTE format(
      'CREATE POLICY "step1b owner delete" ON public.%I
         AS RESTRICTIVE FOR DELETE TO public
         USING (
           public.is_admin()
           OR (owner_id = auth.uid() AND public.own_delete_allowed())
         )', t);
  END LOOP;
END $$;

-- ----------------------------------------------------------------
-- Private backups bucket: permissive authenticated access narrowed
-- by restrictive admin-only policies.
-- ----------------------------------------------------------------
INSERT INTO storage.buckets (id, name, public)
VALUES ('backups', 'backups', false)
ON CONFLICT (id) DO UPDATE SET public = false;

DROP POLICY IF EXISTS "Enable all for authenticated users" ON storage.objects;
CREATE POLICY "Enable all for authenticated users"
  ON storage.objects FOR ALL TO authenticated
  USING (bucket_id = 'backups')
  WITH CHECK (bucket_id = 'backups');

DROP POLICY IF EXISTS "step1 backups admin only select" ON storage.objects;
CREATE POLICY "step1 backups admin only select"
  ON storage.objects AS RESTRICTIVE FOR SELECT TO public
  USING (bucket_id <> 'backups' OR public.is_admin());

DROP POLICY IF EXISTS "step1 backups admin only insert" ON storage.objects;
CREATE POLICY "step1 backups admin only insert"
  ON storage.objects AS RESTRICTIVE FOR INSERT TO public
  WITH CHECK (bucket_id <> 'backups' OR public.is_admin());

DROP POLICY IF EXISTS "step1 backups admin only update" ON storage.objects;
CREATE POLICY "step1 backups admin only update"
  ON storage.objects AS RESTRICTIVE FOR UPDATE TO public
  USING (bucket_id <> 'backups' OR public.is_admin())
  WITH CHECK (bucket_id <> 'backups' OR public.is_admin());

DROP POLICY IF EXISTS "step1 backups admin only delete" ON storage.objects;
CREATE POLICY "step1 backups admin only delete"
  ON storage.objects AS RESTRICTIVE FOR DELETE TO public
  USING (bucket_id <> 'backups' OR public.is_admin());

-- ================================================================
-- ধাপ ১খ: নিজের ডাটা নিজে edit/delete, অন্যেরটা নয়
-- আগে 20270101_step1_roles_rls.sql চালানো থাকতে হবে।
-- Run in Supabase Dashboard → SQL Editor (manual backup নেওয়ার পর)
--
-- নিয়ম:
--   - প্রতিটি data row-তে owner_id (কে যোগ করেছে)
--   - Edit/Delete: শুধু owner নিজে, তাও Settings-এ তার নিজের
--     allow_own_edit / allow_own_delete toggle ON থাকলে
--   - অন্য user কোনোভাবেই edit/delete পারবে না (toggle যাই হোক)
--   - Admin ব্যতিক্রম: backup/restore ও ভুল সংশোধনের জন্য admin
--     সবার ডাটা edit/delete পারবে
--   - দেখা (SELECT): profile থাকা সবাই (আগের নিয়মই)
--   - পুরোনো ডাটা (owner নেই) প্রথম admin-এর নামে যাবে
-- ================================================================

-- 1) profiles-এ নিজের toggle -----------------------------------------
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS allow_own_edit BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS allow_own_delete BOOLEAN NOT NULL DEFAULT true;

-- user নিজের profile update করতে পারবে (toggle), কিন্তু role বদলাতে
-- পারবে না — সেটা শুধু admin।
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
  FOR EACH ROW EXECUTE FUNCTION public.protect_profile_role();

-- toggle পড়ার helper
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

-- 2) owner জোর করে বসানো / বদলানো আটকানো ----------------------------
CREATE OR REPLACE FUNCTION public.force_owner()
RETURNS TRIGGER
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    -- admin restore-এর সময় আসল owner রাখতে পারবে,
    -- বাকি সবার ক্ষেত্রে owner = নিজে (অন্যের নামে ডাটা ঢোকানো যাবে না)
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

-- 3) প্রতিটি table-এ owner_id + backfill + trigger + policy -----------
DO $$
DECLARE
  t TEXT;
  admin_id UUID;
BEGIN
  SELECT id INTO admin_id
  FROM public.profiles WHERE role = 'admin'
  ORDER BY created_at ASC LIMIT 1;

  IF admin_id IS NULL THEN
    RAISE EXCEPTION 'Admin profile নেই — আগে step1 SQL চালান।';
  END IF;

  FOREACH t IN ARRAY ARRAY[
    'members', 'vo_groups', 'collections',
    'notes', 'loan_applications', 'book_collections'
  ]
  LOOP
    IF to_regclass('public.' || t) IS NULL THEN
      RAISE NOTICE 'table % নেই, বাদ দেওয়া হলো', t;
      CONTINUE;
    END IF;

    EXECUTE format(
      'ALTER TABLE public.%I
         ADD COLUMN IF NOT EXISTS owner_id UUID REFERENCES auth.users (id)',
      t);

    -- পুরোনো ডাটা admin-এর নামে
    EXECUTE format(
      'UPDATE public.%I SET owner_id = %L WHERE owner_id IS NULL',
      t, admin_id);

    EXECUTE format(
      'ALTER TABLE public.%I ALTER COLUMN owner_id SET DEFAULT auth.uid()', t);

    EXECUTE format('DROP TRIGGER IF EXISTS trigger_force_owner ON public.%I', t);
    EXECUTE format(
      'CREATE TRIGGER trigger_force_owner
         BEFORE INSERT OR UPDATE ON public.%I
         FOR EACH ROW EXECUTE FUNCTION public.force_owner()', t);

    -- আগের ধাপের সাধারণ update/delete restrictive policy বদলে
    -- owner-ভিত্তিক policy বসানো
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

-- ================================================================
-- যাচাই: দুইটা user দিয়ে login করে দেখুন —
--   নিজের ডাটা edit/delete হয়, অন্যেরটা হয় না;
--   Settings-এ toggle OFF করলে নিজেরটাও হয় না।
-- ================================================================

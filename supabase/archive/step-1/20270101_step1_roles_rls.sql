-- ================================================================
-- ধাপ ১: Role-ভিত্তিক সুরক্ষা (admin / staff)
-- Run in Supabase Dashboard → SQL Editor
--
-- চালানোর আগে:
--   1. অ্যাপ থেকে manual backup ডাউনলোড করে রাখুন।
--   2. Authentication → Sign In / Providers → Email-এ
--      "Allow new users to sign up" বন্ধ করুন।
--   3. নিচে YOUR_ADMIN_EMAIL বদলে আপনার নিজের login email বসান।
--
-- এই script যা করে:
--   - profiles table: কে admin, কে staff (profile না থাকলে কোনো access নেই)
--   - সব data table-এ restrictive policy: profile ছাড়া পড়া/লেখা যাবে না,
--     delete শুধু admin পারবে
--   - backups bucket: শুধু admin পড়তে/লিখতে/মুছতে পারবে
-- নতুন signup-এ auto profile তৈরি হয় না — admin নিজে profile যোগ করবেন।
-- ================================================================

-- 1) profiles table -------------------------------------------------
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users (id) ON DELETE CASCADE,
  email TEXT,
  role TEXT NOT NULL DEFAULT 'staff' CHECK (role IN ('admin', 'staff')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- 2) helper functions (SECURITY DEFINER: profiles policy-র recursion এড়াতে)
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
    SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin'
  );
$$;

-- 3) profiles-এর নিজের policy: নিজেরটা পড়া যাবে, admin সব পারবে
DROP POLICY IF EXISTS "profiles read own" ON public.profiles;
CREATE POLICY "profiles read own"
  ON public.profiles FOR SELECT TO authenticated
  USING (id = auth.uid() OR public.is_admin());

DROP POLICY IF EXISTS "profiles admin manage" ON public.profiles;
CREATE POLICY "profiles admin manage"
  ON public.profiles FOR ALL TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- 4) প্রথম admin বসান — YOUR_ADMIN_EMAIL বদলে নিজের email দিন ---------
INSERT INTO public.profiles (id, email, role)
SELECT id, email, 'admin' FROM auth.users WHERE email = 'YOUR_ADMIN_EMAIL'
ON CONFLICT (id) DO UPDATE SET role = 'admin', email = EXCLUDED.email;

-- নিরাপত্তা গার্ড: admin না থাকলে restrictive policy বসবে না (lockout রোধ)
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.profiles WHERE role = 'admin') THEN
    RAISE EXCEPTION 'কোনো admin profile পাওয়া যায়নি — YOUR_ADMIN_EMAIL ঠিক করে আবার চালান। Restrictive policy বসানো হয়নি।';
  END IF;
END $$;

-- 5) data table-গুলোতে restrictive policy ----------------------------
-- বিদ্যমান permissive policy যাই থাকুক, restrictive policy AND হিসেবে
-- কাজ করে: profile না থাকলে কিছুই হবে না, delete শুধু admin।
DO $$
DECLARE
  t TEXT;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'members', 'vo_groups', 'collections',
    'notes', 'loan_applications', 'book_collections'
  ]
  LOOP
    -- table না থাকলে বাদ (fresh setup-এ কিছু table পরে তৈরি হতে পারে)
    IF to_regclass('public.' || t) IS NULL THEN
      RAISE NOTICE 'table % নেই, বাদ দেওয়া হলো', t;
      CONTINUE;
    END IF;

    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t);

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

    EXECUTE format('DROP POLICY IF EXISTS "step1 require profile update" ON public.%I', t);
    EXECUTE format(
      'CREATE POLICY "step1 require profile update" ON public.%I
         AS RESTRICTIVE FOR UPDATE TO public
         USING (public.has_profile())
         WITH CHECK (public.has_profile())', t);

    EXECUTE format('DROP POLICY IF EXISTS "step1 admin only delete" ON public.%I', t);
    EXECUTE format(
      'CREATE POLICY "step1 admin only delete" ON public.%I
         AS RESTRICTIVE FOR DELETE TO public
         USING (public.is_admin())', t);
  END LOOP;
END $$;

-- 6) backups bucket: শুধু admin ---------------------------------------
-- অন্য bucket-এ প্রভাব নেই। Bucket-টা dashboard-এ Private আছে কিনা
-- নিজে যাচাই করুন (Storage → backups)।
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

-- ================================================================
-- পরে staff যোগ করতে (admin হিসেবে SQL Editor-এ):
--   INSERT INTO public.profiles (id, email, role)
--   SELECT id, email, 'staff' FROM auth.users WHERE email = 'staff@example.com'
--   ON CONFLICT (id) DO UPDATE SET role = 'staff';
-- ================================================================

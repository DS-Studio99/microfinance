-- ধাপ ১ rollback: restrictive policy-গুলো তুলে আগের অবস্থায় ফেরা।
-- profiles table ও helper function থেকে যাবে (ক্ষতি নেই);
-- পুরোপুরি মুছতে চাইলে শেষের commented অংশ চালান।

DO $$
DECLARE
  t TEXT;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'members', 'vo_groups', 'collections',
    'notes', 'loan_applications', 'book_collections'
  ]
  LOOP
    IF to_regclass('public.' || t) IS NULL THEN
      CONTINUE;
    END IF;
    EXECUTE format('DROP POLICY IF EXISTS "step1 require profile select" ON public.%I', t);
    EXECUTE format('DROP POLICY IF EXISTS "step1 require profile insert" ON public.%I', t);
    EXECUTE format('DROP POLICY IF EXISTS "step1 require profile update" ON public.%I', t);
    EXECUTE format('DROP POLICY IF EXISTS "step1 admin only delete" ON public.%I', t);
  END LOOP;
END $$;

DROP POLICY IF EXISTS "step1 backups admin only select" ON storage.objects;
DROP POLICY IF EXISTS "step1 backups admin only insert" ON storage.objects;
DROP POLICY IF EXISTS "step1 backups admin only update" ON storage.objects;
DROP POLICY IF EXISTS "step1 backups admin only delete" ON storage.objects;

-- পুরোপুরি পরিষ্কার করতে চাইলে:
-- DROP TABLE IF EXISTS public.profiles;
-- DROP FUNCTION IF EXISTS public.is_admin();
-- DROP FUNCTION IF EXISTS public.has_profile();

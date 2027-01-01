-- ধাপ ১খ rollback: owner policy তুলে ধাপ ১-এর নিয়মে ফেরা
-- (profile থাকলে update, delete শুধু admin)।
-- owner_id column ও toggle থেকে যাবে, ক্ষতি নেই।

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

    EXECUTE format('DROP POLICY IF EXISTS "step1b owner edit" ON public.%I', t);
    EXECUTE format('DROP POLICY IF EXISTS "step1b owner delete" ON public.%I', t);
    EXECUTE format('DROP TRIGGER IF EXISTS trigger_force_owner ON public.%I', t);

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

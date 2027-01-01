-- ================================================================
-- Microfinance baseline schema (fresh Supabase project)
-- Step 3 schema consolidation, verified against the live project on
-- 2027-01-01. Run this first, then
-- 20270101000100_security_roles_ownership.sql.
--
-- Do NOT rerun this as an upgrade on the existing production project.
-- It is the reproducible starting point for a new project.
-- ================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto WITH SCHEMA extensions;

-- ----------------------------------------------------------------
-- vo_groups
-- ----------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.vo_groups (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  vo_number INTEGER UNIQUE NOT NULL,
  vo_name TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  next_kisti_date DATE,
  collection_day TEXT,
  is_disabled BOOLEAN DEFAULT false
);

-- ----------------------------------------------------------------
-- members
-- ----------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name TEXT NOT NULL,
  father_name TEXT,
  village TEXT,
  post_office TEXT,
  upazila TEXT,
  district TEXT,
  phone_number TEXT,
  vo_number INTEGER NOT NULL,
  loan_amount NUMERIC,
  is_due BOOLEAN DEFAULT false,
  is_called BOOLEAN DEFAULT false,
  loan_payment_date DATE,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  loan_cleared_date DATE,
  extra_amount NUMERIC(12, 2),
  expected_payment_date DATE,
  extra_amount_date DATE,
  extra_amount_note TEXT,
  member_number VARCHAR(50),
  phone_number_2 VARCHAR(20),
  phone_number_3 VARCHAR(20),
  due_amount NUMERIC DEFAULT 0,
  is_confirmed BOOLEAN DEFAULT false,
  is_late_payer BOOLEAN DEFAULT false,
  last_paid_date DATE,
  loan_disbursement_date DATE
);

-- ----------------------------------------------------------------
-- collections
-- ----------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.collections (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  member_id UUID REFERENCES public.members (id) ON DELETE CASCADE,
  transaction_date DATE NOT NULL,
  prev_savings NUMERIC(12, 2) DEFAULT 0,
  current_savings NUMERIC(12, 2) DEFAULT 0,
  prev_installment NUMERIC(12, 2) DEFAULT 0,
  current_installment NUMERIC(12, 2) DEFAULT 0,
  bkash_number VARCHAR(20),
  status VARCHAR(20) DEFAULT 'pending',
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  khata_written BOOLEAN DEFAULT false
);

-- ----------------------------------------------------------------
-- loan_applications
-- ----------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.loan_applications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  member_name TEXT NOT NULL,
  full_address TEXT,
  vo_number INTEGER,
  member_number TEXT,
  birth_date DATE,
  card_type TEXT DEFAULT 'NID',
  id_number TEXT,
  father_name TEXT,
  mother_name TEXT,
  husband_name TEXT,
  total_members INTEGER,
  total_children INTEGER,
  school_going INTEGER,
  under_five INTEGER,
  loan_amount NUMERIC,
  loan_purpose TEXT,
  notes TEXT,
  status TEXT DEFAULT 'completed',
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  phone_number TEXT,
  application_type TEXT DEFAULT 'loan',
  disbursement_date DATE
);

-- ----------------------------------------------------------------
-- book_collections
-- ----------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.book_collections (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  member_name TEXT NOT NULL,
  vo_number INTEGER NOT NULL,
  membership_status TEXT DEFAULT 'running',
  return_status TEXT DEFAULT 'with-me',
  returned_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  note TEXT
);

-- ----------------------------------------------------------------
-- notes
-- Live production historically used extensions.uuid_generate_v4();
-- gen_random_uuid() is equivalent for new rows and needs no uuid-ossp.
-- ----------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.notes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  content TEXT NOT NULL,
  color TEXT DEFAULT '#fef3c7',
  created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now())
);

-- ----------------------------------------------------------------
-- Member timestamp / overdue triggers
-- ----------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS update_members_updated_at ON public.members;
CREATE TRIGGER update_members_updated_at
  BEFORE UPDATE ON public.members
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE OR REPLACE FUNCTION public.auto_mark_overdue()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  IF NEW.loan_payment_date IS NOT NULL
     AND NEW.loan_payment_date < CURRENT_DATE
     AND NEW.loan_cleared_date IS NULL
  THEN
    NEW.is_due := true;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trigger_auto_overdue ON public.members;
CREATE TRIGGER trigger_auto_overdue
  BEFORE INSERT OR UPDATE ON public.members
  FOR EACH ROW
  EXECUTE FUNCTION public.auto_mark_overdue();

-- ----------------------------------------------------------------
-- Row Level Security: permissive authenticated policies.
-- The next migration adds restrictive profile/owner policies on top;
-- both layers must pass before a row can be read or changed.
-- ----------------------------------------------------------------
ALTER TABLE public.vo_groups ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.collections ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.loan_applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.book_collections ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notes ENABLE ROW LEVEL SECURITY;

DO $$
DECLARE
  t TEXT;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'vo_groups', 'members', 'loan_applications', 'book_collections'
  ]
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I',
      'Allow authenticated read ' || t, t);
    EXECUTE format(
      'CREATE POLICY %I ON public.%I FOR SELECT TO authenticated
         USING (auth.uid() IS NOT NULL)',
      'Allow authenticated read ' || t, t);

    EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I',
      'Allow authenticated insert ' || t, t);
    EXECUTE format(
      'CREATE POLICY %I ON public.%I FOR INSERT TO authenticated
         WITH CHECK (auth.uid() IS NOT NULL)',
      'Allow authenticated insert ' || t, t);

    EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I',
      'Allow authenticated update ' || t, t);
    EXECUTE format(
      'CREATE POLICY %I ON public.%I FOR UPDATE TO authenticated
         USING (auth.uid() IS NOT NULL)',
      'Allow authenticated update ' || t, t);

    EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I',
      'Allow authenticated delete ' || t, t);
    EXECUTE format(
      'CREATE POLICY %I ON public.%I FOR DELETE TO authenticated
         USING (auth.uid() IS NOT NULL)',
      'Allow authenticated delete ' || t, t);
  END LOOP;
END $$;

-- Historical permissive policies for collections/notes. They are not
-- sufficient by themselves after the next migration: restrictive
-- profile/owner policies still have to pass.
DROP POLICY IF EXISTS "Allow all for authenticated users" ON public.collections;
CREATE POLICY "Allow all for authenticated users"
  ON public.collections FOR ALL TO public
  USING (true)
  WITH CHECK (true);

DROP POLICY IF EXISTS "Enable all for all users" ON public.notes;
CREATE POLICY "Enable all for all users"
  ON public.notes FOR ALL TO public
  USING (true)
  WITH CHECK (true);

-- API grants. No anon table access: the app requires login, and RLS is
-- the second layer for authenticated users.
REVOKE ALL ON TABLE
  public.vo_groups,
  public.members,
  public.collections,
  public.loan_applications,
  public.book_collections,
  public.notes
FROM anon;

GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE
  public.vo_groups,
  public.members,
  public.collections,
  public.loan_applications,
  public.book_collections,
  public.notes
TO authenticated;

GRANT ALL ON TABLE
  public.vo_groups,
  public.members,
  public.collections,
  public.loan_applications,
  public.book_collections,
  public.notes
TO service_role;

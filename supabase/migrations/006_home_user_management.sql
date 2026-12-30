-- ============================================================================
-- FINORA — Home Module User Management & Transaction Tracking
-- ============================================================================

-- 1. Create home_users table linking Home Owner -> Home Member
CREATE TABLE IF NOT EXISTS public.home_users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  member_user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL CHECK (char_length(trim(full_name)) > 0),
  mobile_number TEXT NOT NULL CHECK (char_length(trim(mobile_number)) > 0),
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive')),
  invited_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_home_users_owner_member UNIQUE (owner_id, member_user_id),
  CONSTRAINT uq_home_users_owner_mobile UNIQUE (owner_id, mobile_number)
);

CREATE INDEX IF NOT EXISTS idx_home_users_owner_id
  ON public.home_users(owner_id);

CREATE INDEX IF NOT EXISTS idx_home_users_member_user_id
  ON public.home_users(member_user_id);

CREATE TRIGGER trg_home_users_updated_at
  BEFORE UPDATE ON public.home_users
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.home_users ENABLE ROW LEVEL SECURITY;

-- Owner can manage their own home users
CREATE POLICY "home_users_owner_select"
  ON public.home_users FOR SELECT
  USING (auth.uid() = owner_id OR auth.uid() = member_user_id);

CREATE POLICY "home_users_owner_insert"
  ON public.home_users FOR INSERT
  WITH CHECK (auth.uid() = owner_id);

CREATE POLICY "home_users_owner_update"
  ON public.home_users FOR UPDATE
  USING (auth.uid() = owner_id)
  WITH CHECK (auth.uid() = owner_id);

CREATE POLICY "home_users_owner_delete"
  ON public.home_users FOR DELETE
  USING (auth.uid() = owner_id);

-- 2. Add title, created_by, and created_by_name to transactions
ALTER TABLE public.transactions
  ADD COLUMN IF NOT EXISTS title TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS created_by_name TEXT NOT NULL DEFAULT '';

-- Backfill existing transactions safely
UPDATE public.transactions t
SET
  created_by = COALESCE(t.created_by, t.user_id),
  created_by_name = COALESCE(
    NULLIF(t.created_by_name, ''),
    (SELECT NULLIF(p.full_name, '') FROM public.profiles p WHERE p.id = t.user_id),
    'Owner'
  )
WHERE t.created_by IS NULL OR t.created_by_name = '';

CREATE INDEX IF NOT EXISTS idx_transactions_created_by
  ON public.transactions(created_by);

-- 3. Helper function: resolve the effective Home Owner ID for a user
CREATE OR REPLACE FUNCTION public.get_home_owner_id(target_user_id UUID)
RETURNS UUID
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COALESCE(
    (
      SELECT hu.owner_id
      FROM public.home_users hu
      WHERE hu.member_user_id = target_user_id
        AND hu.status = 'active'
      LIMIT 1
    ),
    target_user_id
  );
$$;

-- 4. Update categories RLS so active Home Users can read their Owner's home categories
DROP POLICY IF EXISTS "categories_select_own" ON public.categories;
CREATE POLICY "categories_select_own"
  ON public.categories FOR SELECT
  USING (
    (
      auth.uid() = user_id
      AND public.has_module_access(auth.uid(), module_type)
    )
    OR (
      module_type = 'home'
      AND user_id = public.get_home_owner_id(auth.uid())
      AND public.has_module_access(auth.uid(), 'home')
    )
  );

-- 5. Update transactions RLS for Owner + Home User permissions
DROP POLICY IF EXISTS "transactions_select_own" ON public.transactions;
DROP POLICY IF EXISTS "transactions_insert_own" ON public.transactions;
DROP POLICY IF EXISTS "transactions_update_own" ON public.transactions;
DROP POLICY IF EXISTS "transactions_delete_own" ON public.transactions;

-- SELECT:
-- Owner sees all transactions for their user_id (both home & personal).
-- Active Home User sees only their own home transactions (created_by = auth.uid()) under their owner_id.
CREATE POLICY "transactions_select_own"
  ON public.transactions FOR SELECT
  USING (
    (
      auth.uid() = user_id
      AND public.has_module_access(auth.uid(), module_type)
    )
    OR (
      module_type = 'home'
      AND user_id = public.get_home_owner_id(auth.uid())
      AND created_by = auth.uid()
      AND public.has_module_access(auth.uid(), 'home')
    )
  );

-- INSERT:
-- Owner can insert for themselves.
-- Active Home User can insert home transactions under their owner_id with created_by = auth.uid().
CREATE POLICY "transactions_insert_own"
  ON public.transactions FOR INSERT
  WITH CHECK (
    (
      auth.uid() = user_id
      AND public.has_module_access(auth.uid(), module_type)
    )
    OR (
      module_type = 'home'
      AND user_id = public.get_home_owner_id(auth.uid())
      AND created_by = auth.uid()
      AND public.has_module_access(auth.uid(), 'home')
    )
  );

-- UPDATE & DELETE: Owner only
CREATE POLICY "transactions_update_own"
  ON public.transactions FOR UPDATE
  USING (
    auth.uid() = user_id
    AND public.has_module_access(auth.uid(), module_type)
  )
  WITH CHECK (
    auth.uid() = user_id
    AND public.has_module_access(auth.uid(), module_type)
  );

CREATE POLICY "transactions_delete_own"
  ON public.transactions FOR DELETE
  USING (
    auth.uid() = user_id
    AND public.has_module_access(auth.uid(), module_type)
  );

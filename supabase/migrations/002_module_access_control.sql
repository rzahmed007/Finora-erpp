-- ============================================================================
-- FINORA — Admin-Controlled Module Access Management
-- ============================================================================

-- 1. Create user_module_access table
CREATE TABLE IF NOT EXISTS public.user_module_access (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  module_type TEXT NOT NULL CHECK (module_type IN ('home', 'personal')),
  granted_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  granted_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  CONSTRAINT uq_user_module_access UNIQUE (user_id, module_type)
);

CREATE INDEX IF NOT EXISTS idx_user_module_access_user_module
  ON public.user_module_access(user_id, module_type);

ALTER TABLE public.user_module_access ENABLE ROW LEVEL SECURITY;

-- Users can only read their own module permissions.
-- No INSERT/UPDATE/DELETE policies for authenticated users:
-- only Supabase Dashboard / service_role can grant or revoke access.
CREATE POLICY "user_module_access_select_own"
  ON public.user_module_access FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

-- 2. Helper function to check module access in RLS
CREATE OR REPLACE FUNCTION public.has_module_access(
  target_user_id UUID,
  target_module TEXT
)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_module_access
    WHERE user_id = target_user_id
      AND module_type = target_module
  );
$$;

-- 3. Update handle_new_user() to grant ONLY 'home' access by default
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, email, mobile_number)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', ''),
    COALESCE(NEW.email, ''),
    COALESCE(NEW.phone, NEW.raw_user_meta_data->>'mobile_number')
  )
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.user_settings (user_id, currency, date_format, theme)
  VALUES (NEW.id, 'INR', 'DD/MM/YYYY', 'light')
  ON CONFLICT (user_id) DO NOTHING;

  INSERT INTO public.user_module_access (user_id, module_type)
  VALUES (NEW.id, 'home')
  ON CONFLICT (user_id, module_type) DO NOTHING;

  PERFORM public.initialize_default_categories(NEW.id);

  RETURN NEW;
END;
$$;

-- 4. Safe backfill for existing users: grant 'home' access only (never 'personal')
INSERT INTO public.user_module_access (user_id, module_type)
SELECT id, 'home'
FROM auth.users
ON CONFLICT (user_id, module_type) DO NOTHING;

-- 5. Update RLS policies on categories to enforce module access
DROP POLICY IF EXISTS "categories_select_own" ON public.categories;
DROP POLICY IF EXISTS "categories_insert_own" ON public.categories;
DROP POLICY IF EXISTS "categories_update_own" ON public.categories;
DROP POLICY IF EXISTS "categories_delete_own" ON public.categories;

CREATE POLICY "categories_select_own"
  ON public.categories FOR SELECT
  USING (
    auth.uid() = user_id
    AND public.has_module_access(auth.uid(), module_type)
  );

CREATE POLICY "categories_insert_own"
  ON public.categories FOR INSERT
  WITH CHECK (
    auth.uid() = user_id
    AND public.has_module_access(auth.uid(), module_type)
  );

CREATE POLICY "categories_update_own"
  ON public.categories FOR UPDATE
  USING (
    auth.uid() = user_id
    AND public.has_module_access(auth.uid(), module_type)
  )
  WITH CHECK (
    auth.uid() = user_id
    AND public.has_module_access(auth.uid(), module_type)
  );

CREATE POLICY "categories_delete_own"
  ON public.categories FOR DELETE
  USING (
    auth.uid() = user_id
    AND public.has_module_access(auth.uid(), module_type)
  );

-- 6. Update RLS policies on transactions to enforce module access
DROP POLICY IF EXISTS "transactions_select_own" ON public.transactions;
DROP POLICY IF EXISTS "transactions_insert_own" ON public.transactions;
DROP POLICY IF EXISTS "transactions_update_own" ON public.transactions;
DROP POLICY IF EXISTS "transactions_delete_own" ON public.transactions;

CREATE POLICY "transactions_select_own"
  ON public.transactions FOR SELECT
  USING (
    auth.uid() = user_id
    AND public.has_module_access(auth.uid(), module_type)
  );

CREATE POLICY "transactions_insert_own"
  ON public.transactions FOR INSERT
  WITH CHECK (
    auth.uid() = user_id
    AND public.has_module_access(auth.uid(), module_type)
    AND EXISTS (
      SELECT 1 FROM public.categories c
      WHERE c.id = category_id
        AND c.user_id = auth.uid()
        AND c.module_type = module_type
        AND c.category_type = transaction_type
    )
  );

CREATE POLICY "transactions_update_own"
  ON public.transactions FOR UPDATE
  USING (
    auth.uid() = user_id
    AND public.has_module_access(auth.uid(), module_type)
  )
  WITH CHECK (
    auth.uid() = user_id
    AND public.has_module_access(auth.uid(), module_type)
    AND EXISTS (
      SELECT 1 FROM public.categories c
      WHERE c.id = category_id
        AND c.user_id = auth.uid()
        AND c.module_type = module_type
        AND c.category_type = transaction_type
    )
  );

CREATE POLICY "transactions_delete_own"
  ON public.transactions FOR DELETE
  USING (
    auth.uid() = user_id
    AND public.has_module_access(auth.uid(), module_type)
  );

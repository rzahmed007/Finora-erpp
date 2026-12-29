-- ============================================================================
-- FINORA — Initial Supabase Schema, RLS Policies, Triggers & Storage
-- ============================================================================

-- Enable pgcrypto / uuid-ossp if needed (gen_random_uuid() is built-in on PG13+)
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ============================================================================
-- 1. HELPER FUNCTIONS
-- ============================================================================

CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

-- ============================================================================
-- 2. TABLES
-- ============================================================================

-- A. Profiles
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL DEFAULT '',
  email TEXT NOT NULL DEFAULT '',
  mobile_number TEXT,
  avatar_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TRIGGER trg_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- B. Categories
CREATE TABLE IF NOT EXISTS public.categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  module_type TEXT NOT NULL CHECK (module_type IN ('home', 'personal')),
  category_type TEXT NOT NULL CHECK (category_type IN ('income', 'expense')),
  name TEXT NOT NULL CHECK (char_length(trim(name)) > 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_categories_user_module_type_name UNIQUE (user_id, module_type, category_type, name)
);

CREATE INDEX IF NOT EXISTS idx_categories_user_module
  ON public.categories(user_id, module_type, category_type);

CREATE TRIGGER trg_categories_updated_at
  BEFORE UPDATE ON public.categories
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- C. Transactions
CREATE TABLE IF NOT EXISTS public.transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  module_type TEXT NOT NULL CHECK (module_type IN ('home', 'personal')),
  transaction_type TEXT NOT NULL CHECK (transaction_type IN ('income', 'expense')),
  category_id UUID NOT NULL REFERENCES public.categories(id) ON DELETE RESTRICT,
  amount NUMERIC(12, 2) NOT NULL CHECK (amount > 0),
  description TEXT NOT NULL DEFAULT '',
  transaction_date DATE NOT NULL DEFAULT CURRENT_DATE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_transactions_user_module_date
  ON public.transactions(user_id, module_type, transaction_date DESC);

CREATE INDEX IF NOT EXISTS idx_transactions_category_id
  ON public.transactions(category_id);

CREATE TRIGGER trg_transactions_updated_at
  BEFORE UPDATE ON public.transactions
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- Enforce that transaction.category_id belongs to the same user, module_type, and transaction_type
CREATE OR REPLACE FUNCTION public.validate_transaction_category()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
  cat_record RECORD;
BEGIN
  SELECT user_id, module_type, category_type
  INTO cat_record
  FROM public.categories
  WHERE id = NEW.category_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Referenced category does not exist';
  END IF;

  IF cat_record.user_id <> NEW.user_id THEN
    RAISE EXCEPTION 'Category does not belong to the transaction user';
  END IF;

  IF cat_record.module_type <> NEW.module_type THEN
    RAISE EXCEPTION 'Category module_type (%) does not match transaction module_type (%)',
      cat_record.module_type, NEW.module_type;
  END IF;

  IF cat_record.category_type <> NEW.transaction_type THEN
    RAISE EXCEPTION 'Category type (%) does not match transaction_type (%)',
      cat_record.category_type, NEW.transaction_type;
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_transactions_validate_category
  BEFORE INSERT OR UPDATE ON public.transactions
  FOR EACH ROW
  EXECUTE FUNCTION public.validate_transaction_category();

-- D. User Settings
CREATE TABLE IF NOT EXISTS public.user_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  currency TEXT NOT NULL DEFAULT 'INR',
  date_format TEXT NOT NULL DEFAULT 'DD/MM/YYYY',
  theme TEXT NOT NULL DEFAULT 'light',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TRIGGER trg_user_settings_updated_at
  BEFORE UPDATE ON public.user_settings
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- ============================================================================
-- 3. ROW LEVEL SECURITY (RLS)
-- ============================================================================

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_settings ENABLE ROW LEVEL SECURITY;

-- Profiles Policies
CREATE POLICY "profiles_select_own"
  ON public.profiles FOR SELECT
  USING (auth.uid() = id);

CREATE POLICY "profiles_insert_own"
  ON public.profiles FOR INSERT
  WITH CHECK (auth.uid() = id);

CREATE POLICY "profiles_update_own"
  ON public.profiles FOR UPDATE
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

CREATE POLICY "profiles_delete_own"
  ON public.profiles FOR DELETE
  USING (auth.uid() = id);

-- Categories Policies
CREATE POLICY "categories_select_own"
  ON public.categories FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "categories_insert_own"
  ON public.categories FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "categories_update_own"
  ON public.categories FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "categories_delete_own"
  ON public.categories FOR DELETE
  USING (auth.uid() = user_id);

-- Transactions Policies (also enforces category ownership & module match)
CREATE POLICY "transactions_select_own"
  ON public.transactions FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "transactions_insert_own"
  ON public.transactions FOR INSERT
  WITH CHECK (
    auth.uid() = user_id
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
  USING (auth.uid() = user_id)
  WITH CHECK (
    auth.uid() = user_id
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
  USING (auth.uid() = user_id);

-- User Settings Policies
CREATE POLICY "user_settings_select_own"
  ON public.user_settings FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "user_settings_insert_own"
  ON public.user_settings FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "user_settings_update_own"
  ON public.user_settings FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "user_settings_delete_own"
  ON public.user_settings FOR DELETE
  USING (auth.uid() = user_id);

-- ============================================================================
-- 4. DEFAULT CATEGORIES & NEW USER INITIALIZATION
-- ============================================================================

CREATE OR REPLACE FUNCTION public.initialize_default_categories(target_user_id UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Home Income
  INSERT INTO public.categories (user_id, module_type, category_type, name)
  VALUES
    (target_user_id, 'home', 'income', 'Tuition Classes'),
    (target_user_id, 'home', 'income', 'Salary'),
    (target_user_id, 'home', 'income', 'Business'),
    (target_user_id, 'home', 'income', 'Freelance'),
    (target_user_id, 'home', 'income', 'Other Income'),
  -- Home Expenses
    (target_user_id, 'home', 'expense', 'Grocery'),
    (target_user_id, 'home', 'expense', 'Rent'),
    (target_user_id, 'home', 'expense', 'Electricity'),
    (target_user_id, 'home', 'expense', 'Water Bill'),
    (target_user_id, 'home', 'expense', 'Medical'),
    (target_user_id, 'home', 'expense', 'Transportation'),
    (target_user_id, 'home', 'expense', 'Education'),
    (target_user_id, 'home', 'expense', 'Household Shopping'),
    (target_user_id, 'home', 'expense', 'Internet'),
    (target_user_id, 'home', 'expense', 'Other Expenses'),
  -- Personal Income
    (target_user_id, 'personal', 'income', 'Salary'),
    (target_user_id, 'personal', 'income', 'Freelance'),
    (target_user_id, 'personal', 'income', 'Business'),
    (target_user_id, 'personal', 'income', 'Investments'),
    (target_user_id, 'personal', 'income', 'Bonus'),
    (target_user_id, 'personal', 'income', 'Other Income'),
  -- Personal Expenses
    (target_user_id, 'personal', 'expense', 'Food & Dining'),
    (target_user_id, 'personal', 'expense', 'Shopping'),
    (target_user_id, 'personal', 'expense', 'Transportation'),
    (target_user_id, 'personal', 'expense', 'Rent'),
    (target_user_id, 'personal', 'expense', 'Entertainment'),
    (target_user_id, 'personal', 'expense', 'Health & Fitness'),
    (target_user_id, 'personal', 'expense', 'Education'),
    (target_user_id, 'personal', 'expense', 'Bills & Utilities'),
    (target_user_id, 'personal', 'expense', 'Travel'),
    (target_user_id, 'personal', 'expense', 'Other Expenses')
  ON CONFLICT (user_id, module_type, category_type, name) DO NOTHING;
END;
$$;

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

  PERFORM public.initialize_default_categories(NEW.id);

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

-- ============================================================================
-- 5. STORAGE BUCKET & POLICIES FOR AVATARS
-- ============================================================================

INSERT INTO storage.buckets (id, name, public)
VALUES ('avatars', 'avatars', true)
ON CONFLICT (id) DO NOTHING;

-- Allow authenticated users to upload their own avatar into <user_id>/<filename>
CREATE POLICY "avatars_insert_own"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'avatars'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

-- Allow authenticated users to update their own avatar
CREATE POLICY "avatars_update_own"
  ON storage.objects FOR UPDATE
  TO authenticated
  USING (
    bucket_id = 'avatars'
    AND (storage.foldername(name))[1] = auth.uid()::text
  )
  WITH CHECK (
    bucket_id = 'avatars'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

-- Allow authenticated users to delete their own avatar
CREATE POLICY "avatars_delete_own"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'avatars'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

-- Allow public read access to avatars (for rendering avatar_url in UI)
CREATE POLICY "avatars_select_public"
  ON storage.objects FOR SELECT
  TO public
  USING (bucket_id = 'avatars');

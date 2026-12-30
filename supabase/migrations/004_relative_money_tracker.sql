-- ============================================================================
-- FINORA - Relative Money Tracker (Home Finance Module)
-- Migration: 004_relative_money_tracker.sql
-- ============================================================================

-- 1. Table: home_relatives
CREATE TABLE IF NOT EXISTS public.home_relatives (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL CHECK (char_length(trim(name)) > 0),
  relationship TEXT NOT NULL DEFAULT 'Other',
  mobile_number TEXT,
  notes TEXT,
  is_archived BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_home_relatives_user_id
  ON public.home_relatives(user_id);

CREATE INDEX IF NOT EXISTS idx_home_relatives_user_archived
  ON public.home_relatives(user_id, is_archived);

-- 2. Table: home_relative_money_records
CREATE TABLE IF NOT EXISTS public.home_relative_money_records (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  relative_id UUID NOT NULL REFERENCES public.home_relatives(id) ON DELETE RESTRICT,
  amount NUMERIC(14, 2) NOT NULL CHECK (amount > 0),
  money_type TEXT NOT NULL CHECK (money_type IN ('borrowed', 'support')),
  received_date DATE NOT NULL,
  due_date DATE,
  description TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_home_relative_money_records_user_id
  ON public.home_relative_money_records(user_id);

CREATE INDEX IF NOT EXISTS idx_home_relative_money_records_relative_id
  ON public.home_relative_money_records(relative_id);

CREATE INDEX IF NOT EXISTS idx_home_relative_money_records_received_date
  ON public.home_relative_money_records(user_id, received_date DESC);

-- 3. Table: home_relative_repayments
CREATE TABLE IF NOT EXISTS public.home_relative_repayments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  money_record_id UUID NOT NULL REFERENCES public.home_relative_money_records(id) ON DELETE CASCADE,
  amount NUMERIC(14, 2) NOT NULL CHECK (amount > 0),
  repayment_date DATE NOT NULL,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_home_relative_repayments_user_id
  ON public.home_relative_repayments(user_id);

CREATE INDEX IF NOT EXISTS idx_home_relative_repayments_record_id
  ON public.home_relative_repayments(money_record_id);

-- 4. Updated_at trigger helper
CREATE OR REPLACE FUNCTION public.set_relative_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_home_relatives_updated_at ON public.home_relatives;
CREATE TRIGGER trg_home_relatives_updated_at
  BEFORE UPDATE ON public.home_relatives
  FOR EACH ROW
  EXECUTE FUNCTION public.set_relative_updated_at();

DROP TRIGGER IF EXISTS trg_home_relative_money_records_updated_at ON public.home_relative_money_records;
CREATE TRIGGER trg_home_relative_money_records_updated_at
  BEFORE UPDATE ON public.home_relative_money_records
  FOR EACH ROW
  EXECUTE FUNCTION public.set_relative_updated_at();

-- 5. Repayment validation trigger (prevents exceeding borrowed amount & race conditions)
CREATE OR REPLACE FUNCTION public.validate_relative_repayment()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
  v_record_amount NUMERIC(14, 2);
  v_money_type TEXT;
  v_record_user_id UUID;
  v_existing_repaid NUMERIC(14, 2);
BEGIN
  -- Lock the parent money record row to prevent concurrent over-repayment
  SELECT amount, money_type, user_id
    INTO v_record_amount, v_money_type, v_record_user_id
  FROM public.home_relative_money_records
  WHERE id = NEW.money_record_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Money record not found.';
  END IF;

  IF v_record_user_id <> NEW.user_id THEN
    RAISE EXCEPTION 'Unauthorized: money record does not belong to user.';
  END IF;

  IF v_money_type <> 'borrowed' THEN
    RAISE EXCEPTION 'Repayments can only be recorded for borrowed money.';
  END IF;

  SELECT COALESCE(SUM(amount), 0)
    INTO v_existing_repaid
  FROM public.home_relative_repayments
  WHERE money_record_id = NEW.money_record_id
    AND (TG_OP = 'INSERT' OR id <> NEW.id);

  IF (v_existing_repaid + NEW.amount) > v_record_amount THEN
    RAISE EXCEPTION 'Repayment exceeds outstanding balance (remaining: %).',
      (v_record_amount - v_existing_repaid);
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_validate_relative_repayment ON public.home_relative_repayments;
CREATE TRIGGER trg_validate_relative_repayment
  BEFORE INSERT OR UPDATE ON public.home_relative_repayments
  FOR EACH ROW
  EXECUTE FUNCTION public.validate_relative_repayment();

-- 6. Row Level Security (RLS)
ALTER TABLE public.home_relatives ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.home_relative_money_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.home_relative_repayments ENABLE ROW LEVEL SECURITY;

-- Policies: home_relatives
DROP POLICY IF EXISTS "Users can view own relatives" ON public.home_relatives;
CREATE POLICY "Users can view own relatives"
  ON public.home_relatives FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert own relatives" ON public.home_relatives;
CREATE POLICY "Users can insert own relatives"
  ON public.home_relatives FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update own relatives" ON public.home_relatives;
CREATE POLICY "Users can update own relatives"
  ON public.home_relatives FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete own relatives" ON public.home_relatives;
CREATE POLICY "Users can delete own relatives"
  ON public.home_relatives FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- Policies: home_relative_money_records
DROP POLICY IF EXISTS "Users can view own relative money records" ON public.home_relative_money_records;
CREATE POLICY "Users can view own relative money records"
  ON public.home_relative_money_records FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert own relative money records" ON public.home_relative_money_records;
CREATE POLICY "Users can insert own relative money records"
  ON public.home_relative_money_records FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = user_id
    AND EXISTS (
      SELECT 1 FROM public.home_relatives r
      WHERE r.id = relative_id AND r.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "Users can update own relative money records" ON public.home_relative_money_records;
CREATE POLICY "Users can update own relative money records"
  ON public.home_relative_money_records FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (
    auth.uid() = user_id
    AND EXISTS (
      SELECT 1 FROM public.home_relatives r
      WHERE r.id = relative_id AND r.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "Users can delete own relative money records" ON public.home_relative_money_records;
CREATE POLICY "Users can delete own relative money records"
  ON public.home_relative_money_records FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- Policies: home_relative_repayments
DROP POLICY IF EXISTS "Users can view own relative repayments" ON public.home_relative_repayments;
CREATE POLICY "Users can view own relative repayments"
  ON public.home_relative_repayments FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert own relative repayments" ON public.home_relative_repayments;
CREATE POLICY "Users can insert own relative repayments"
  ON public.home_relative_repayments FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = user_id
    AND EXISTS (
      SELECT 1 FROM public.home_relative_money_records mr
      WHERE mr.id = money_record_id
        AND mr.user_id = auth.uid()
        AND mr.money_type = 'borrowed'
    )
  );

DROP POLICY IF EXISTS "Users can update own relative repayments" ON public.home_relative_repayments;
CREATE POLICY "Users can update own relative repayments"
  ON public.home_relative_repayments FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (
    auth.uid() = user_id
    AND EXISTS (
      SELECT 1 FROM public.home_relative_money_records mr
      WHERE mr.id = money_record_id
        AND mr.user_id = auth.uid()
        AND mr.money_type = 'borrowed'
    )
  );

DROP POLICY IF EXISTS "Users can delete own relative repayments" ON public.home_relative_repayments;
CREATE POLICY "Users can delete own relative repayments"
  ON public.home_relative_repayments FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

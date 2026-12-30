-- ============================================================================
-- FINORA — Atomic Delete Relative RPC (cascades relative_transactions & ledger)
-- ============================================================================

CREATE OR REPLACE FUNCTION public.delete_relative_cascade(target_relative_id UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
DECLARE
  v_user_id UUID := auth.uid();
  v_ledger_ids UUID[];
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;

  -- Ensure the relative exists and belongs to the current user
  IF NOT EXISTS (
    SELECT 1
    FROM public.relatives
    WHERE id = target_relative_id
      AND user_id = v_user_id
  ) THEN
    RAISE EXCEPTION 'Relative not found or access denied';
  END IF;

  -- Collect linked ledger transaction IDs before cascading delete
  SELECT COALESCE(array_agg(ledger_transaction_id), ARRAY[]::UUID[])
  INTO v_ledger_ids
  FROM public.relative_transactions
  WHERE relative_id = target_relative_id
    AND user_id = v_user_id
    AND ledger_transaction_id IS NOT NULL;

  -- Delete the relative (cascades to relative_transactions)
  DELETE FROM public.relatives
  WHERE id = target_relative_id
    AND user_id = v_user_id;

  -- Delete linked main ledger transactions
  IF array_length(v_ledger_ids, 1) IS NOT NULL THEN
    DELETE FROM public.transactions
    WHERE id = ANY(v_ledger_ids)
      AND user_id = v_user_id;
  END IF;
END;
$$;

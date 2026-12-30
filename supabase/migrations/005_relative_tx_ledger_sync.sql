-- Link relative_transactions to main transactions ledger for safe two-way sync
alter table public.relative_transactions
  add column if not exists ledger_transaction_id uuid references public.transactions(id) on delete set null;

create unique index if not exists idx_relative_transactions_ledger_tx_id
  on public.relative_transactions(ledger_transaction_id)
  where ledger_transaction_id is not null;

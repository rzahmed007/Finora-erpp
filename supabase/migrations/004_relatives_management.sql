-- Relatives Management Module
-- Tables: public.relatives, public.relative_transactions

create table if not exists public.relatives (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  phone text not null default '',
  note text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_relatives_user_id on public.relatives(user_id);

alter table public.relatives enable row level security;

create policy "Users can view their own relatives"
  on public.relatives for select
  using (auth.uid() = user_id);

create policy "Users can insert their own relatives"
  on public.relatives for insert
  with check (auth.uid() = user_id);

create policy "Users can update their own relatives"
  on public.relatives for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users can delete their own relatives"
  on public.relatives for delete
  using (auth.uid() = user_id);

create table if not exists public.relative_transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  relative_id uuid not null references public.relatives(id) on delete cascade,
  transaction_type text not null check (
    transaction_type in (
      'money_received',
      'money_given',
      'repayment_received',
      'repayment_made'
    )
  ),
  amount numeric(14, 2) not null check (amount > 0),
  transaction_date date not null,
  description text not null default '',
  payment_status text not null default 'completed' check (
    payment_status in ('completed', 'pending', 'partial')
  ),
  created_at timestamptz not null default now()
);

create index if not exists idx_relative_transactions_user_id
  on public.relative_transactions(user_id);

create index if not exists idx_relative_transactions_relative_id
  on public.relative_transactions(relative_id);

create index if not exists idx_relative_transactions_date
  on public.relative_transactions(transaction_date desc);

alter table public.relative_transactions enable row level security;

create policy "Users can view their own relative transactions"
  on public.relative_transactions for select
  using (auth.uid() = user_id);

create policy "Users can insert their own relative transactions"
  on public.relative_transactions for insert
  with check (auth.uid() = user_id);

create policy "Users can update their own relative transactions"
  on public.relative_transactions for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users can delete their own relative transactions"
  on public.relative_transactions for delete
  using (auth.uid() = user_id);

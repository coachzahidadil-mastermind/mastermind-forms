-- Payment columns on the existing orders table. Idempotent, safe to re-run.
alter table public.orders add column if not exists payment_provider text;
alter table public.orders add column if not exists provider_transaction_id text;
alter table public.orders add column if not exists paid_amount numeric;
alter table public.orders add column if not exists paid_currency text;
alter table public.orders add column if not exists paid_at timestamptz;

-- One YouCan Pay transaction can only ever mark one order paid.
create unique index if not exists orders_provider_txn_uidx
  on public.orders (provider_transaction_id)
  where provider_transaction_id is not null;

-- Only create this if the app has no equivalent grant table yet.
create table if not exists public.course_grants (
  id uuid primary key default gen_random_uuid(),
  order_id text not null unique,
  buyer_email text,
  product text,
  source text,
  granted_at timestamptz not null default now()
);

-- Receipt queue used when no mail provider key is configured.
create table if not exists public.email_outbox (
  id uuid primary key default gen_random_uuid(),
  to text not null,
  subject text,
  html text,
  text text,
  order_id text,
  created_at timestamptz not null default now()
);

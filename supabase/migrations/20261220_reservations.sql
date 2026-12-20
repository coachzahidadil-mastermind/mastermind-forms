-- حجوزات ما قبل البيع: البيع والبرامج كيتفتحو 1 يناير 2027، والحجز كيضمن خصم 30%.
create table if not exists public.reservations (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(btrim(name)) between 2 and 120),
  phone text not null check (char_length(regexp_replace(phone, '\D', '', 'g')) >= 9),
  product_slug text,
  product_name text,
  note text,
  consent boolean not null default false check (consent = true),
  created_at timestamptz not null default now()
);

create index if not exists reservations_created_idx on public.reservations (created_at desc);

alter table public.reservations enable row level security;

-- ما كاين حتى قراية من المتصفح: غير الإدخال، والقراية من service role (لوحة الإدارة).
drop policy if exists reservations_insert_public on public.reservations;
create policy reservations_insert_public on public.reservations for insert to anon, authenticated with check (consent = true);

grant insert on public.reservations to anon, authenticated;
grant all on public.reservations to service_role;

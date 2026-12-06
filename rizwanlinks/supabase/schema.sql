-- =============================================================================
-- RizwanLinks Supabase PostgreSQL Schema, RLS Policies & Realtime Setup
-- Run this entire script in your Supabase Dashboard -> SQL Editor
-- =============================================================================

-- 1. Extensions
create extension if not exists pgcrypto;

-- 2. Admin Allowlist Table (isolates authorized admin users)
create table if not exists public.admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  created_at timestamptz not null default now()
);

alter table public.admin_users enable row level security;

-- Helper function to verify if the current session belongs to an authorized admin
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.admin_users
    where user_id = auth.uid()
  );
$$;

-- Only an authenticated user can check their own admin_users row; no client writes allowed
drop policy if exists "Admins can read own record" on public.admin_users;
create policy "Admins can read own record"
  on public.admin_users
  for select
  to authenticated
  using (auth.uid() = user_id);

-- 3. Categories Table (for Admin Category Management)
create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null unique check (char_length(trim(name)) between 1 and 40),
  created_at timestamptz not null default now()
);

alter table public.categories enable row level security;

drop policy if exists "Public can read categories" on public.categories;
create policy "Public can read categories"
  on public.categories
  for select
  to anon, authenticated
  using (true);

drop policy if exists "Admins can insert categories" on public.categories;
create policy "Admins can insert categories"
  on public.categories
  for insert
  to authenticated
  with check (public.is_admin());

drop policy if exists "Admins can update categories" on public.categories;
create policy "Admins can update categories"
  on public.categories
  for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "Admins can delete categories" on public.categories;
create policy "Admins can delete categories"
  on public.categories
  for delete
  to authenticated
  using (public.is_admin());

-- 4. Referral Links Table
create table if not exists public.referral_links (
  id uuid primary key default gen_random_uuid(),
  platform_name text not null check (char_length(trim(platform_name)) between 1 and 80),
  referral_url text not null check (
    char_length(trim(referral_url)) between 8 and 1000
    and referral_url ~* '^https?://.+'
  ),
  description text not null check (char_length(trim(description)) between 1 and 300),
  category text not null check (char_length(trim(category)) between 1 and 40),
  logo_url text null check (
    logo_url is null
    or logo_url = ''
    or (char_length(logo_url) <= 1000 and logo_url ~* '^https?://.+')
  ),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_referral_links_created_at
  on public.referral_links (created_at desc);

create index if not exists idx_referral_links_category
  on public.referral_links (category);

-- Automatically maintain updated_at on every row update
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_referral_links_updated_at on public.referral_links;
create trigger trg_referral_links_updated_at
  before update on public.referral_links
  for each row
  execute function public.set_updated_at();

-- Enable Row Level Security (RLS) on referral_links
alter table public.referral_links enable row level security;

-- Public visitors can read only active referral links; admins can read all
drop policy if exists "Public can read active referral links" on public.referral_links;
create policy "Public can read active referral links"
  on public.referral_links
  for select
  to anon, authenticated
  using (is_active = true or public.is_admin());

-- Only authorized admins can insert, update, or delete referral links
drop policy if exists "Admins can insert referral links" on public.referral_links;
create policy "Admins can insert referral links"
  on public.referral_links
  for insert
  to authenticated
  with check (public.is_admin());

drop policy if exists "Admins can update referral links" on public.referral_links;
create policy "Admins can update referral links"
  on public.referral_links
  for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "Admins can delete referral links" on public.referral_links;
create policy "Admins can delete referral links"
  on public.referral_links
  for delete
  to authenticated
  using (public.is_admin());

-- 5. Enable Realtime updates for public homepage sync
do $$
begin
  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'referral_links'
  ) then
    alter publication supabase_realtime add table public.referral_links;
  end if;

  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'categories'
  ) then
    alter publication supabase_realtime add table public.categories;
  end if;
end $$;

-- =============================================================================
-- 6. GRANT ADMIN ACCESS TO YOUR SUPABASE AUTH USER (RUN AFTER CREATING USER)
-- Step A: Create your user in Supabase Dashboard -> Authentication -> Users
-- Step B: Replace 'your-admin-email@example.com' below and run this snippet:
--
-- insert into public.admin_users (user_id, email)
-- select id, email
-- from auth.users
-- where email = 'your-admin-email@example.com'
-- on conflict (user_id) do nothing;
-- =============================================================================

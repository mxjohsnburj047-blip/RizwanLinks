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

-- 5. Website Appearance Settings (Singleton row id = 'default')
create table if not exists public.site_settings (
  id text primary key default 'default' check (id = 'default'),
  logo_url text null check (
    logo_url is null
    or logo_url = ''
    or (char_length(logo_url) <= 1000 and logo_url ~* '^https?://.+')
  ),
  slideshow_enabled boolean not null default true,
  slideshow_interval_seconds integer not null default 4 check (slideshow_interval_seconds in (2, 3, 4, 5)),
  background_opacity integer not null default 35 check (background_opacity between 5 and 85),
  background_blur integer not null default 6 check (background_blur between 0 and 24),
  twitter_url text null check (
    twitter_url is null
    or twitter_url = ''
    or (char_length(twitter_url) <= 300 and twitter_url ~* '^https?://.+')
  ),
  linkedin_url text null check (
    linkedin_url is null
    or linkedin_url = ''
    or (char_length(linkedin_url) <= 300 and linkedin_url ~* '^https?://.+')
  ),
  github_url text null check (
    github_url is null
    or github_url = ''
    or (char_length(github_url) <= 300 and github_url ~* '^https?://.+')
  ),
  whatsapp_url text null check (
    whatsapp_url is null
    or whatsapp_url = ''
    or (char_length(whatsapp_url) <= 300 and whatsapp_url ~* '^https?://.+')
  ),
  facebook_url text null check (
    facebook_url is null
    or facebook_url = ''
    or (char_length(facebook_url) <= 300 and facebook_url ~* '^https?://.+')
  ),
  contact_email text null check (
    contact_email is null
    or contact_email = ''
    or (char_length(contact_email) <= 160 and contact_email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$')
  ),
  youtube_url text null check (
    youtube_url is null
    or youtube_url = ''
    or (char_length(youtube_url) <= 300 and youtube_url ~* '^https?://.+')
  ),
  tiktok_url text null check (
    tiktok_url is null
    or tiktok_url = ''
    or (char_length(tiktok_url) <= 300 and tiktok_url ~* '^https?://.+')
  ),
  instagram_url text null check (
    instagram_url is null
    or instagram_url = ''
    or (char_length(instagram_url) <= 300 and instagram_url ~* '^https?://.+')
  ),
  telegram_url text null check (
    telegram_url is null
    or telegram_url = ''
    or (char_length(telegram_url) <= 300 and telegram_url ~* '^https?://.+')
  ),
  custom_social_links jsonb not null default '[]'::jsonb check (
    jsonb_typeof(custom_social_links) = 'array'
    and jsonb_array_length(custom_social_links) <= 15
  ),
  updated_at timestamptz not null default now()
);

alter table public.site_settings
  add column if not exists twitter_url text null check (
    twitter_url is null
    or twitter_url = ''
    or (char_length(twitter_url) <= 300 and twitter_url ~* '^https?://.+')
  ),
  add column if not exists linkedin_url text null check (
    linkedin_url is null
    or linkedin_url = ''
    or (char_length(linkedin_url) <= 300 and linkedin_url ~* '^https?://.+')
  ),
  add column if not exists github_url text null check (
    github_url is null
    or github_url = ''
    or (char_length(github_url) <= 300 and github_url ~* '^https?://.+')
  ),
  add column if not exists whatsapp_url text null check (
    whatsapp_url is null
    or whatsapp_url = ''
    or (char_length(whatsapp_url) <= 300 and whatsapp_url ~* '^https?://.+')
  ),
  add column if not exists facebook_url text null check (
    facebook_url is null
    or facebook_url = ''
    or (char_length(facebook_url) <= 300 and facebook_url ~* '^https?://.+')
  ),
  add column if not exists contact_email text null check (
    contact_email is null
    or contact_email = ''
    or (char_length(contact_email) <= 160 and contact_email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$')
  ),
  add column if not exists youtube_url text null check (
    youtube_url is null
    or youtube_url = ''
    or (char_length(youtube_url) <= 300 and youtube_url ~* '^https?://.+')
  ),
  add column if not exists tiktok_url text null check (
    tiktok_url is null
    or tiktok_url = ''
    or (char_length(tiktok_url) <= 300 and tiktok_url ~* '^https?://.+')
  ),
  add column if not exists instagram_url text null check (
    instagram_url is null
    or instagram_url = ''
    or (char_length(instagram_url) <= 300 and instagram_url ~* '^https?://.+')
  ),
  add column if not exists telegram_url text null check (
    telegram_url is null
    or telegram_url = ''
    or (char_length(telegram_url) <= 300 and telegram_url ~* '^https?://.+')
  ),
  add column if not exists custom_social_links jsonb not null default '[]'::jsonb check (
    jsonb_typeof(custom_social_links) = 'array'
    and jsonb_array_length(custom_social_links) <= 15
  );

drop trigger if exists trg_site_settings_updated_at on public.site_settings;
create trigger trg_site_settings_updated_at
  before update on public.site_settings
  for each row
  execute function public.set_updated_at();

alter table public.site_settings enable row level security;

drop policy if exists "Public can read site settings" on public.site_settings;
create policy "Public can read site settings"
  on public.site_settings
  for select
  to anon, authenticated
  using (true);

drop policy if exists "Admins can insert site settings" on public.site_settings;
create policy "Admins can insert site settings"
  on public.site_settings
  for insert
  to authenticated
  with check (public.is_admin());

drop policy if exists "Admins can update site settings" on public.site_settings;
create policy "Admins can update site settings"
  on public.site_settings
  for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

insert into public.site_settings (id)
values ('default')
on conflict (id) do nothing;

-- 6. Background Slideshow Images Table
create table if not exists public.background_images (
  id uuid primary key default gen_random_uuid(),
  image_url text not null check (
    char_length(trim(image_url)) between 8 and 1000
    and image_url ~* '^https?://.+'
  ),
  storage_path text not null,
  file_name text not null default '',
  sort_order integer not null default 0,
  is_enabled boolean not null default true,
  created_at timestamptz not null default now()
);

create index if not exists idx_background_images_order
  on public.background_images (sort_order asc, created_at asc);

alter table public.background_images enable row level security;

drop policy if exists "Public can read enabled background images" on public.background_images;
create policy "Public can read enabled background images"
  on public.background_images
  for select
  to anon, authenticated
  using (is_enabled = true or public.is_admin());

drop policy if exists "Admins can insert background images" on public.background_images;
create policy "Admins can insert background images"
  on public.background_images
  for insert
  to authenticated
  with check (public.is_admin());

drop policy if exists "Admins can update background images" on public.background_images;
create policy "Admins can update background images"
  on public.background_images
  for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "Admins can delete background images" on public.background_images;
create policy "Admins can delete background images"
  on public.background_images
  for delete
  to authenticated
  using (public.is_admin());

-- 7. Supabase Storage Bucket & Policies for Logos and Background Slideshow
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'site-assets',
  'site-assets',
  true,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/svg+xml']
)
on conflict (id) do update
set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Public can view site assets" on storage.objects;
create policy "Public can view site assets"
  on storage.objects
  for select
  to anon, authenticated
  using (bucket_id = 'site-assets');

drop policy if exists "Admins can upload site assets" on storage.objects;
create policy "Admins can upload site assets"
  on storage.objects
  for insert
  to authenticated
  with check (bucket_id = 'site-assets' and public.is_admin());

drop policy if exists "Admins can update site assets" on storage.objects;
create policy "Admins can update site assets"
  on storage.objects
  for update
  to authenticated
  using (bucket_id = 'site-assets' and public.is_admin())
  with check (bucket_id = 'site-assets' and public.is_admin());

drop policy if exists "Admins can delete site assets" on storage.objects;
create policy "Admins can delete site assets"
  on storage.objects
  for delete
  to authenticated
  using (bucket_id = 'site-assets' and public.is_admin());

-- 8. Enable Realtime updates for public homepage sync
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

  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'site_settings'
  ) then
    alter publication supabase_realtime add table public.site_settings;
  end if;

  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'background_images'
  ) then
    alter publication supabase_realtime add table public.background_images;
  end if;
end $$;

-- =============================================================================
-- 9. GRANT ADMIN ACCESS TO YOUR SUPABASE AUTH USER (RUN AFTER CREATING USER)
-- Step A: Create your user in Supabase Dashboard -> Authentication -> Users
-- Step B: Replace 'your-admin-email@example.com' below and run this snippet:
--
-- insert into public.admin_users (user_id, email)
-- select id, email
-- from auth.users
-- where email = 'your-admin-email@example.com'
-- on conflict (user_id) do nothing;
-- =============================================================================

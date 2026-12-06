# RizwanLinks – Supabase & Netlify Setup Guide

## 1. Create Supabase Project
1. Go to [supabase.com](https://supabase.com) and create a new free-tier project.
2. Open **Project Settings → API** and copy:
   - **Project URL** → `VITE_SUPABASE_URL`
   - **anon / public key** → `VITE_SUPABASE_ANON_KEY`
   - *(Never use or expose the `service_role` key in frontend code.)*

## 2. Create Database Tables, Storage Bucket, RLS Policies & Realtime
1. Open **SQL Editor** in your Supabase Dashboard.
2. Paste and run the entire contents of `supabase/schema.sql`.
3. This creates `referral_links`, `categories`, `admin_users`, `site_settings`, `background_images`, the public `site-assets` Storage bucket (for logo and slideshow background uploads), Row Level Security (RLS) policies, `updated_at` triggers, and Realtime sync.

## 3. Create Your Admin Login User
1. Open **Authentication → Users → Add user** and create an email/password user for yourself.
2. Run this query in **SQL Editor** (replace with your email) to authorize your account as an admin:

```sql
insert into public.admin_users (user_id, email)
select id, email
from auth.users
where email = 'your-admin-email@example.com'
on conflict (user_id) do nothing;
```

## 4. Configure Environment Variables & Deploy to Netlify
1. For local development, copy `.env.example` to `.env` and fill in `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.
2. In **Netlify**:
   - Connect your repository (build command: `npm run build`, publish directory: `dist`).
   - Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` under **Site configuration → Environment variables**.
   - `netlify.toml` and `public/_redirects` are already configured so refreshing `/admin` works seamlessly.
   - Optionally set your Netlify site name to `rizwanlinks` (`https://rizwanlinks.netlify.app`).

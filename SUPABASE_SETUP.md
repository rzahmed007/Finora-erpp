# FINORA — Supabase Setup Guide

This guide explains how to configure Supabase for authentication, PostgreSQL persistence, Row Level Security (RLS), and avatar storage in FINORA.

---

## 1. Create a Supabase Project

1. Go to [https://supabase.com](https://supabase.com) and sign in.
2. Click **New Project**.
3. Choose your organization, enter a project name (e.g., `finora-erp`), set a strong database password, and select a region close to your users.
4. Wait for the project to finish provisioning.

## 2. Find Your Project URL and Anon Key

1. In your Supabase project dashboard, go to **Project Settings** (gear icon) → **API**.
2. Copy the **Project URL** (`VITE_SUPABASE_URL`).
3. Copy the **anon / public** key (`VITE_SUPABASE_ANON_KEY`).
   > **Important:** Never use or expose the `service_role` key in frontend code.

## 3. Configure Environment Variables

1. Copy `.env.example` to `.env` in the project root:
   ```bash
   cp .env.example .env
   ```
2. Fill in your credentials:
   ```env
   VITE_SUPABASE_URL=https://your-project-ref.supabase.co
   VITE_SUPABASE_ANON_KEY=your-anon-key-here
   ```

## 4. Run Database Migrations

1. Open your Supabase project dashboard → **SQL Editor**.
2. Open [supabase/migrations/001_initial_schema.sql](supabase/migrations/001_initial_schema.sql) from this repository.
3. Paste the entire SQL script into the SQL Editor and click **Run**.

This creates:
- `public.profiles`
- `public.categories`
- `public.transactions`
- `public.user_settings`
- Row Level Security (RLS) policies on all tables using `auth.uid()`
- Category-module-user validation trigger on `transactions`
- `handle_new_user()` trigger to auto-create profile, settings, and default Home & Personal categories on signup
- `avatars` storage bucket and storage RLS policies

## 5. Configure Email Authentication & Redirect URLs

1. Go to **Authentication** → **Providers** → **Email** and ensure Email provider is enabled.
2. Go to **Authentication** → **URL Configuration**:
   - Set **Site URL** to your app URL (e.g., `http://localhost:5173` for local dev, or your production URL).
   - Add **Redirect URLs**:
     - `http://localhost:5173/login`
     - `http://localhost:5173/forgot-password?mode=reset`
     - (Plus your production equivalents)

## 6. Configure Avatar Storage

The migration script automatically creates the `avatars` bucket and its RLS policies. To verify:
1. Go to **Storage** in the Supabase dashboard.
2. Confirm the `avatars` bucket exists and is marked **Public** (for reading avatar URLs).
3. Confirm the policies under **Storage → Policies** restrict `INSERT`, `UPDATE`, and `DELETE` to `auth.uid()::text = (storage.foldername(name))[1]`.

## 7. Testing Authentication & Data Isolation

1. Start the app locally:
   ```bash
   npm run dev
   ```
2. **Register** a new user (`User A`) and verify default Home and Personal categories are created.
3. **Add transactions** in Home Finance and Personal Finance, and confirm they never mix.
4. **Refresh** the browser and verify the session is restored automatically.
5. **Register** a second user (`User B`) in an incognito window and verify `User B` cannot see any of `User A`'s transactions, categories, or profile data.
6. **Profile & Avatar**: Upload an avatar on the Profile page and verify it persists in Supabase Storage and `profiles.avatar_url`.

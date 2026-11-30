/*
# ExpenseWise AI — Core database schema

## What this migration does
Creates the multi-user data model for ExpenseWise AI: user profiles, transactions,
savings goals, and budget settings. Every table is owner-scoped via Row Level Security
so an authenticated user can only ever read or write their own rows.

## New tables
1. `profiles`
   - `id` uuid PRIMARY KEY, references `auth.users(id)` ON DELETE CASCADE.
     One row per user, created automatically on signup via a trigger.
   - `full_name` text (display name shown across the workspace).
   - `currency` text, default 'INR' (reserved for future currency support).
   - `dark_mode` boolean, default true (theme preference synced across devices).
   - `created_at` timestamptz default now().

2. `transactions`
   - `id` uuid PRIMARY KEY default gen_random_uuid().
   - `user_id` uuid NOT NULL DEFAULT auth.uid(), references `auth.users(id)` ON DELETE CASCADE.
     The DEFAULT auth.uid() lets the frontend insert without passing user_id.
   - `title` text NOT NULL.
   - `amount` numeric(12,2) NOT NULL CHECK (amount > 0).
   - `type` text NOT NULL CHECK (type IN ('income','expense')).
   - `category` text NOT NULL.
   - `date` date NOT NULL.
   - `payment_method` text NOT NULL DEFAULT 'Other'.
   - `description` text DEFAULT ''.
   - `created_at` timestamptz default now().
   - Index on (user_id, date DESC) for dashboard "recent" and monthly filters.

3. `savings_goals`
   - `id` uuid PRIMARY KEY default gen_random_uuid().
   - `user_id` uuid NOT NULL DEFAULT auth.uid(), references `auth.users(id)` ON DELETE CASCADE.
   - `name` text NOT NULL.
   - `target_amount` numeric(12,2) NOT NULL CHECK (target_amount > 0).
   - `saved_amount` numeric(12,2) NOT NULL DEFAULT 0 CHECK (saved_amount >= 0).
   - `created_at` timestamptz default now().
   - Index on (user_id, created_at DESC).

4. `budget_settings`
   - `user_id` uuid PRIMARY KEY, references `auth.users(id)` ON DELETE CASCADE.
     One row per user (upsert pattern).
   - `monthly_limit` numeric(12,2) NOT NULL DEFAULT 25000.
   - `category_budgets` jsonb NOT NULL DEFAULT '{}' (map of category -> limit).
   - `updated_at` timestamptz default now().

## Security changes
- RLS ENABLED on all four tables.
- Grants restricted to `authenticated` only (the app requires sign-in; no anon access).
- 4 separate policies per table (SELECT / INSERT / UPDATE / DELETE), all scoped to
  `auth.uid() = user_id`. budget_settings uses `auth.uid() = user_id` as its PK.
- A trigger `on_auth_user_created` creates a `profiles` row automatically when a new
  auth.users row is inserted, so sign-up immediately yields a profile.
- The trigger function is SECURITY DEFINER (runs as the owner) so it can insert into
  profiles even before any policies/grants apply to the new session.

## Important notes
1. This is a multi-user (sign-in required) schema. The frontend must build the full
   auth flow (sign-up + sign-in) in the same change set, otherwise RLS blocks all
   access and the app appears broken.
2. Owner columns use `DEFAULT auth.uid()` so client inserts that omit `user_id`
   still satisfy the INSERT WITH CHECK (auth.uid() = user_id) policy.
3. No destructive operations are performed; the database is currently empty.
4. Idempotent: uses IF NOT EXISTS / DROP POLICY IF EXISTS so re-runs are safe.
*/

-- ---------- profiles ----------
CREATE TABLE IF NOT EXISTS profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name text NOT NULL DEFAULT '',
  currency text NOT NULL DEFAULT 'INR',
  dark_mode boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE ON profiles TO authenticated;

DROP POLICY IF EXISTS "profiles_select_own" ON profiles;
CREATE POLICY "profiles_select_own"
ON profiles FOR SELECT TO authenticated
USING (auth.uid() = id);

DROP POLICY IF EXISTS "profiles_insert_own" ON profiles;
CREATE POLICY "profiles_insert_own"
ON profiles FOR INSERT TO authenticated
WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "profiles_update_own" ON profiles;
CREATE POLICY "profiles_update_own"
ON profiles FOR UPDATE TO authenticated
USING (auth.uid() = id) WITH CHECK (auth.uid() = id);

-- ---------- transactions ----------
CREATE TABLE IF NOT EXISTS transactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  title text NOT NULL,
  amount numeric(12,2) NOT NULL CHECK (amount > 0),
  type text NOT NULL CHECK (type IN ('income','expense')),
  category text NOT NULL,
  date date NOT NULL,
  payment_method text NOT NULL DEFAULT 'Other',
  description text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_transactions_user_date
ON transactions (user_id, date DESC);

ALTER TABLE transactions ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON transactions TO authenticated;

DROP POLICY IF EXISTS "transactions_select_own" ON transactions;
CREATE POLICY "transactions_select_own"
ON transactions FOR SELECT TO authenticated
USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "transactions_insert_own" ON transactions;
CREATE POLICY "transactions_insert_own"
ON transactions FOR INSERT TO authenticated
WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "transactions_update_own" ON transactions;
CREATE POLICY "transactions_update_own"
ON transactions FOR UPDATE TO authenticated
USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "transactions_delete_own" ON transactions;
CREATE POLICY "transactions_delete_own"
ON transactions FOR DELETE TO authenticated
USING (auth.uid() = user_id);

-- ---------- savings_goals ----------
CREATE TABLE IF NOT EXISTS savings_goals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  name text NOT NULL,
  target_amount numeric(12,2) NOT NULL CHECK (target_amount > 0),
  saved_amount numeric(12,2) NOT NULL DEFAULT 0 CHECK (saved_amount >= 0),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_goals_user_created
ON savings_goals (user_id, created_at DESC);

ALTER TABLE savings_goals ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON savings_goals TO authenticated;

DROP POLICY IF EXISTS "goals_select_own" ON savings_goals;
CREATE POLICY "goals_select_own"
ON savings_goals FOR SELECT TO authenticated
USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "goals_insert_own" ON savings_goals;
CREATE POLICY "goals_insert_own"
ON savings_goals FOR INSERT TO authenticated
WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "goals_update_own" ON savings_goals;
CREATE POLICY "goals_update_own"
ON savings_goals FOR UPDATE TO authenticated
USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "goals_delete_own" ON savings_goals;
CREATE POLICY "goals_delete_own"
ON savings_goals FOR DELETE TO authenticated
USING (auth.uid() = user_id);

-- ---------- budget_settings ----------
CREATE TABLE IF NOT EXISTS budget_settings (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  monthly_limit numeric(12,2) NOT NULL DEFAULT 25000,
  category_budgets jsonb NOT NULL DEFAULT '{}'::jsonb,
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE budget_settings ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE ON budget_settings TO authenticated;

DROP POLICY IF EXISTS "budget_select_own" ON budget_settings;
CREATE POLICY "budget_select_own"
ON budget_settings FOR SELECT TO authenticated
USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "budget_insert_own" ON budget_settings;
CREATE POLICY "budget_insert_own"
ON budget_settings FOR INSERT TO authenticated
WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "budget_update_own" ON budget_settings;
CREATE POLICY "budget_update_own"
ON budget_settings FOR UPDATE TO authenticated
USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- ---------- auto-create profile on signup ----------
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', split_part(NEW.email, '@', 1))
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
AFTER INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Revoke execute from anon so only the trigger / authenticated can use related flows
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC, anon;

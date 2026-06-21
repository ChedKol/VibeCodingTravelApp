# Travel Discovery App

A mobile-first social Travel Discovery web app. Users discover places through other travelers' experiences, organized by location.

**Stack:** Next.js 14 (App Router) · TypeScript (strict) · TailwindCSS · shadcn/ui · Supabase (Auth + Postgres + Storage) · OpenAI · Google Maps · Vercel.

## Current status

Foundation + Phase 1 (Authentication & Onboarding) implemented:

- Project scaffold, design system (dark default + light), reusable UI primitives.
- Full database schema + RLS + triggers for the entire app (`supabase/migrations/0001_init.sql`).
- Welcome screens, Google + Email/Password auth, and the mandatory sequential onboarding flow.

Later phases (Create Post, Feed/Explore, interactions, Map View, Notifications, Admin) are not yet built; their schema/RLS/storage already exist.

## Setup

### 1. Install dependencies

```bash
npm install
```

### 2. Configure environment

Copy `.env.local.example` to `.env.local` and fill in real values:

- `NEXT_PUBLIC_SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_ANON_KEY` — from Supabase project settings → API.
- `SUPABASE_SERVICE_ROLE_KEY` — Supabase service role key (server-only).
- `OPENAI_API_KEY` — used by the AI caption generator (Phase 3).
- `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY` — Google Maps JavaScript API key (Map View, Phase 6).
- `NEXT_PUBLIC_SITE_URL` — `http://localhost:3000` in dev.

### 3. Set up Supabase

1. Create a project at [supabase.com](https://supabase.com).
2. Run the migration: open the SQL editor and paste the contents of
   [`supabase/migrations/0001_init.sql`](supabase/migrations/0001_init.sql), or use the Supabase CLI:
   ```bash
   supabase db push
   ```
3. The migration creates all tables, RLS policies, triggers, seed data
   (categories, vibe tags, starter locations), and the storage buckets
   (`avatars`, `post-images`, `location-covers`).
4. **Enable Google OAuth:** Supabase Dashboard → Authentication → Providers → Google.
   Add your Google client ID/secret and set the redirect URL to
   `https://<your-ref>.supabase.co/auth/v1/callback`.

### 4. Run

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Project structure

```
app/
  (auth)/          login + register
  (main)/          app shell with bottom nav (home, explore, create, saved, profile)
  auth/callback/   OAuth code exchange
  onboarding/      sequential post-signup setup
  welcome/         3 swipeable intro screens
components/
  ui/              reusable primitives (button, card, bottom-sheet, avatar, tag, modal)
lib/supabase/      browser/server/middleware clients
supabase/migrations/  database schema + RLS
types/             generated/hand-written DB types
```

## Making an admin

After signing up, set a user's role in the Supabase SQL editor:

```sql
update public.profiles set role = 'admin' where username = 'your-username';
```

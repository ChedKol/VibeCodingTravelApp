-- =============================================================
-- Travel Discovery App - initial schema
-- Tables, indexes, RLS, triggers (cached counters + notifications),
-- seed data, and storage buckets for the entire application.
-- =============================================================

create extension if not exists "pgcrypto";

-- ---------- Enums ----------
do $$ begin
  create type user_role as enum ('user', 'admin');
exception when duplicate_object then null; end $$;

do $$ begin
  create type post_status as enum ('active', 'hidden');
exception when duplicate_object then null; end $$;

do $$ begin
  create type notification_type as enum ('like', 'comment', 'save');
exception when duplicate_object then null; end $$;

do $$ begin
  create type report_status as enum ('open', 'reviewed', 'dismissed');
exception when duplicate_object then null; end $$;

-- ---------- Helper: updated_at ----------
create or replace function set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------- Tables ----------

-- locations
create table if not exists public.locations (
  id uuid primary key default gen_random_uuid(),
  city_name text not null,
  country text not null,
  slug text not null unique,
  cover_image text,
  lat double precision,
  lng double precision,
  featured boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index if not exists locations_city_country_idx
  on public.locations (lower(city_name), lower(country));

-- profiles (FK -> auth.users)
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  username text unique,
  avatar_url text,
  bio text,
  favorite_vibes text[] not null default '{}',
  home_location_id uuid references public.locations (id) on delete set null,
  role user_role not null default 'user',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- categories
create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  created_at timestamptz not null default now()
);

-- vibe_tags
create table if not exists public.vibe_tags (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  created_at timestamptz not null default now()
);

-- posts
create table if not exists public.posts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  location_id uuid not null references public.locations (id) on delete restrict,
  category_id uuid not null references public.categories (id) on delete restrict,
  title text not null,
  description text,
  image_url text not null,
  likes_count integer not null default 0,
  comments_count integer not null default 0,
  saves_count integer not null default 0,
  status post_status not null default 'active',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists posts_location_idx on public.posts (location_id);
create index if not exists posts_category_idx on public.posts (category_id);
create index if not exists posts_user_idx on public.posts (user_id);
create index if not exists posts_status_idx on public.posts (status);
create index if not exists posts_created_idx on public.posts (created_at desc);

-- post_vibes (join)
create table if not exists public.post_vibes (
  post_id uuid not null references public.posts (id) on delete cascade,
  vibe_tag_id uuid not null references public.vibe_tags (id) on delete cascade,
  primary key (post_id, vibe_tag_id)
);
create index if not exists post_vibes_vibe_idx on public.post_vibes (vibe_tag_id);

-- likes
create table if not exists public.likes (
  user_id uuid not null references public.profiles (id) on delete cascade,
  post_id uuid not null references public.posts (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, post_id)
);
create index if not exists likes_post_idx on public.likes (post_id);

-- comments
create table if not exists public.comments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  post_id uuid not null references public.posts (id) on delete cascade,
  content text not null,
  created_at timestamptz not null default now()
);
create index if not exists comments_post_idx on public.comments (post_id, created_at desc);

-- saved_posts
create table if not exists public.saved_posts (
  user_id uuid not null references public.profiles (id) on delete cascade,
  post_id uuid not null references public.posts (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, post_id)
);
create index if not exists saved_posts_post_idx on public.saved_posts (post_id);

-- followed_locations
create table if not exists public.followed_locations (
  user_id uuid not null references public.profiles (id) on delete cascade,
  location_id uuid not null references public.locations (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, location_id)
);
create index if not exists followed_locations_loc_idx on public.followed_locations (location_id);

-- notifications
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  recipient_user_id uuid not null references public.profiles (id) on delete cascade,
  actor_user_id uuid not null references public.profiles (id) on delete cascade,
  type notification_type not null,
  post_id uuid references public.posts (id) on delete cascade,
  read boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists notifications_recipient_idx
  on public.notifications (recipient_user_id, read, created_at desc);

-- reports
create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_user_id uuid not null references public.profiles (id) on delete cascade,
  post_id uuid not null references public.posts (id) on delete cascade,
  reason text not null,
  status report_status not null default 'open',
  created_at timestamptz not null default now()
);
create index if not exists reports_status_idx on public.reports (status, created_at desc);

-- ---------- updated_at triggers ----------
drop trigger if exists trg_locations_updated on public.locations;
create trigger trg_locations_updated before update on public.locations
  for each row execute function set_updated_at();

drop trigger if exists trg_profiles_updated on public.profiles;
create trigger trg_profiles_updated before update on public.profiles
  for each row execute function set_updated_at();

drop trigger if exists trg_posts_updated on public.posts;
create trigger trg_posts_updated before update on public.posts
  for each row execute function set_updated_at();

-- ---------- Admin helper (SECURITY DEFINER avoids RLS recursion) ----------
create or replace function public.is_admin()
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

-- ---------- New user -> profile ----------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, avatar_url)
  values (new.id, new.raw_user_meta_data ->> 'avatar_url')
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------- Cached counter triggers ----------
create or replace function public.bump_likes_count()
returns trigger language plpgsql as $$
begin
  if tg_op = 'INSERT' then
    update public.posts set likes_count = likes_count + 1 where id = new.post_id;
  elsif tg_op = 'DELETE' then
    update public.posts set likes_count = greatest(likes_count - 1, 0) where id = old.post_id;
  end if;
  return null;
end;
$$;

create or replace function public.bump_comments_count()
returns trigger language plpgsql as $$
begin
  if tg_op = 'INSERT' then
    update public.posts set comments_count = comments_count + 1 where id = new.post_id;
  elsif tg_op = 'DELETE' then
    update public.posts set comments_count = greatest(comments_count - 1, 0) where id = old.post_id;
  end if;
  return null;
end;
$$;

create or replace function public.bump_saves_count()
returns trigger language plpgsql as $$
begin
  if tg_op = 'INSERT' then
    update public.posts set saves_count = saves_count + 1 where id = new.post_id;
  elsif tg_op = 'DELETE' then
    update public.posts set saves_count = greatest(saves_count - 1, 0) where id = old.post_id;
  end if;
  return null;
end;
$$;

drop trigger if exists trg_likes_count on public.likes;
create trigger trg_likes_count
  after insert or delete on public.likes
  for each row execute function public.bump_likes_count();

drop trigger if exists trg_comments_count on public.comments;
create trigger trg_comments_count
  after insert or delete on public.comments
  for each row execute function public.bump_comments_count();

drop trigger if exists trg_saves_count on public.saved_posts;
create trigger trg_saves_count
  after insert or delete on public.saved_posts
  for each row execute function public.bump_saves_count();

-- ---------- Notification triggers ----------
-- Create a notification for the post owner, but never notify yourself.
create or replace function public.notify_on_like()
returns trigger language plpgsql security definer set search_path = public as $$
declare owner_id uuid;
begin
  select user_id into owner_id from public.posts where id = new.post_id;
  if owner_id is not null and owner_id <> new.user_id then
    insert into public.notifications (recipient_user_id, actor_user_id, type, post_id)
    values (owner_id, new.user_id, 'like', new.post_id);
  end if;
  return null;
end;
$$;

create or replace function public.notify_on_comment()
returns trigger language plpgsql security definer set search_path = public as $$
declare owner_id uuid;
begin
  select user_id into owner_id from public.posts where id = new.post_id;
  if owner_id is not null and owner_id <> new.user_id then
    insert into public.notifications (recipient_user_id, actor_user_id, type, post_id)
    values (owner_id, new.user_id, 'comment', new.post_id);
  end if;
  return null;
end;
$$;

create or replace function public.notify_on_save()
returns trigger language plpgsql security definer set search_path = public as $$
declare owner_id uuid;
begin
  select user_id into owner_id from public.posts where id = new.post_id;
  if owner_id is not null and owner_id <> new.user_id then
    insert into public.notifications (recipient_user_id, actor_user_id, type, post_id)
    values (owner_id, new.user_id, 'save', new.post_id);
  end if;
  return null;
end;
$$;

drop trigger if exists trg_notify_like on public.likes;
create trigger trg_notify_like
  after insert on public.likes
  for each row execute function public.notify_on_like();

drop trigger if exists trg_notify_comment on public.comments;
create trigger trg_notify_comment
  after insert on public.comments
  for each row execute function public.notify_on_comment();

drop trigger if exists trg_notify_save on public.saved_posts;
create trigger trg_notify_save
  after insert on public.saved_posts
  for each row execute function public.notify_on_save();

-- =============================================================
-- Row Level Security
-- =============================================================
alter table public.profiles enable row level security;
alter table public.locations enable row level security;
alter table public.categories enable row level security;
alter table public.vibe_tags enable row level security;
alter table public.posts enable row level security;
alter table public.post_vibes enable row level security;
alter table public.likes enable row level security;
alter table public.comments enable row level security;
alter table public.saved_posts enable row level security;
alter table public.followed_locations enable row level security;
alter table public.notifications enable row level security;
alter table public.reports enable row level security;

-- profiles: public read, self write, admin manage
drop policy if exists profiles_read on public.profiles;
create policy profiles_read on public.profiles for select using (true);

drop policy if exists profiles_insert_self on public.profiles;
create policy profiles_insert_self on public.profiles for insert
  with check (auth.uid() = id);

drop policy if exists profiles_update_self on public.profiles;
create policy profiles_update_self on public.profiles for update
  using (auth.uid() = id or public.is_admin())
  with check (auth.uid() = id or public.is_admin());

drop policy if exists profiles_delete_admin on public.profiles;
create policy profiles_delete_admin on public.profiles for delete
  using (public.is_admin());

-- locations: public read, admin write
drop policy if exists locations_read on public.locations;
create policy locations_read on public.locations for select using (true);

drop policy if exists locations_write_admin on public.locations;
create policy locations_write_admin on public.locations for all
  using (public.is_admin()) with check (public.is_admin());

-- categories: public read, admin write
drop policy if exists categories_read on public.categories;
create policy categories_read on public.categories for select using (true);

drop policy if exists categories_write_admin on public.categories;
create policy categories_write_admin on public.categories for all
  using (public.is_admin()) with check (public.is_admin());

-- vibe_tags: public read, admin write
drop policy if exists vibe_tags_read on public.vibe_tags;
create policy vibe_tags_read on public.vibe_tags for select using (true);

drop policy if exists vibe_tags_write_admin on public.vibe_tags;
create policy vibe_tags_write_admin on public.vibe_tags for all
  using (public.is_admin()) with check (public.is_admin());

-- posts: public read of active (owner/admin can read own/all), owner write, admin moderate
drop policy if exists posts_read on public.posts;
create policy posts_read on public.posts for select
  using (status = 'active' or auth.uid() = user_id or public.is_admin());

drop policy if exists posts_insert_self on public.posts;
create policy posts_insert_self on public.posts for insert
  with check (auth.uid() = user_id);

drop policy if exists posts_update_own_or_admin on public.posts;
create policy posts_update_own_or_admin on public.posts for update
  using (auth.uid() = user_id or public.is_admin())
  with check (auth.uid() = user_id or public.is_admin());

drop policy if exists posts_delete_own_or_admin on public.posts;
create policy posts_delete_own_or_admin on public.posts for delete
  using (auth.uid() = user_id or public.is_admin());

-- post_vibes: public read, writable by post owner
drop policy if exists post_vibes_read on public.post_vibes;
create policy post_vibes_read on public.post_vibes for select using (true);

drop policy if exists post_vibes_write_owner on public.post_vibes;
create policy post_vibes_write_owner on public.post_vibes for all
  using (
    exists (select 1 from public.posts p where p.id = post_id and (p.user_id = auth.uid() or public.is_admin()))
  )
  with check (
    exists (select 1 from public.posts p where p.id = post_id and (p.user_id = auth.uid() or public.is_admin()))
  );

-- likes: public read (for counts/lists), self write
drop policy if exists likes_read on public.likes;
create policy likes_read on public.likes for select using (true);

drop policy if exists likes_insert_self on public.likes;
create policy likes_insert_self on public.likes for insert with check (auth.uid() = user_id);

drop policy if exists likes_delete_self on public.likes;
create policy likes_delete_self on public.likes for delete using (auth.uid() = user_id);

-- comments: public read, self write, owner/admin delete
drop policy if exists comments_read on public.comments;
create policy comments_read on public.comments for select using (true);

drop policy if exists comments_insert_self on public.comments;
create policy comments_insert_self on public.comments for insert with check (auth.uid() = user_id);

drop policy if exists comments_delete_own_or_admin on public.comments;
create policy comments_delete_own_or_admin on public.comments for delete
  using (auth.uid() = user_id or public.is_admin());

-- saved_posts: PRIVATE - only the owner can see/manage their saves
drop policy if exists saved_posts_select_self on public.saved_posts;
create policy saved_posts_select_self on public.saved_posts for select
  using (auth.uid() = user_id);

drop policy if exists saved_posts_insert_self on public.saved_posts;
create policy saved_posts_insert_self on public.saved_posts for insert
  with check (auth.uid() = user_id);

drop policy if exists saved_posts_delete_self on public.saved_posts;
create policy saved_posts_delete_self on public.saved_posts for delete
  using (auth.uid() = user_id);

-- followed_locations: self read/write
drop policy if exists followed_select_self on public.followed_locations;
create policy followed_select_self on public.followed_locations for select
  using (auth.uid() = user_id);

drop policy if exists followed_insert_self on public.followed_locations;
create policy followed_insert_self on public.followed_locations for insert
  with check (auth.uid() = user_id);

drop policy if exists followed_delete_self on public.followed_locations;
create policy followed_delete_self on public.followed_locations for delete
  using (auth.uid() = user_id);

-- notifications: recipient reads/updates own; inserts handled by SECURITY DEFINER triggers
drop policy if exists notifications_select_self on public.notifications;
create policy notifications_select_self on public.notifications for select
  using (auth.uid() = recipient_user_id);

drop policy if exists notifications_update_self on public.notifications;
create policy notifications_update_self on public.notifications for update
  using (auth.uid() = recipient_user_id)
  with check (auth.uid() = recipient_user_id);

drop policy if exists notifications_delete_self on public.notifications;
create policy notifications_delete_self on public.notifications for delete
  using (auth.uid() = recipient_user_id);

-- reports: reporter creates; reporter sees own; admin manages
drop policy if exists reports_insert_self on public.reports;
create policy reports_insert_self on public.reports for insert
  with check (auth.uid() = reporter_user_id);

drop policy if exists reports_select_own_or_admin on public.reports;
create policy reports_select_own_or_admin on public.reports for select
  using (auth.uid() = reporter_user_id or public.is_admin());

drop policy if exists reports_update_admin on public.reports;
create policy reports_update_admin on public.reports for update
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists reports_delete_admin on public.reports;
create policy reports_delete_admin on public.reports for delete
  using (public.is_admin());

-- =============================================================
-- Seed data
-- =============================================================
insert into public.categories (name, slug) values
  ('Food', 'food'),
  ('Nature', 'nature'),
  ('Nightlife', 'nightlife'),
  ('Cafes', 'cafes'),
  ('Attractions', 'attractions'),
  ('Hidden Gems', 'hidden-gems')
on conflict (slug) do nothing;

insert into public.vibe_tags (name, slug) values
  ('romantic', 'romantic'),
  ('backpacking', 'backpacking'),
  ('luxury', 'luxury'),
  ('budget-friendly', 'budget-friendly'),
  ('cozy', 'cozy'),
  ('local-favorite', 'local-favorite'),
  ('sunset-spot', 'sunset-spot'),
  ('digital-nomad', 'digital-nomad')
on conflict (slug) do nothing;

insert into public.locations (city_name, country, slug, lat, lng, featured, cover_image) values
  ('Tokyo', 'Japan', 'tokyo-japan', 35.6762, 139.6503, true, 'https://images.unsplash.com/photo-1540959733332-eab4deabeeaf'),
  ('Bali', 'Indonesia', 'bali-indonesia', -8.3405, 115.0920, true, 'https://images.unsplash.com/photo-1537996194471-e657df975ab4'),
  ('Lisbon', 'Portugal', 'lisbon-portugal', 38.7223, -9.1393, true, 'https://images.unsplash.com/photo-1585208798174-6cedd86e019a'),
  ('Bangkok', 'Thailand', 'bangkok-thailand', 13.7563, 100.5018, true, 'https://images.unsplash.com/photo-1563492065599-3520f775eeed'),
  ('Mexico City', 'Mexico', 'mexico-city-mexico', 19.4326, -99.1332, false, 'https://images.unsplash.com/photo-1518105779142-d975f22f1b0a'),
  ('Barcelona', 'Spain', 'barcelona-spain', 41.3851, 2.1734, true, 'https://images.unsplash.com/photo-1583422409516-2895a77efded'),
  ('Chiang Mai', 'Thailand', 'chiang-mai-thailand', 18.7883, 98.9853, false, 'https://images.unsplash.com/photo-1598935888738-cd2622f42b8a'),
  ('Medellin', 'Colombia', 'medellin-colombia', 6.2476, -75.5658, false, 'https://images.unsplash.com/photo-1599930113854-d6d7fd521f10')
on conflict (slug) do nothing;

-- =============================================================
-- Storage buckets + policies
-- =============================================================
insert into storage.buckets (id, name, public)
values
  ('avatars', 'avatars', true),
  ('post-images', 'post-images', true),
  ('location-covers', 'location-covers', true)
on conflict (id) do nothing;

-- Public read for all three buckets.
drop policy if exists storage_public_read on storage.objects;
create policy storage_public_read on storage.objects for select
  using (bucket_id in ('avatars', 'post-images', 'location-covers'));

-- Authenticated users upload to avatars/post-images within their own folder (uid prefix).
drop policy if exists storage_user_insert on storage.objects;
create policy storage_user_insert on storage.objects for insert to authenticated
  with check (
    bucket_id in ('avatars', 'post-images')
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists storage_user_update on storage.objects;
create policy storage_user_update on storage.objects for update to authenticated
  using (
    bucket_id in ('avatars', 'post-images')
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists storage_user_delete on storage.objects;
create policy storage_user_delete on storage.objects for delete to authenticated
  using (
    bucket_id in ('avatars', 'post-images')
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- Admins manage location cover images.
drop policy if exists storage_admin_covers on storage.objects;
create policy storage_admin_covers on storage.objects for all to authenticated
  using (bucket_id = 'location-covers' and public.is_admin())
  with check (bucket_id = 'location-covers' and public.is_admin());

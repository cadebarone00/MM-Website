-- supabase/app_feed_posts.sql
-- Play home → Feed (project_specs.md "Play home: Invites + On The Range side by side, and the Feed", owner 2026-11-30):
-- posts we (the developers) write on the website's /admin → Feed posts to tell everyone what's new.
--   app_feed_posts   one row per post: title, text, optional picture link, optional button, when it went up, removed or not
--
-- Access: service role only. The app reads through GET /api/app/feed, admins write through /api/admin/feed (platform
-- admins, checked on the server). Prerequisite: schema.sql (profiles). Safe to run more than once. Changes no other table.
-- Undo (development only): drop table public.app_feed_posts;

create table if not exists public.app_feed_posts (
  id uuid primary key default gen_random_uuid(),
  title text not null check (length(trim(title)) between 1 and 80),
  body text not null default '' check (length(body) <= 500),
  image_url text check (image_url is null or image_url ~ '^https://'),
  -- null, or { "label": "Try it", "action": "screen" | "link", "target": "/golf-trips" | "https://…" }
  button jsonb check (button is null or (jsonb_typeof(button) = 'object' and button ? 'label' and button ? 'action' and button ? 'target')),
  published_at timestamptz not null default now(),
  removed_at timestamptz,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists app_feed_posts_live on public.app_feed_posts (published_at desc) where removed_at is null;

alter table public.app_feed_posts enable row level security;
-- No policies on purpose: browsers and the app can't read or write it directly.
revoke all on table public.app_feed_posts from public, anon, authenticated;
grant select, insert, update, delete on table public.app_feed_posts to service_role;

-- supabase/app_announcements.sql
-- Announcements: scheduled full-screen messages in the app (project_specs.md "Feature: Announcements", 2026-11-28).
--   app_announcements        what an admin created: words, art, buttons, when it shows, how often, the push checkbox
--   app_announcement_views   who has seen which announcement and when (one row per person; updated when shown again)
--
-- Access: service role only. The app reads through GET /api/app/announcements, admins write through
-- /api/admin/announcements (platform admins, checked on the server). Prerequisite: schema.sql (profiles).
-- Safe to run more than once. NOT run yet: Cade runs it in the Supabase SQL Editor.

create table if not exists public.app_announcements (
  id uuid primary key default gen_random_uuid(),
  eyebrow text not null default '' check (length(eyebrow) <= 40),
  title text not null check (length(trim(title)) between 1 and 80),
  body text not null default '' check (length(body) <= 300),
  icon text check (icon is null or icon ~ '^[a-z0-9.]{1,60}$'),
  image_url text check (image_url is null or image_url ~ '^https://'),
  buttons jsonb not null default '[]'::jsonb check (jsonb_typeof(buttons) = 'array' and jsonb_array_length(buttons) <= 3),
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  audience text not null default 'everyone' check (audience in ('everyone')),
  repeat_days integer check (repeat_days is null or repeat_days between 1 and 365),
  push boolean not null default false,
  push_title text check (push_title is null or length(push_title) <= 80),
  push_body text check (push_body is null or length(push_body) <= 180),
  pushed_at timestamptz,
  archived_at timestamptz,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (ends_at > starts_at)
);
create index if not exists app_announcements_window on public.app_announcements (starts_at, ends_at) where archived_at is null;

create table if not exists public.app_announcement_views (
  announcement_id uuid not null references public.app_announcements(id) on delete cascade,
  profile_id uuid not null references public.profiles(id) on delete cascade,
  seen_at timestamptz not null default now(),
  primary key (announcement_id, profile_id)
);

alter table public.app_announcements enable row level security;
alter table public.app_announcement_views enable row level security;
-- No policies on purpose: browsers and the app can't read or write these directly.
revoke all on table public.app_announcements, public.app_announcement_views from public, anon, authenticated;
grant select, insert, update, delete on table public.app_announcements, public.app_announcement_views to service_role;

-- Undo (development only): drop table public.app_announcement_views; drop table public.app_announcements;

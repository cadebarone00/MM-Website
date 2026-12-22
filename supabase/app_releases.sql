-- Releases (owner 2026-12-21): every app build Expo (EAS) finishes is saved here automatically, with the changes made
-- since the build before it, so HQ → Releases shows each build's release notes and keeps them all to look back through.
-- The owner ticks 3–5 changes worth telling players ("highlights"); the app shows those once after someone updates.
--
--   app_releases   one row per EAS build: platform, version, build number, the commit it was built from, the changes
--                  (jsonb list) and the highlights the owner picked. Written by the server only (service role).
--
-- Safe to run more than once.

create table if not exists public.app_releases (
  id uuid primary key default gen_random_uuid(),
  eas_build_id text not null unique,
  platform text not null check (platform in ('ios', 'android')),
  version text,
  build_number text,
  profile text,
  status text not null,
  git_commit text,
  previous_commit text,
  dirty boolean not null default false,
  build_url text,
  finished_at timestamptz,
  changes jsonb not null default '[]'::jsonb check (jsonb_typeof(changes) = 'array'),
  changes_note text,
  highlight_title text check (highlight_title is null or length(highlight_title) <= 60),
  highlights jsonb not null default '[]'::jsonb check (jsonb_typeof(highlights) = 'array' and jsonb_array_length(highlights) <= 5),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists app_releases_newest on public.app_releases (finished_at desc nulls last, created_at desc);
create index if not exists app_releases_build on public.app_releases (platform, build_number);

alter table public.app_releases enable row level security;
revoke all on table public.app_releases from public, anon, authenticated;
grant select, insert, update on table public.app_releases to service_role;

-- Check: select to_regclass('public.app_releases') is not null as releases;
-- Undo: drop table public.app_releases;

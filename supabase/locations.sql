-- Balata Locations library, Phase 1: the photo library + overview fields per place (spec "Balata Locations library",
-- owner 2026-12-17). Run AFTER supabase/golf_destinations.sql. Safe to run more than once.
-- Only the server (service role) reads or writes; HQ (platform admins) goes through /api/admin/locations.
-- Files: public "destination-photos" bucket at <place>/<photo id>.webp and <place>/<photo id>-thumb.webp.
-- Undo: drop public.location_photos and the four new golf_destinations columns (intro, best_months, airport, tags).
begin;

-- Overview fields (already in golf_destinations.sql for new databases; here for one where it ran before).
alter table public.golf_destinations
  add column if not exists intro text,
  add column if not exists best_months text,
  add column if not exists airport text,
  add column if not exists tags text[] not null default '{}';

-- golf_destinations.sql used to hide places without a photo; HQ now switches places On/Off itself.
alter table public.golf_destinations drop constraint if exists golf_destinations_check;

create table if not exists public.location_photos (
  id uuid primary key default gen_random_uuid(),
  destination text not null references public.golf_destinations(slug) on delete cascade,
  path text not null check (length(path) between 1 and 300),
  thumb_path text check (thumb_path is null or length(thumb_path) between 1 and 300),
  width int,
  height int,
  credit text not null check (length(credit) between 1 and 200),
  license text not null check (license in ('balata', 'player', 'course', 'cc0', 'public-domain', 'cc-by', 'cc-by-sa', 'unsplash')),
  source text not null default 'balata' check (source in ('balata', 'player', 'course', 'free', 'sponsor')),
  source_url text,
  course_name text,
  caption text,
  status text not null default 'live' check (status in ('draft', 'scheduled', 'live', 'off')),
  scheduled_at timestamptz,
  is_cover boolean not null default false,
  tags text[] not null default '{}',
  -- Phase 2 (player photos): who sent it and when they agreed to the "my photo, Balata may use it" wording.
  submitted_by uuid,
  agreed_at timestamptz,
  agreement_version text,
  created_by uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (status <> 'scheduled' or scheduled_at is not null)
);

-- One cover photo per place.
create unique index if not exists location_photos_one_cover on public.location_photos (destination) where is_cover;
create index if not exists location_photos_by_place on public.location_photos (destination, created_at desc);

alter table public.location_photos enable row level security;

-- Photos are up to 1600px wide WebP (usually 150-400 KB); allow up to 1 MB each.
update storage.buckets set file_size_limit = 1048576 where id = 'destination-photos';

commit;

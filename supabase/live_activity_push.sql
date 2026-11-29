-- supabase/live_activity_push.sql
-- Live Activity S4 (project_specs.md "Live Activity S4: the island updates with the app closed", 2026-11-29).
--   live_activity_tokens  Apple's push addresses for the round's Live Activity (lock screen + Dynamic Island):
--                         kind 'start'  = one per phone: the server can pop the island up with the app closed;
--                         kind 'update' = one per running Live Activity (one trip round): the server updates / ends it.
--                         `last_state` = what was last sent, so the same picture is never sent twice; `ended` = the
--                         server has ended that one (nothing more goes to it).
--   closed accounts       the push_devices trigger's job: a trigger removes these too when an account is closed.
--
-- Access: server only (service-role key), like push_devices: no browser or app reads or writes it directly.
-- Prerequisites: schema.sql (profiles), the golf trip tables, profile_preferences.sql (profiles.deleted_at),
-- push_reminders.sql (push_reminders_sent: each pop-up is sent once). Safe to run more than once.
-- NOT run yet: Cade runs it in the Supabase SQL Editor.

create table if not exists public.live_activity_tokens (
  token text primary key check (token ~ '^[0-9a-f]+$' and length(token) between 16 and 400),
  profile_id uuid not null references public.profiles(id) on delete cascade,
  kind text not null check (kind in ('start', 'update')),
  -- The app's bundle id: Apple's topic, and which Apple server (the dev app = sandbox, TestFlight / App Store = production).
  bundle_id text not null check (bundle_id in ('site.themaroon.app', 'site.themaroon.app.dev')),
  golf_trip_id uuid references public.golf_trips(id) on delete cascade,
  round_number smallint check (round_number between 1 and 62),
  last_state text,
  ended boolean not null default false,
  created_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now(),
  check (kind = 'start' or (golf_trip_id is not null and round_number is not null))
);
create index if not exists live_activity_tokens_profile on public.live_activity_tokens (profile_id);
create index if not exists live_activity_tokens_trip on public.live_activity_tokens (golf_trip_id) where golf_trip_id is not null;
alter table public.live_activity_tokens enable row level security;
-- No policies on purpose: browsers and the app can't read or write it.
revoke all on table public.live_activity_tokens from public, anon, authenticated;
grant select, insert, update, delete on table public.live_activity_tokens to service_role;

create or replace function public.live_activity_tokens_scrub_closed()
returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.deleted_at is not null and old.deleted_at is null then
    delete from live_activity_tokens where profile_id = new.id;
  end if;
  return new;
end;
$$;
drop trigger if exists profiles_live_activity_tokens_scrub_closed on public.profiles;
create trigger profiles_live_activity_tokens_scrub_closed after update of deleted_at on public.profiles
  for each row execute function public.live_activity_tokens_scrub_closed();
revoke all on function public.live_activity_tokens_scrub_closed() from public, anon, authenticated;

-- Undo (development only): drop trigger profiles_live_activity_tokens_scrub_closed on public.profiles;
--   drop function public.live_activity_tokens_scrub_closed(); drop table public.live_activity_tokens;

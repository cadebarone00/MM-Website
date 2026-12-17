-- supabase/golf_trip_tee_changes.sql
-- Round Moments (project_specs.md "Round Moments" A4 / A5, owner 2026-12-16): "Tee time changed" pushes, bundled.
-- * golf_trip_tee_changes: one row per changed tee time group waiting to be announced. The FIRST old time is kept and the
--   newest time and edit time replace each other, so three quick edits make one push ("8:30 (was 8:10)"). The 5-minute
--   timer sends it once the organizer has stopped editing for 5 minutes, then deletes the row. Moved back to where it
--   was = nothing to say (the timer just deletes it).
-- Written and read only by the server (service role). Adds only. Safe to run more than once.

begin;

create table if not exists public.golf_trip_tee_changes (
  golf_trip_id uuid not null references public.golf_trips(id) on delete cascade,
  slot_key text not null check (length(slot_key) between 1 and 20),
  group_index integer not null check (group_index between 0 and 63),
  round_number integer not null check (round_number between 1 and 62),
  round_date date not null,
  old_time text check (old_time is null or old_time ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'),
  new_time text check (new_time is null or new_time ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'),
  changed_at timestamptz not null default now(),
  primary key (golf_trip_id, slot_key, group_index)
);
create index if not exists golf_trip_tee_changes_due on public.golf_trip_tee_changes(changed_at);
alter table public.golf_trip_tee_changes enable row level security;
revoke all on public.golf_trip_tee_changes from public, anon, authenticated;
grant select, insert, update, delete on public.golf_trip_tee_changes to service_role;

commit;

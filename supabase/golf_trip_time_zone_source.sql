-- supabase/golf_trip_time_zone_source.sql
-- Trip time zone follows the destination (project_specs.md "Trip time zone follows the destination", owner 2026-12-31).
--
-- Adds one yes/no column to each trip: "the organizer picked this time zone by hand".
--   false = the app may set the time zone from the trip's destination (its spot on the map).
--   true  = the organizer chose it; a new destination never overwrites it (the app only recommends).
-- Every trip that ALREADY has a time zone is marked "picked by hand", so nothing anyone chose is ever changed.
-- A trip with no time zone yet gets one from its destination the next time its organizer opens Trip Settings.
--
-- Run after push_reminders.sql (it adds golf_trips.time_zone). Safe to run more than once: the marking of existing
-- trips only happens the first time, when the column is added.

begin;

do $$
begin
  if not exists (select 1 from information_schema.columns
                 where table_schema = 'public' and table_name = 'golf_trips' and column_name = 'time_zone_by_hand') then
    alter table public.golf_trips add column time_zone_by_hand boolean not null default false;
    update public.golf_trips set time_zone_by_hand = true where time_zone is not null;
  end if;
end $$;

commit;

-- Undo (development only): alter table public.golf_trips drop column time_zone_by_hand;

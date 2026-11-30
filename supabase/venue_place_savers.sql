-- supabase/venue_place_savers.sql
-- Venue tab → who in the group hearted each place (owner 2026-11-30): the app shows up to 3 overlapping avatars under the
-- heart, then "+N", instead of the "Your group saved this" line.
--
-- Adds ONE read-only function. No tables or rows change. Safe to run more than once.
-- Prerequisites: venue_places.sql. Until this runs, the app keeps the old "Your group saved this" line.
-- Undo: drop function public.list_trip_place_savers(uuid, uuid);

begin;

-- { "<place id>": ["<profile id>", ...] } for every place hearted on this trip, earliest heart first.
-- Only an accepted member of the trip gets anything; everyone else gets {}.
create or replace function public.list_trip_place_savers(p_profile uuid, p_trip uuid)
returns jsonb language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_object_agg(x.place_id, x.savers), '{}'::jsonb) from (
    select s.place_id, jsonb_agg(s.profile_id order by s.created_at, s.profile_id) as savers
    from place_saves s
    where s.golf_trip_id = p_trip
      and exists (select 1 from golf_trip_members m where m.golf_trip_id = p_trip and m.profile_id = p_profile and m.invitation_status = 'accepted')
    group by s.place_id
  ) x;
$$;

revoke all on function public.list_trip_place_savers(uuid, uuid) from public, anon, authenticated;
grant execute on function public.list_trip_place_savers(uuid, uuid) to service_role;

commit;

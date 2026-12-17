-- Golf trip → Longest Drive / Closest to the Pin (owner 2026-12-16, project_specs.md "Trip Games tab").
-- Each player types their own distance on a chosen hole: drive = yards (longest wins), pin = feet (shortest wins).
-- A player writes only their own number; the organizer (or a co-organizer) can clear anyone's. Run once in the
-- Supabase SQL editor. Safe to run again.
begin;

create table if not exists public.golf_trip_side_distances (
  golf_trip_id uuid not null references public.golf_trips(id) on delete cascade,
  round_number integer not null check (round_number between 1 and 50),
  hole integer not null check (hole between 1 and 18),
  kind text not null check (kind in ('drive', 'pin')),
  profile_id uuid not null,
  distance numeric(6,1) not null check (distance > 0 and distance < 1000),
  updated_at timestamptz not null default now(),
  primary key (golf_trip_id, round_number, hole, kind, profile_id)
);
alter table public.golf_trip_side_distances enable row level security;
revoke all on public.golf_trip_side_distances from public, anon, authenticated;

-- Every distance on the trip, for any member.
create or replace function public.get_golf_trip_side_distances(p_profile uuid, p_trip uuid)
returns jsonb language plpgsql stable security definer set search_path = public as $$
begin
  if golf_trip_member_id(p_profile, p_trip) is null then return null; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('round', d.round_number, 'hole', d.hole, 'kind', d.kind, 'profileId', d.profile_id,
      'name', coalesce((select m.display_name from golf_trip_members m where m.golf_trip_id = p_trip and m.profile_id = d.profile_id), 'Player'),
      'distance', d.distance) order by d.round_number, d.hole, d.kind)
    from golf_trip_side_distances d where d.golf_trip_id = p_trip), '[]'::jsonb);
end;
$$;

-- Save (p_distance > 0) or clear (null) one distance. Players: their own only. Organizer / co-organizer: may clear anyone's.
create or replace function public.save_golf_trip_side_distance(p_profile uuid, p_trip uuid, p_round integer, p_hole integer, p_kind text, p_player uuid, p_distance numeric)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_manager boolean := exists (select 1 from golf_trip_members m where m.golf_trip_id = p_trip and m.profile_id = p_profile and m.invitation_status = 'accepted'
    and (m.role = 'organizer' or exists (select 1 from golf_trip_co_organizers c where c.golf_trip_id = p_trip and c.member_id = m.id)));
begin
  if golf_trip_member_id(p_profile, p_trip) is null then raise exception 'You''re not on this trip.'; end if;
  if p_kind not in ('drive', 'pin') or p_hole not between 1 and 18 or p_round not between 1 and 50 then raise exception 'Check the hole.'; end if;
  if p_player <> p_profile and not (v_manager and p_distance is null) then raise exception 'You can only enter your own distance.'; end if;
  if golf_trip_member_id(p_player, p_trip) is null then raise exception 'That player isn''t on this trip.'; end if;
  if p_distance is null then
    delete from golf_trip_side_distances where golf_trip_id = p_trip and round_number = p_round and hole = p_hole and kind = p_kind and profile_id = p_player;
  else
    if p_distance <= 0 or p_distance >= 1000 then raise exception 'Enter a distance between 1 and 999.'; end if;
    insert into golf_trip_side_distances (golf_trip_id, round_number, hole, kind, profile_id, distance)
      values (p_trip, p_round, p_hole, p_kind, p_player, p_distance)
      on conflict (golf_trip_id, round_number, hole, kind, profile_id) do update set distance = excluded.distance, updated_at = now();
  end if;
  return get_golf_trip_side_distances(p_profile, p_trip);
end;
$$;

revoke all on function public.get_golf_trip_side_distances(uuid, uuid) from public, anon, authenticated;
revoke all on function public.save_golf_trip_side_distance(uuid, uuid, integer, integer, text, uuid, numeric) from public, anon, authenticated;
grant execute on function public.get_golf_trip_side_distances(uuid, uuid) to service_role;
grant execute on function public.save_golf_trip_side_distance(uuid, uuid, integer, integer, text, uuid, numeric) to service_role;
commit;

-- Golf trip → Balata Press rounds (owner 2026-12-17, project_specs.md "Balata Press as a trip round format").
-- One row per match and hole: Bank (press = false) or Press (true), with the gross scores seen when it was chosen, so a
-- later score change on that hole asks again. Any accepted trip member may choose (whoever is scoring the group).
-- Run once in the Supabase SQL editor. Safe to run again.
begin;

create table if not exists public.golf_trip_press_decisions (
  round_id uuid not null references public.golf_trip_rounds(id) on delete cascade,
  match_key text not null check (char_length(match_key) between 3 and 400),
  hole integer not null check (hole between 1 and 18),
  press boolean not null,
  scores integer[] not null,
  decided_by uuid not null,
  updated_at timestamptz not null default now(),
  primary key (round_id, match_key, hole)
);
alter table public.golf_trip_press_decisions enable row level security;
revoke all on public.golf_trip_press_decisions from public, anon, authenticated;

-- Every choice for one round, for any member of the trip.
create or replace function public.get_golf_trip_press(p_profile uuid, p_round uuid)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare v_trip uuid := (select r.golf_trip_id from golf_trip_rounds r where r.id = p_round);
begin
  if v_trip is null or golf_trip_member_id(p_profile, v_trip) is null then return null; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('matchKey', d.match_key, 'hole', d.hole, 'press', d.press, 'scores', to_jsonb(d.scores)) order by d.match_key, d.hole)
    from golf_trip_press_decisions d where d.round_id = p_round), '[]'::jsonb);
end;
$$;

-- Save one choice (replaces an earlier one for the same match and hole).
create or replace function public.save_golf_trip_press(p_profile uuid, p_trip uuid, p_round_number integer, p_match_key text, p_hole integer, p_press boolean, p_scores integer[])
returns jsonb language plpgsql security definer set search_path = public as $$
declare v_round uuid := (select r.id from golf_trip_rounds r where r.golf_trip_id = p_trip and r.round_number = p_round_number);
begin
  if golf_trip_member_id(p_profile, p_trip) is null then raise exception 'You''re not on this trip.'; end if;
  if v_round is null then raise exception 'Round not found.'; end if;
  if p_hole not between 1 and 18 or coalesce(array_length(p_scores, 1), 0) not between 2 and 4 then raise exception 'Check the hole.'; end if;
  insert into golf_trip_press_decisions (round_id, match_key, hole, press, scores, decided_by)
    values (v_round, p_match_key, p_hole, p_press, p_scores, p_profile)
    on conflict (round_id, match_key, hole) do update set press = excluded.press, scores = excluded.scores, decided_by = excluded.decided_by, updated_at = now();
  return get_golf_trip_press(p_profile, v_round);
end;
$$;

revoke all on function public.get_golf_trip_press(uuid, uuid) from public, anon, authenticated;
revoke all on function public.save_golf_trip_press(uuid, uuid, integer, text, integer, boolean, integer[]) from public, anon, authenticated;
grant execute on function public.get_golf_trip_press(uuid, uuid) to service_role;
grant execute on function public.save_golf_trip_press(uuid, uuid, integer, text, integer, boolean, integer[]) to service_role;
commit;

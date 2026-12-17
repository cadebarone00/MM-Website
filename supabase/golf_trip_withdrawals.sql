-- supabase/golf_trip_withdrawals.sql
-- Round Moments Step 5c (project_specs.md "Round Moments" -> "Step 5 plan", approved 2026-12-17): Withdrawn (WD).
-- * golf_trip_withdrawals: one row per withdrawn player on a trip. `round_number` = the round they withdrew in;
--   `match_choice` = what happens to the match they were in that round (forfeit: the other side wins it; nullify: it
--   doesn't count; null: they weren't in one). Everything they already played stays.
-- * withdraw_golf_trip_player: the organizer / a co-organizer marks a player WD. With p_remove (removing a player after
--   the competition has begun, owner 2026-12-17) they also leave the trip: their membership row KEEPS its place (so the
--   saved teams and matches still line up) but loses its account (profile_id null, invite link gone), so they lose all
--   access; the withdrawal row remembers who they were, and the competition still shows them as WD.
-- * undo_golf_trip_withdrawal: pressed by accident. Only while they're still on the trip (a removed player is invited again).
--
-- Run after golf_trip_round_moments.sql (golf_trip_runs_rounds). Adds only. Safe to run more than once.

begin;

create table if not exists public.golf_trip_withdrawals (
  id uuid primary key default gen_random_uuid(),
  golf_trip_id uuid not null references public.golf_trips(id) on delete cascade,
  member_id uuid references public.golf_trip_members(id) on delete set null,
  profile_id uuid not null references public.profiles(id) on delete cascade,
  display_name text not null check (length(display_name) between 1 and 200),
  round_number integer not null check (round_number between 1 and 62),
  match_choice text check (match_choice is null or match_choice in ('forfeit', 'nullify')),
  removed boolean not null default false,
  withdrawn_at timestamptz not null default now(),
  withdrawn_by uuid references public.profiles(id),
  unique (golf_trip_id, profile_id)
);
alter table public.golf_trip_withdrawals enable row level security;
revoke all on public.golf_trip_withdrawals from public, anon, authenticated;
grant select, insert, update, delete on public.golf_trip_withdrawals to service_role;

-- Returns { profileId, memberId, round, match, removed }.
create or replace function public.withdraw_golf_trip_player(p_profile uuid, p_trip uuid, p_player uuid, p_round_number integer, p_match text, p_remove boolean)
returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_member golf_trip_members;
  v_row golf_trip_withdrawals;
begin
  if not golf_trip_runs_rounds(p_profile, p_trip) then
    raise exception 'Only the organizer can withdraw a player.' using errcode = '42501';
  end if;
  if p_match is not null and p_match not in ('forfeit', 'nullify') then raise exception 'Pick Forfeit or Nullify.' using errcode = '22023'; end if;
  if p_round_number is null or p_round_number < 1 or p_round_number > 62 then raise exception 'Round not found.' using errcode = '22023'; end if;
  select * into v_member from golf_trip_members where golf_trip_id = p_trip and profile_id = p_player for update;
  if v_member.id is null then raise exception 'That player isn''t on this trip.' using errcode = 'P0002'; end if;
  if v_member.role = 'organizer' then raise exception 'The organizer can''t be withdrawn.' using errcode = '22023'; end if;

  insert into golf_trip_withdrawals (golf_trip_id, member_id, profile_id, display_name, round_number, match_choice, removed, withdrawn_by)
  values (p_trip, v_member.id, p_player, coalesce(nullif(btrim(v_member.display_name), ''), 'Player'), p_round_number, p_match, coalesce(p_remove, false), p_profile)
  on conflict (golf_trip_id, profile_id) do update
    set round_number = excluded.round_number, match_choice = excluded.match_choice, removed = golf_trip_withdrawals.removed or excluded.removed,
        withdrawn_at = now(), withdrawn_by = excluded.withdrawn_by, member_id = excluded.member_id
  returning * into v_row;

  if coalesce(p_remove, false) then
    -- Keep the row (its place in the trip's player order), drop the account and the invite link: no access anywhere.
    update golf_trip_members set profile_id = null, invite_token_hash = null where id = v_member.id;
    if to_regclass('public.golf_trip_co_organizers') is not null then
      execute 'delete from public.golf_trip_co_organizers where member_id = $1' using v_member.id;
    end if;
  end if;
  return jsonb_build_object('profileId', v_row.profile_id, 'memberId', v_row.member_id, 'round', v_row.round_number, 'match', v_row.match_choice, 'removed', v_row.removed);
end;
$$;
revoke all on function public.withdraw_golf_trip_player(uuid, uuid, uuid, integer, text, boolean) from public, anon, authenticated;
grant execute on function public.withdraw_golf_trip_player(uuid, uuid, uuid, integer, text, boolean) to service_role;

-- Undo a WD pressed by accident. Returns true when one was undone.
create or replace function public.undo_golf_trip_withdrawal(p_profile uuid, p_trip uuid, p_player uuid)
returns boolean
language plpgsql security definer set search_path = public as $$
declare
  v_row golf_trip_withdrawals;
begin
  if not golf_trip_runs_rounds(p_profile, p_trip) then
    raise exception 'Only the organizer can undo a withdrawal.' using errcode = '42501';
  end if;
  select * into v_row from golf_trip_withdrawals where golf_trip_id = p_trip and profile_id = p_player for update;
  if v_row.id is null then return false; end if;
  if v_row.removed then raise exception 'They were removed from the trip. Invite them again instead.' using errcode = '22023'; end if;
  delete from golf_trip_withdrawals where id = v_row.id;
  return true;
end;
$$;
revoke all on function public.undo_golf_trip_withdrawal(uuid, uuid, uuid) from public, anon, authenticated;
grant execute on function public.undo_golf_trip_withdrawal(uuid, uuid, uuid) to service_role;

commit;

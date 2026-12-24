-- Penalty Area: hand a trip off right away, and never delete a trip other players have joined (owner approved 2026-12-24).
-- Design: docs/superpowers/specs/2026-12-24-penalty-area-handoff-design.md
-- Run after golf_trips.sql, golf_trip_invitations.sql, golf_trip_co_organizers.sql, account_deletion.sql and
-- trip_folders.sql. Safe to run more than once.
--
-- The organizer asks a joined player to take over (optionally leaving the trip once they do). Nothing changes until that
-- player accepts; then, in one step, they become the organizer and the old organizer becomes a player (or leaves).
-- This is separate from account_deletion.sql's hand-off, which only names who takes over IF the organizer deletes their
-- account. Delete Trip (retire) now refuses a trip that anyone else has joined.
--
-- Undo:
--   drop function if exists public.trip_handoff_open(uuid);
--   drop function if exists public.ask_trip_handoff(uuid, uuid, uuid, boolean);
--   drop function if exists public.withdraw_trip_handoff(uuid, uuid);
--   drop function if exists public.answer_trip_handoff(uuid, uuid, boolean);
--   drop function if exists public.trip_handoff_is_player(uuid, uuid);
--   drop function if exists public.trip_handoff_is_organizer(uuid, uuid);
--   drop table if exists public.golf_trip_handoffs;
--   then run trip_folders.sql again to put back its delete_golf_trip.

begin;

create table if not exists public.golf_trip_handoffs (
  golf_trip_id uuid primary key references public.golf_trips(id) on delete cascade,
  from_profile uuid not null references public.profiles(id) on delete cascade,
  to_profile uuid not null references public.profiles(id) on delete cascade,
  leave boolean not null default false,
  asked_at timestamptz not null default now(),
  check (from_profile <> to_profile)
);
alter table public.golf_trip_handoffs enable row level security;
revoke all on public.golf_trip_handoffs from public, anon, authenticated;
grant select, insert, update, delete on public.golf_trip_handoffs to service_role;

-- A joined player: a live account (not deleted or being deleted), accepted, and not the organizer.
create or replace function public.trip_handoff_is_player(p_trip uuid, p_profile uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from golf_trip_members m join profiles p on p.id = m.profile_id
    where m.golf_trip_id = p_trip and m.profile_id = p_profile and m.invitation_status = 'accepted' and m.role <> 'organizer'
      and p.deleted_at is null and not exists (select 1 from account_deletions d where d.account_id = p_profile));
$$;

create or replace function public.trip_handoff_is_organizer(p_trip uuid, p_profile uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from golf_trip_members m where m.golf_trip_id = p_trip and m.profile_id = p_profile and m.role = 'organizer');
$$;

-- The trip's request, only while it is still open (the asker still runs the trip, the player asked is still on it);
-- null otherwise, so a request that went stale never shows. { fromProfile, fromName, toProfile, toName, leave }.
create or replace function public.trip_handoff_open(p_trip uuid)
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object('fromProfile', h.from_profile, 'toProfile', h.to_profile, 'leave', h.leave,
    'fromName', (select display_name from golf_trip_members where golf_trip_id = p_trip and profile_id = h.from_profile),
    'toName', (select display_name from golf_trip_members where golf_trip_id = p_trip and profile_id = h.to_profile))
  from golf_trip_handoffs h
  where h.golf_trip_id = p_trip and not golf_trip_is_retired(p_trip)
    and trip_handoff_is_organizer(p_trip, h.from_profile) and trip_handoff_is_player(p_trip, h.to_profile);
$$;

-- The organizer asks one joined player (their member row on this trip). Asking again replaces the earlier request.
create or replace function public.ask_trip_handoff(p_profile uuid, p_trip uuid, p_member uuid, p_leave boolean)
returns jsonb
language plpgsql security definer set search_path = public as $$
declare v_to uuid; v_name text;
begin
  if not trip_handoff_is_organizer(p_trip, p_profile) then
    raise exception 'Only the trip''s organizer can hand it off.' using errcode = '42501';
  end if;
  if golf_trip_is_retired(p_trip) then
    raise exception 'This trip was deleted. It can''t be handed off.' using errcode = '55000';
  end if;
  select m.profile_id, m.display_name into v_to, v_name from golf_trip_members m
    where m.id = p_member and m.golf_trip_id = p_trip;
  if v_to is null or v_to = p_profile or not trip_handoff_is_player(p_trip, v_to) then
    raise exception 'Pick a player who has joined the trip.' using errcode = '22023';
  end if;
  insert into golf_trip_handoffs (golf_trip_id, from_profile, to_profile, leave, asked_at)
  values (p_trip, p_profile, v_to, coalesce(p_leave, false), now())
  on conflict (golf_trip_id) do update set from_profile = excluded.from_profile, to_profile = excluded.to_profile,
    leave = excluded.leave, asked_at = excluded.asked_at;
  return jsonb_build_object('toProfile', v_to, 'toName', v_name);
end;
$$;

create or replace function public.withdraw_trip_handoff(p_profile uuid, p_trip uuid)
returns boolean
language plpgsql security definer set search_path = public as $$
begin
  delete from golf_trip_handoffs where golf_trip_id = p_trip and from_profile = p_profile;
  return found;
end;
$$;

-- The asked player answers. Accept = they run the trip now. Either way the request is used up.
create or replace function public.answer_trip_handoff(p_profile uuid, p_trip uuid, p_accept boolean)
returns jsonb
language plpgsql security definer set search_path = public as $$
declare v_row golf_trip_handoffs%rowtype; v_n integer;
begin
  select * into v_row from golf_trip_handoffs where golf_trip_id = p_trip and to_profile = p_profile for update;
  if not found then raise exception 'This request is no longer open.' using errcode = '55000'; end if;
  -- Hold both people's member rows, so a Leave or Remove at the same moment waits and the checks below stay true.
  perform 1 from golf_trip_members where golf_trip_id = p_trip and profile_id in (v_row.from_profile, p_profile) for update;
  if golf_trip_is_retired(p_trip) or not trip_handoff_is_player(p_trip, p_profile) or not trip_handoff_is_organizer(p_trip, v_row.from_profile) then
    -- Stale: clear it (a refusal below would roll this back, so it isn't raised; the reply says so instead).
    delete from golf_trip_handoffs where golf_trip_id = p_trip;
    return jsonb_build_object('fromProfile', v_row.from_profile, 'leave', v_row.leave, 'accepted', false, 'stale', true);
  end if;
  delete from golf_trip_handoffs where golf_trip_id = p_trip;
  if p_accept then
    -- One organizer per trip (golf_trip_members_one_organizer_key): the old one steps down first.
    update golf_trip_members set role = 'member' where golf_trip_id = p_trip and profile_id = v_row.from_profile;
    update golf_trip_members set role = 'organizer' where golf_trip_id = p_trip and profile_id = p_profile;
    get diagnostics v_n = row_count;
    if v_n <> 1 then raise exception 'This request is no longer open.' using errcode = '55000'; end if; -- rolls back: never no organizer
    delete from golf_trip_co_organizers c using golf_trip_members m
      where c.golf_trip_id = p_trip and c.member_id = m.id and m.golf_trip_id = p_trip and m.profile_id = p_profile;
    -- The old organizer's "if I delete my account" pick no longer applies: they don't run this trip any more.
    delete from golf_trip_organizer_handoffs where golf_trip_id = p_trip and from_profile = v_row.from_profile;
    if v_row.leave then
      delete from golf_trip_members where golf_trip_id = p_trip and profile_id = v_row.from_profile and role <> 'organizer';
    end if;
  end if;
  return jsonb_build_object('fromProfile', v_row.from_profile, 'leave', v_row.leave, 'accepted', coalesce(p_accept, false), 'stale', false);
end;
$$;

-- Delete (retire, trip_folders.sql) only when nobody else has joined: otherwise hand it off to keep it going.
create or replace function public.delete_golf_trip(p_profile uuid, p_trip uuid)
returns boolean
language plpgsql security definer set search_path = public as $$
begin
  if golf_trip_is_retired(p_trip) or not trip_handoff_is_organizer(p_trip, p_profile) then return false; end if;
  if exists (select 1 from golf_trip_members m where m.golf_trip_id = p_trip and m.profile_id is not null
      and m.profile_id <> p_profile and trip_handoff_is_player(p_trip, m.profile_id)) then
    raise exception 'Players are on this trip. Hand it off to keep it going.' using errcode = '55000';
  end if;
  -- Before retiring: a retired trip's tables refuse changes (trip_folders.sql).
  delete from golf_trip_handoffs where golf_trip_id = p_trip;
  update golf_trips t set retired_at = now(), updated_at = now() where t.id = p_trip and t.retired_at is null;
  return found;
end;
$$;

revoke all on function public.trip_handoff_is_player(uuid, uuid) from public, anon, authenticated;
revoke all on function public.trip_handoff_is_organizer(uuid, uuid) from public, anon, authenticated;
revoke all on function public.trip_handoff_open(uuid) from public, anon, authenticated;
revoke all on function public.ask_trip_handoff(uuid, uuid, uuid, boolean) from public, anon, authenticated;
revoke all on function public.withdraw_trip_handoff(uuid, uuid) from public, anon, authenticated;
revoke all on function public.answer_trip_handoff(uuid, uuid, boolean) from public, anon, authenticated;
revoke all on function public.delete_golf_trip(uuid, uuid) from public, anon, authenticated;
grant execute on function public.trip_handoff_open(uuid) to service_role;
grant execute on function public.ask_trip_handoff(uuid, uuid, uuid, boolean) to service_role;
grant execute on function public.withdraw_trip_handoff(uuid, uuid) to service_role;
grant execute on function public.answer_trip_handoff(uuid, uuid, boolean) to service_role;
grant execute on function public.delete_golf_trip(uuid, uuid) to service_role;

commit;

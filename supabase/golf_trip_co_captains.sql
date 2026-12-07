begin;
-- One deputy per team, tied to the current captain. Accepted membership and team membership are rechecked on use.
create table if not exists public.golf_trip_co_captains (
  golf_trip_id uuid not null references public.golf_trips(id) on delete cascade,
  team_index integer not null check (team_index between 0 and 63),
  captain_profile_id uuid not null references public.profiles(id) on delete cascade,
  profile_id uuid not null references public.profiles(id) on delete cascade,
  primary key (golf_trip_id, team_index),
  unique (golf_trip_id, profile_id),
  check (captain_profile_id <> profile_id)
);
alter table public.golf_trip_co_captains enable row level security;
revoke all on public.golf_trip_co_captains from public, anon, authenticated;
grant all on public.golf_trip_co_captains to service_role;

-- `submittedTeams` indexes the accepted roster in the order returned by get_golf_trip.
-- In an unfinished draft, picks are the authoritative roster instead.
create or replace function public.golf_trip_is_team_member(p_trip uuid,p_team integer,p_profile uuid,p_viewer uuid)
returns boolean language plpgsql stable security definer set search_path=public as $$
declare v_settings jsonb; v_members jsonb; v_position integer; v_mode text;
begin
  if not exists(select 1 from golf_trip_members where golf_trip_id=p_trip and profile_id=p_profile and invitation_status='accepted') then return false; end if;
  select settings into v_settings from golf_trip_setup where golf_trip_id=p_trip;
  v_mode := v_settings->>'teamSelection';
  if v_mode='Draft' and exists(select 1 from golf_trip_team_draft where golf_trip_id=p_trip and started_at is not null and completed_at is null) then
    return exists(select 1 from golf_trip_team_draft_picks where golf_trip_id=p_trip and team_index=p_team and profile_id=p_profile);
  end if;
  v_members := get_golf_trip(p_viewer,p_trip)->'members';
  -- Compute positions before selecting the requested player.
  select idx into v_position from (
    select value->>'profileId' profile_id, (row_number() over (order by ordinality)-1)::integer idx
    from jsonb_array_elements(v_members) with ordinality as m(value,ordinality)
    where value->>'invitationStatus'='accepted' and nullif(value->>'profileId','') is not null
  ) roster where profile_id=p_profile::text;
  return coalesce((v_settings->'submittedTeams'->p_team) @> jsonb_build_array(v_position),false);
end $$;

create or replace function public.golf_trip_valid_co_captain(p_trip uuid,p_team integer,p_profile uuid)
returns boolean language plpgsql stable security definer set search_path=public as $$
declare v_captain uuid;
begin
  select captain_profile_id into v_captain from golf_trip_co_captains where golf_trip_id=p_trip and team_index=p_team and profile_id=p_profile;
  if v_captain is null or not exists(select 1 from golf_trip_members where golf_trip_id=p_trip and profile_id=v_captain and invitation_status='accepted') then return false; end if;
  if not exists(select 1 from golf_trip_setup where golf_trip_id=p_trip and settings->'draftCaptains'->>p_team::text=v_captain::text) then return false; end if;
  if not exists(select 1 from golf_trip_team_draft where golf_trip_id=p_trip and started_at is not null and completed_at is null)
    and not golf_trip_is_team_member(p_trip,p_team,v_captain,v_captain) then return false; end if;
  return golf_trip_is_team_member(p_trip,p_team,p_profile,v_captain);
end $$;

create or replace function public.set_golf_trip_co_captain(p_profile uuid,p_trip uuid,p_team integer,p_target uuid)
returns void language plpgsql security definer set search_path=public as $$
declare v_captain uuid; v_organizer boolean;
begin
  perform id from golf_trips where id=p_trip for update;
  select nullif(settings->'draftCaptains'->>p_team::text,'')::uuid into v_captain from golf_trip_setup where golf_trip_id=p_trip for update;
  v_organizer := exists(select 1 from golf_trip_members where golf_trip_id=p_trip and profile_id=p_profile and role='organizer' and invitation_status='accepted');
  if v_captain is null or (not v_organizer and (p_profile<>v_captain or not exists(select 1 from golf_trip_members where golf_trip_id=p_trip and profile_id=p_profile and invitation_status='accepted'))) then raise exception 'Only the organizer or this team captain can choose a co-captain.' using errcode='42501'; end if;
  if p_target is null then delete from golf_trip_co_captains where golf_trip_id=p_trip and team_index=p_team; return; end if;
  if not exists(select 1 from golf_trip_team_draft where golf_trip_id=p_trip and started_at is not null and completed_at is null)
    and not golf_trip_is_team_member(p_trip,p_team,v_captain,p_profile) then raise exception 'The captain must be on this team.' using errcode='22023'; end if;
  if p_target=v_captain or not golf_trip_is_team_member(p_trip,p_team,p_target,p_profile) then raise exception 'Choose a player already on this team.' using errcode='22023'; end if;
  insert into golf_trip_co_captains values(p_trip,p_team,v_captain,p_target) on conflict(golf_trip_id,team_index) do update set captain_profile_id=excluded.captain_profile_id,profile_id=excluded.profile_id;
end $$;
revoke all on function public.golf_trip_is_team_member(uuid,integer,uuid,uuid), public.golf_trip_valid_co_captain(uuid,integer,uuid), public.set_golf_trip_co_captain(uuid,uuid,integer,uuid) from public,anon,authenticated;
grant execute on function public.golf_trip_is_team_member(uuid,integer,uuid,uuid), public.golf_trip_valid_co_captain(uuid,integer,uuid), public.set_golf_trip_co_captain(uuid,uuid,integer,uuid) to service_role;

create or replace function public.make_golf_trip_team_draft_pick(p_profile uuid, p_trip uuid, p_pick_number integer, p_player uuid, p_team integer, p_team_count integer)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_draft golf_trip_team_draft;
  v_captains jsonb;
  v_organizer boolean;
begin
  -- One pick at a time per trip.
  select * into v_draft from golf_trip_team_draft where golf_trip_id = p_trip for update;
  if not golf_trip_team_draft_accepted(p_trip, p_profile) then raise exception 'Trip not found.' using errcode = '42501'; end if;
  if v_draft.started_at is null then raise exception 'The draft hasn''t started yet.' using errcode = '22023'; end if;
  if v_draft.completed_at is not null then raise exception 'The draft is over.' using errcode = '22023'; end if;
  if p_team_count not between 1 and 64 or p_team not between 0 and p_team_count - 1 then raise exception 'Invalid team.' using errcode = '22023'; end if;
  v_organizer := exists(select 1 from golf_trip_members where golf_trip_id = p_trip and profile_id = p_profile and role = 'organizer' and invitation_status = 'accepted');
  select coalesce(settings->'draftCaptains', '{}'::jsonb) into v_captains from golf_trip_setup where golf_trip_id = p_trip;
  v_captains := coalesce(v_captains, '{}'::jsonb);
  if not v_organizer and coalesce(v_captains->>p_team::text, '') <> p_profile::text and not golf_trip_valid_co_captain(p_trip,p_team,p_profile) then raise exception 'It''s not your pick.' using errcode = '42501'; end if;
  if p_pick_number <> (select count(*) + 1 from golf_trip_team_draft_picks where golf_trip_id = p_trip) then
    raise exception 'That pick was already made.' using errcode = '40001';
  end if;
  if not golf_trip_team_draft_accepted(p_trip, p_player)
    or exists(select 1 from jsonb_each_text(v_captains) c where c.value = p_player::text)
    or exists(select 1 from golf_trip_team_draft_picks where golf_trip_id = p_trip and profile_id = p_player) then
    raise exception 'That player is already on a team.' using errcode = '22023';
  end if;
  insert into golf_trip_team_draft_picks(golf_trip_id, pick_number, profile_id, team_index, picked_by) values (p_trip, p_pick_number, p_player, p_team, p_profile);
  return get_golf_trip_team_draft(p_profile, p_trip);
end;
$$;

revoke all on function public.make_golf_trip_team_draft_pick(uuid,uuid,integer,uuid,integer,integer) from public,anon,authenticated;
grant execute on function public.make_golf_trip_team_draft_pick(uuid,uuid,integer,uuid,integer,integer) to service_role;
commit;

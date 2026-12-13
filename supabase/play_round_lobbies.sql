-- Pre-start Play lobbies. Run after shared_rounds, scorekeeper, one_live and own_scores.
-- Lobbies are not live rounds. Only service-role RPCs can access these tables.
begin;
create table if not exists public.play_round_lobbies (
  id uuid primary key default gen_random_uuid(),
  host uuid not null references public.profiles(id) on delete cascade,
  setup jsonb not null default '{}'::jsonb,
  status text not null default 'open' check (status in ('open','started','cancelled')),
  round_id uuid references public.shared_rounds(id) on delete set null,
  updated_at timestamptz not null default now()
);
create unique index if not exists play_round_lobbies_one_open on public.play_round_lobbies(host) where status = 'open';
create table if not exists public.play_round_lobby_players (
  lobby_id uuid not null references public.play_round_lobbies(id) on delete cascade,
  profile_id uuid not null references public.profiles(id) on delete cascade,
  status text not null check (status in ('invited','joined','declined','removed')),
  position integer not null check (position between 1 and 4),
  invited_at timestamptz not null default now(),
  answered_at timestamptz,
  primary key(lobby_id, profile_id)
);
alter table public.play_round_lobbies enable row level security;
alter table public.play_round_lobby_players enable row level security;
revoke all on public.play_round_lobbies, public.play_round_lobby_players from public, anon, authenticated;

-- One recoverable open lobby per host. The setup is an opaque host-owned setup form.
create or replace function public.play_lobby_save(p_host uuid, p_setup jsonb)
returns uuid language plpgsql security definer set search_path = public as $$
declare v_id uuid;
begin
  if jsonb_typeof(p_setup) <> 'object' then raise exception 'Setup is missing.' using errcode='22023'; end if;
  perform 1 from profiles where id=p_host for update;
  select id into v_id from play_round_lobbies where host=p_host and status='open' for update;
  if v_id is null then insert into play_round_lobbies(host,setup) values(p_host,p_setup) returning id into v_id;
  else update play_round_lobbies set setup=p_setup,updated_at=now() where id=v_id; end if;
  return v_id;
end $$;

create or replace function public.play_lobby_update(p_host uuid, p_lobby uuid, p_setup jsonb)
returns uuid language plpgsql security definer set search_path = public as $$
begin
  if jsonb_typeof(p_setup) <> 'object' then raise exception 'Setup is missing.' using errcode='22023'; end if;
  update play_round_lobbies set setup=p_setup,updated_at=now() where id=p_lobby and host=p_host and status='open';
  if not found then raise exception 'That setup is no longer open.' using errcode='22023'; end if;
  return p_lobby;
end $$;

create or replace function public.play_lobby_invite(p_host uuid, p_lobby uuid, p_profile uuid)
returns boolean language plpgsql security definer set search_path = public as $$
declare v_pos integer; v_old text;
begin
  perform 1 from play_round_lobbies where id=p_lobby and host=p_host and status='open' for update;
  if not found then raise exception 'That setup is no longer open.' using errcode='42501'; end if;
  if p_profile=p_host or not exists(select 1 from profiles where id=p_profile) then raise exception 'Choose another player.' using errcode='22023'; end if;
  select status into v_old from play_round_lobby_players where lobby_id=p_lobby and profile_id=p_profile;
  if v_old in ('invited','joined') then return false; end if;
  select min(n) into v_pos from generate_series(1,4) n where not exists
    (select 1 from play_round_lobby_players where lobby_id=p_lobby and position=n and status in ('invited','joined'));
  if v_pos is null then raise exception 'A round has up to 5 players.' using errcode='22023'; end if;
  insert into play_round_lobby_players(lobby_id,profile_id,status,position) values(p_lobby,p_profile,'invited',v_pos)
  on conflict(lobby_id,profile_id) do update set status='invited',position=v_pos,invited_at=now(),answered_at=null;
  return true;
end $$;

create or replace function public.play_lobby_answer(p_profile uuid, p_lobby uuid, p_join boolean)
returns void language plpgsql security definer set search_path = public as $$
begin
  perform 1 from play_round_lobbies where id=p_lobby and status='open' for update;
  if not found then raise exception 'That invite is no longer open.' using errcode='22023'; end if;
  update play_round_lobby_players set status=case when p_join then 'joined' else 'declined' end, answered_at=now()
    where lobby_id=p_lobby and profile_id=p_profile and status='invited';
  if not found then raise exception 'That invite is no longer open.' using errcode='22023'; end if;
end $$;

create or replace function public.play_lobby_remove(p_host uuid, p_lobby uuid, p_profile uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  perform 1 from play_round_lobbies where id=p_lobby and host=p_host and status='open' for update;
  if not found then raise exception 'That setup is no longer open.' using errcode='42501'; end if;
  update play_round_lobby_players set status='removed',answered_at=now() where lobby_id=p_lobby and profile_id=p_profile and status in ('joined','invited');
end $$;

create or replace function public.play_lobby_cancel(p_host uuid, p_lobby uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  update play_round_lobbies set status='cancelled',updated_at=now() where id=p_lobby and host=p_host and status='open';
  if not found then raise exception 'That setup is no longer open.' using errcode='42501'; end if;
end $$;

create or replace function public.play_lobby_leave(p_profile uuid, p_lobby uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  perform 1 from play_round_lobbies where id=p_lobby and status='open' for update;
  if not found then raise exception 'That setup is no longer open.' using errcode='22023'; end if;
  update play_round_lobby_players set status='removed',answered_at=now() where lobby_id=p_lobby and profile_id=p_profile and status='joined';
  if not found then raise exception 'You are not in that setup.' using errcode='22023'; end if;
end $$;

-- Transfer every still-active invitation to one live round in the same transaction. Existing live-round
-- authorization and one-live triggers remain authoritative; a failure rolls the whole transition back.
create or replace function public.play_lobby_start(p_host uuid, p_lobby uuid, p_setup jsonb)
returns uuid language plpgsql security definer set search_path = public as $$
declare v_round uuid; v_ids uuid[]; v_player record;
begin
  perform 1 from play_round_lobbies where id=p_lobby and host=p_host and status='open' for update;
  if not found then raise exception 'That setup is no longer open.' using errcode='42501'; end if;
  select coalesce(array_agg(profile_id order by position),'{}'::uuid[]) into v_ids from play_round_lobby_players where lobby_id=p_lobby and status in ('joined','invited');
  v_round := create_shared_round(p_host,p_setup,v_ids);
  for v_player in select profile_id from play_round_lobby_players where lobby_id=p_lobby and status='joined' order by profile_id loop
    perform answer_shared_round_invite(v_player.profile_id,v_round,true);
  end loop;
  update play_round_lobbies set status='started',round_id=v_round,updated_at=now() where id=p_lobby;
  return v_round;
end $$;

do $$ declare f text; begin
  foreach f in array array['play_lobby_save(uuid,jsonb)','play_lobby_update(uuid,uuid,jsonb)','play_lobby_invite(uuid,uuid,uuid)','play_lobby_answer(uuid,uuid,boolean)','play_lobby_remove(uuid,uuid,uuid)','play_lobby_cancel(uuid,uuid)','play_lobby_leave(uuid,uuid)','play_lobby_start(uuid,uuid,jsonb)'] loop
    execute format('revoke all on function public.%s from public, anon, authenticated',f);
    execute format('grant execute on function public.%s to service_role',f);
  end loop;
end $$;
commit;

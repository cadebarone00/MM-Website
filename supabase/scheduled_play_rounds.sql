-- Scheduled Play lobbies. Apply only with the matching app/server release, after play_round_lobbies.sql.
-- Existing unscheduled draft behavior is retained. No user-facing table access is granted.
begin;
alter table public.play_round_lobbies add column if not exists scheduled_at timestamptz;
alter table public.play_round_lobbies add column if not exists time_zone text;
drop index if exists public.play_round_lobbies_one_open;
create unique index if not exists play_round_lobbies_one_open_draft
  on public.play_round_lobbies(host) where status = 'open' and scheduled_at is null;
create index if not exists play_round_lobbies_upcoming
  on public.play_round_lobbies(scheduled_at) where status = 'open' and scheduled_at is not null;

-- Keep the original no-id call restricted to the host's unscheduled draft.
create or replace function public.play_lobby_save(p_host uuid, p_setup jsonb)
returns uuid language plpgsql security definer set search_path = public as $$
declare v_id uuid;
begin
  if jsonb_typeof(p_setup) <> 'object' then raise exception 'Setup is missing.' using errcode='22023'; end if;
  perform 1 from profiles where id=p_host for update;
  if not found then raise exception 'Host not found.' using errcode='22023'; end if;
  select id into v_id from play_round_lobbies where host=p_host and status='open' and scheduled_at is null for update;
  if v_id is null then insert into play_round_lobbies(host,setup) values(p_host,p_setup) returning id into v_id;
  else update play_round_lobbies set setup=p_setup,updated_at=now() where id=v_id; end if;
  return v_id;
end $$;

-- Only an explicit host action creates or reschedules an upcoming round. An id always targets that exact lobby.
create or replace function public.play_lobby_schedule(p_host uuid, p_lobby uuid, p_setup jsonb, p_scheduled_at timestamptz, p_time_zone text)
returns uuid language plpgsql security definer set search_path = public as $$
declare v_id uuid;
begin
  if jsonb_typeof(p_setup) <> 'object' or p_scheduled_at is null or p_scheduled_at <= now()
     or p_time_zone is null or not exists (select 1 from pg_timezone_names where name=p_time_zone) then
    raise exception 'Choose a future tee time and valid time zone.' using errcode='22023';
  end if;
  if jsonb_typeof(p_setup->'form') <> 'object' or (p_setup #>> '{form,datePlayed}') is distinct from to_char(p_scheduled_at at time zone p_time_zone, 'YYYY-MM-DD') then
    raise exception 'The round date must match the tee time.' using errcode='22023';
  end if;
  perform 1 from profiles where id=p_host for update;
  if not found then raise exception 'Host not found.' using errcode='22023'; end if;
  if p_lobby is null then
    insert into play_round_lobbies(host,setup,scheduled_at,time_zone) values(p_host,p_setup,p_scheduled_at,p_time_zone) returning id into v_id;
  else
    update play_round_lobbies set setup=p_setup,scheduled_at=p_scheduled_at,time_zone=p_time_zone,updated_at=now()
      where id=p_lobby and host=p_host and status='open' returning id into v_id;
    if v_id is null then raise exception 'That setup is no longer open.' using errcode='42501'; end if;
  end if;
  return v_id;
end $$;
revoke all on function public.play_lobby_schedule(uuid,uuid,jsonb,timestamptz,text) from public, anon, authenticated;
grant execute on function public.play_lobby_schedule(uuid,uuid,jsonb,timestamptz,text) to service_role;

create or replace function public.play_lobby_unschedule(p_host uuid, p_lobby uuid, p_setup jsonb)
returns uuid language plpgsql security definer set search_path = public as $$
declare v_id uuid;
begin
  if jsonb_typeof(p_setup) <> 'object' then raise exception 'Setup is missing.' using errcode='22023'; end if;
  perform 1 from profiles where id=p_host for update;
  if not found then raise exception 'Host not found.' using errcode='22023'; end if;
  if exists(select 1 from play_round_lobbies where host=p_host and status='open' and scheduled_at is null and id<>p_lobby) then
    raise exception 'Finish or cancel your current Now setup first.' using errcode='22023';
  end if;
  update play_round_lobbies set setup=p_setup,scheduled_at=null,time_zone=null,updated_at=now()
    where id=p_lobby and host=p_host and status='open' returning id into v_id;
  if v_id is null then raise exception 'That setup is no longer open.' using errcode='42501'; end if;
  return v_id;
end $$;
revoke all on function public.play_lobby_unschedule(uuid,uuid,jsonb) from public, anon, authenticated;
grant execute on function public.play_lobby_unschedule(uuid,uuid,jsonb) to service_role;
commit;

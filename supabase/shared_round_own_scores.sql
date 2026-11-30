-- supabase/shared_round_own_scores.sql
-- Scoring: Scorekeeper or Everyone (project_specs.md, owner 2026-11-30).
--   * setup.scoring = 'everyone': each joined player enters only their own strokes; the host enters their own and the
--     guests' (owner 2026-11-30: the host doesn't touch other players' cards). Missing / 'keeper' = only the host, as before.
--   * Each player submits their own card: shared_round_players.submitted_at. A submitted card is locked. The round ends
--     when every joined player has submitted, or when the host taps Finish round (update_shared_round end).
--   * A player who has submitted is free: they no longer count as in a live round (my_live_shared_round, one-live rule).
--
-- Prerequisites: shared_rounds.sql, shared_round_scorekeeper.sql, shared_round_one_live.sql. Safe to run more than once.

begin;

alter table public.shared_round_players add column if not exists submitted_at timestamptz;

-- Strokes: Scorekeeper round = the host for anyone. Everyone round = each joined player for themselves only (host too).
-- Never on a submitted card. (Guests' strokes: set_shared_round_guest_strokes, host only.)
create or replace function public.set_shared_round_strokes(p_profile uuid, p_round uuid, p_player uuid, p_hole integer, p_strokes integer)
returns void language plpgsql security definer set search_path = public as $$
declare v_everyone boolean;
begin
  if not exists (select 1 from shared_rounds where id = p_round and status = 'live') then raise exception 'This round has ended.' using errcode = '22023'; end if;
  select coalesce(setup->>'scoring' = 'everyone', false) into v_everyone from shared_rounds where id = p_round;
  if v_everyone then
    if p_profile <> p_player or not exists (select 1 from shared_round_players where round_id = p_round and profile_id = p_profile and status = 'joined') then
      raise exception 'Everyone keeps their own score in this round.' using errcode = '42501';
    end if;
  elsif not shared_round_is_host(p_profile, p_round) then
    raise exception 'Only the host keeps score in this round.' using errcode = '42501';
  end if;
  if not exists (select 1 from shared_round_players where round_id = p_round and profile_id = p_player and status in ('invited', 'joined')) then
    raise exception 'That player isn''t in this round.' using errcode = '22023';
  end if;
  if exists (select 1 from shared_round_players where round_id = p_round and profile_id = p_player and submitted_at is not null) then
    raise exception 'That card is already submitted.' using errcode = '22023';
  end if;
  insert into shared_round_holes (round_id, profile_id, hole, strokes, entered_by) values (p_round, p_player, p_hole, p_strokes, p_profile)
  on conflict (round_id, profile_id, hole) do update set strokes = excluded.strokes, entered_by = excluded.entered_by, updated_at = now();
end $$;

-- My own putts / fairway / green (same as shared_round_scorekeeper.sql), never on a submitted card.
create or replace function public.set_shared_round_stats(p_profile uuid, p_round uuid, p_hole integer, p_putts integer, p_fairway text, p_green text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from shared_rounds where id = p_round and status = 'live') then raise exception 'This round has ended.' using errcode = '22023'; end if;
  if not exists (select 1 from shared_round_players where round_id = p_round and profile_id = p_profile and status = 'joined') then
    raise exception 'You''re not in this round.' using errcode = '42501';
  end if;
  if not shared_round_is_host(p_profile, p_round) and not exists (select 1 from shared_rounds where id = p_round and (setup->>'playerStats' = 'true' or setup->>'scoring' = 'everyone')) then
    raise exception 'The host hasn''t turned on player stats.' using errcode = '42501';
  end if;
  if exists (select 1 from shared_round_players where round_id = p_round and profile_id = p_profile and submitted_at is not null) then
    raise exception 'That card is already submitted.' using errcode = '22023';
  end if;
  insert into shared_round_holes (round_id, profile_id, hole, putts, fairway, green) values (p_round, p_profile, p_hole, p_putts, p_fairway, p_green)
  on conflict (round_id, profile_id, hole) do update set putts = excluded.putts, fairway = excluded.fairway, green = excluded.green, updated_at = now();
end $$;

-- Everyone round: I submitted my card (the server saved it to my profile first). Returns true when that ended the round
-- (every joined player has now submitted).
create or replace function public.submit_shared_round_card(p_profile uuid, p_round uuid)
returns boolean language plpgsql security definer set search_path = public as $$
begin
  perform 1 from shared_rounds where id = p_round for update;
  if not exists (select 1 from shared_rounds where id = p_round and status = 'live') then raise exception 'This round has ended.' using errcode = '22023'; end if;
  if not exists (select 1 from shared_rounds where id = p_round and setup->>'scoring' = 'everyone') then
    raise exception 'The scorekeeper submits this round.' using errcode = '22023';
  end if;
  update shared_round_players set submitted_at = coalesce(submitted_at, now())
  where round_id = p_round and profile_id = p_profile and status = 'joined';
  if not found then raise exception 'You''re not in this round.' using errcode = '42501'; end if;
  if exists (select 1 from shared_round_players where round_id = p_round and status = 'joined' and submitted_at is null) then return false; end if;
  update shared_rounds set status = 'ended', ended_at = now() where id = p_round;
  return true;
end $$;

-- The whole round (same as shared_round_scorekeeper.sql) plus each player's submittedAt.
create or replace function public.get_shared_round(p_profile uuid, p_round uuid)
returns jsonb language sql stable security definer set search_path = public as $$
  select case when not exists (select 1 from shared_round_players where round_id = p_round and profile_id = p_profile and status = 'joined') then null else
    jsonb_build_object(
      'id', r.id, 'host', r.host, 'status', r.status, 'setup', r.setup, 'startedAt', r.started_at,
      'players', (select coalesce(jsonb_agg(jsonb_build_object('profileId', p.profile_id, 'name', pr.display_name, 'position', p.position, 'status', p.status,
                    'submittedAt', p.submitted_at) order by p.position), '[]'::jsonb)
                  from shared_round_players p join profiles pr on pr.id = p.profile_id where p.round_id = r.id),
      'holes', (select coalesce(jsonb_agg(jsonb_build_object('profileId', h.profile_id, 'hole', h.hole, 'strokes', h.strokes,
                  'putts', h.putts, 'fairway', h.fairway, 'green', h.green)), '[]'::jsonb)
                from shared_round_holes h where h.round_id = r.id),
      'guestHoles', (select coalesce(jsonb_agg(jsonb_build_object('guestId', g.guest_id, 'hole', g.hole, 'strokes', g.strokes)), '[]'::jsonb)
                from shared_round_guest_holes g where g.round_id = r.id),
      'picks', (select coalesce(jsonb_agg(jsonb_build_object('hole', k.hole, 'pick', k.pick)), '[]'::jsonb)
                from shared_round_picks k where k.round_id = r.id))
  end
  from shared_rounds r where r.id = p_round;
$$;

-- My live round: one I'm in and haven't submitted my card for.
create or replace function public.my_live_shared_round(p_profile uuid)
returns uuid language sql stable security definer set search_path = public as $$
  select r.id from shared_rounds r join shared_round_players p on p.round_id = r.id
  where p.profile_id = p_profile and p.status = 'joined' and p.submitted_at is null and r.status = 'live' order by r.started_at desc limit 1;
$$;

-- One open round at a time (shared_round_one_live.sql): a round I've submitted my card for doesn't count.
create or replace function public.shared_round_players_one_live()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.status <> 'joined' or (tg_op = 'UPDATE' and old.status = 'joined') then return new; end if;
  perform 1 from profiles where id = new.profile_id for update;
  if exists (
    select 1 from shared_round_players p join shared_rounds r on r.id = p.round_id
    where p.profile_id = new.profile_id and p.status = 'joined' and p.submitted_at is null and r.status = 'live' and p.round_id <> new.round_id
  ) then
    raise exception 'You''re already in a round. Finish, delete or leave it first.' using errcode = '22023';
  end if;
  return new;
end $$;

do $$
declare f text;
begin
  foreach f in array array[
    'set_shared_round_strokes(uuid, uuid, uuid, integer, integer)', 'set_shared_round_stats(uuid, uuid, integer, integer, text, text)',
    'submit_shared_round_card(uuid, uuid)', 'get_shared_round(uuid, uuid)', 'my_live_shared_round(uuid)'
  ] loop
    execute format('revoke all on function public.%s from public, anon, authenticated', f);
    execute format('grant execute on function public.%s to service_role', f);
  end loop;
end $$;
revoke all on function public.shared_round_players_one_live() from public, anon, authenticated;

commit;

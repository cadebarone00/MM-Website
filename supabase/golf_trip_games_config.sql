-- supabase/golf_trip_games_config.sql
-- Trip games = Play games (owner 2026-12-02, project_specs.md "Trip games = Play games, exactly"). Each trip game keeps
-- its whole Play setup (stakes, Team / Bet options, Vegas each hole, Sixes thirds, Nassau, BBB, Snake tracking …) in a
-- new `config` column, set from the Games screen's options panel and changed with Edit. Older games (config null) keep
-- working as before.
--   * get_trip_games    also returns `config`
--   * create_trip_game  saves p_game.config; a game made with a config starts right away (teams were picked in the panel)
--   * update_trip_game  p_patch.config (Edit), p_patch.teams any time, p_patch.players = a new playing order (Wolf),
--                       only while no hole has a pick
--
-- Prerequisites: golf_trip_games.sql. Safe to run more than once.
-- Undo: alter table public.golf_trip_games drop column if exists config; then re-run golf_trip_games.sql.

begin;

alter table public.golf_trip_games add column if not exists config jsonb
  check (config is null or (jsonb_typeof(config) = 'object' and octet_length(config::text) <= 4000));

create or replace function public.get_trip_games(p_profile uuid, p_trip uuid)
returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  if golf_trip_member_id(p_profile, p_trip) is null then return null; end if;
  return coalesce((select jsonb_agg(jsonb_build_object(
      'id', g.id, 'roundNumber', r.round_number, 'gameType', g.game_type, 'net', g.net, 'birdiesDouble', g.birdies_double,
      'teams', to_jsonb(g.teams), 'started', g.started, 'mine', g.created_by = p_profile, 'config', g.config,
      'players', (select jsonb_agg(jsonb_build_object('profileId', pid,
          'displayName', coalesce((select m.display_name from golf_trip_members m where m.golf_trip_id = p_trip and m.profile_id = pid), 'Player')) order by ord)
        from unnest(g.player_profile_ids) with ordinality as u(pid, ord)),
      'picks', coalesce((select jsonb_object_agg(k.hole::text, k.pick) from golf_trip_game_picks k where k.game_id = g.id), '{}'::jsonb),
      'pars', to_jsonb(r) -> 'momentum_pars') order by g.created_at)
    from golf_trip_games g join golf_trip_rounds r on r.id = g.golf_trip_round_id
    where g.golf_trip_id = p_trip and p_profile = any(g.player_profile_ids)), '[]'::jsonb);
end;
$$;

create or replace function public.create_trip_game(p_profile uuid, p_trip uuid, p_round_number integer, p_game jsonb, p_request uuid)
returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_round golf_trip_rounds;
  v_type text := p_game ->> 'gameType';
  v_config jsonb := case when jsonb_typeof(p_game -> 'config') = 'object' then p_game -> 'config' end;
  v_players uuid[];
  v_teams smallint[];
  v_group uuid;
begin
  if golf_trip_member_id(p_profile, p_trip) is null then raise exception 'You''re not on this trip.'; end if;
  if exists (select 1 from golf_trip_games where created_by = p_profile and client_request_id = p_request) then return get_trip_games(p_profile, p_trip); end if;
  select * into v_round from golf_trip_rounds where golf_trip_id = p_trip and round_number = p_round_number;
  if v_round.id is null then raise exception 'That round isn''t on this trip.'; end if;
  if v_type is null or not (v_type = any(array['stroke', 'stableford', 'match', 'nassau', 'bestball', 'skins', 'wolf', 'vegas', 'daytona', 'bbb', 'nines', 'sixes', 'snake', 'scramble', 'shamble', 'alternate', 'chapman'])) then
    raise exception 'Pick a game.';
  end if;
  if v_config is not null and octet_length(v_config::text) > 4000 then raise exception 'That game couldn''t be saved.'; end if;
  begin
    select array_agg(value::uuid order by ord) into v_players from jsonb_array_elements_text(p_game -> 'players') with ordinality as e(value, ord);
  exception when others then raise exception 'Those players aren''t on this trip.';
  end;
  if v_players is null or (select count(distinct x) from unnest(v_players) x) <> array_length(v_players, 1) then raise exception 'Pick each player once.'; end if;
  if not (array_length(v_players, 1) = any(trip_game_sizes(v_type))) then raise exception 'That game doesn''t fit % players.', array_length(v_players, 1); end if;
  if not (p_profile = any(v_players)) then raise exception 'You have to be in a game you start.'; end if;
  if exists (select 1 from scoring_groups where golf_trip_round_id = v_round.id) then
    select gp.group_id into v_group from scoring_group_players gp join scoring_groups g on g.id = gp.group_id
      where g.golf_trip_round_id = v_round.id and gp.profile_id = p_profile;
    if v_group is null or exists (select 1 from unnest(v_players) x where not exists (select 1 from scoring_group_players where group_id = v_group and profile_id = x)) then
      raise exception 'Games are only with players in your group.';
    end if;
  elsif exists (select 1 from unnest(v_players) x where not exists (
      select 1 from golf_trip_members m where m.golf_trip_id = p_trip and m.profile_id = x and m.invitation_status = 'accepted')) then
    raise exception 'Those players aren''t on this trip.';
  end if;
  if exists (select 1 from golf_trip_games g where g.golf_trip_round_id = v_round.id and g.game_type = v_type
      and (select array_agg(x order by x) from unnest(g.player_profile_ids) x) = (select array_agg(x order by x) from unnest(v_players) x)) then
    return get_trip_games(p_profile, p_trip);
  end if;
  if trip_game_has_teams(v_type) then
    select array_agg(value::smallint order by ord) into v_teams from jsonb_array_elements_text(coalesce(p_game -> 'teams', '[]'::jsonb)) with ordinality as e(value, ord);
    if v_teams is null then v_teams := (select array_agg((case when ord <= array_length(v_players, 1) / 2 then 0 else 1 end)::smallint order by ord) from generate_series(1, array_length(v_players, 1)) as ord); end if;
    if array_length(v_teams, 1) <> array_length(v_players, 1) or not (v_teams <@ array[0, 1]::smallint[]) then raise exception 'Put each player on a team.'; end if;
  end if;
  insert into golf_trip_games (golf_trip_id, golf_trip_round_id, game_type, net, birdies_double, teams, player_profile_ids, started, created_by, client_request_id, config)
  values (p_trip, v_round.id, v_type, coalesce((p_game ->> 'net')::boolean, false), coalesce((p_game ->> 'birdiesDouble')::boolean, false), v_teams, v_players,
    -- Set up in the options panel (config) = ready to play; older phones: games with nothing to pick start right away.
    v_config is not null or not trip_game_has_teams(v_type) or v_type = 'vegas', p_profile, p_request, v_config);
  return get_trip_games(p_profile, p_trip);
end;
$$;

create or replace function public.update_trip_game(p_profile uuid, p_game uuid, p_patch jsonb)
returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_game golf_trip_games;
  v_teams smallint[];
  v_players uuid[];
begin
  select * into v_game from golf_trip_games where id = p_game for update;
  if v_game.id is null or not (p_profile = any(v_game.player_profile_ids)) then raise exception 'Game not found.'; end if;
  -- A new playing order (Wolf): the same players, before any hole has a pick (picks point at players by position).
  if p_patch ? 'players' then
    begin
      select array_agg(value::uuid order by ord) into v_players from jsonb_array_elements_text(p_patch -> 'players') with ordinality as e(value, ord);
    exception when others then raise exception 'Those players aren''t in this game.';
    end;
    if v_players is null or array_length(v_players, 1) <> array_length(v_game.player_profile_ids, 1)
      or (select array_agg(x order by x) from unnest(v_players) x) <> (select array_agg(x order by x) from unnest(v_game.player_profile_ids) x) then
      raise exception 'Those players aren''t in this game.';
    end if;
    if v_players <> v_game.player_profile_ids and exists (select 1 from golf_trip_game_picks where game_id = p_game) then
      raise exception 'The order is set once a hole has a pick.';
    end if;
    update golf_trip_games set player_profile_ids = v_players, updated_at = now() where id = p_game;
  end if;
  if p_patch ? 'teams' then
    if not trip_game_has_teams(v_game.game_type) then raise exception 'This game has no teams.'; end if;
    select array_agg(value::smallint order by ord) into v_teams from jsonb_array_elements_text(p_patch -> 'teams') with ordinality as e(value, ord);
    if v_teams is null or array_length(v_teams, 1) <> array_length(v_game.player_profile_ids, 1) or not (v_teams <@ array[0, 1]::smallint[]) then
      raise exception 'Put each player on a team.';
    end if;
    -- Older phones (no config): both teams need someone. Scramble / Shamble as one team (config) is all 0.
    if not (p_patch ? 'config') and v_game.config is null and (not (0 = any(v_teams)) or not (1 = any(v_teams))) then
      raise exception 'Put at least one player on each team.';
    end if;
    update golf_trip_games set teams = v_teams, updated_at = now() where id = p_game;
  end if;
  if p_patch ? 'config' then
    if jsonb_typeof(p_patch -> 'config') <> 'object' or octet_length((p_patch -> 'config')::text) > 4000 then raise exception 'That game couldn''t be saved.'; end if;
    update golf_trip_games set config = p_patch -> 'config',
      net = coalesce((p_patch -> 'config' ->> 'net')::boolean, net), birdies_double = coalesce((p_patch -> 'config' ->> 'birdiesDouble')::boolean, birdies_double),
      started = true, updated_at = now() where id = p_game;
  end if;
  if coalesce((p_patch ->> 'started')::boolean, false) then
    update golf_trip_games set started = true, updated_at = now() where id = p_game;
  end if;
  return get_trip_games(p_profile, v_game.golf_trip_id);
end;
$$;

revoke all on function public.get_trip_games(uuid, uuid) from public, anon, authenticated;
revoke all on function public.create_trip_game(uuid, uuid, integer, jsonb, uuid) from public, anon, authenticated;
revoke all on function public.update_trip_game(uuid, uuid, jsonb) from public, anon, authenticated;
grant execute on function public.get_trip_games(uuid, uuid) to service_role;
grant execute on function public.create_trip_game(uuid, uuid, integer, jsonb, uuid) to service_role;
grant execute on function public.update_trip_game(uuid, uuid, jsonb) to service_role;

commit;

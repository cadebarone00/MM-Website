-- League offline score operations: versioned compare-and-set and idempotent retries.
-- Apply after leagues.sql. This does not enable the phone queue; it is a server foundation only.
begin;
create table if not exists public.league_score_versions (
  league_id uuid not null, profile_id uuid not null, hole integer not null check (hole between 1 and 18),
  version bigint not null default 0 check (version >= 0),
  primary key (league_id, profile_id, hole),
  foreign key (league_id, profile_id) references public.league_players(league_id, profile_id) on delete cascade
);
create table if not exists public.league_score_operations (
  league_id uuid not null references public.leagues(id) on delete cascade,
  operation_id uuid not null, actor_id uuid not null references public.profiles(id) on delete cascade,
  player_id uuid not null references public.profiles(id) on delete cascade, hole integer not null, base_version bigint not null, strokes integer,
  result_version bigint not null, primary key (league_id, operation_id)
);
alter table public.league_score_versions enable row level security;
alter table public.league_score_operations enable row level security;
revoke all on public.league_score_versions, public.league_score_operations from public, anon, authenticated;
insert into public.league_score_versions (league_id, profile_id, hole, version)
  select league_id, profile_id, hole, 1 from public.league_holes on conflict do nothing;

-- Also versions writes from older app/server code; the group row serializes with group submission.
create or replace function public.version_league_score() returns trigger language plpgsql security definer set search_path = public as $$
declare v_league uuid := coalesce(new.league_id, old.league_id); v_player uuid := coalesce(new.profile_id, old.profile_id);
  v_hole integer := coalesce(new.hole, old.hole); v_submitted timestamptz;
begin
  if tg_op = 'DELETE' and pg_trigger_depth() > 1 then return old; end if;
  select submitted_at into v_submitted from league_groups where league_id = v_league and v_player = any(players) for update;
  if v_submitted is not null then raise exception 'This group''s card has been submitted.' using errcode = '22023'; end if;
  if tg_op = 'DELETE' then
    update league_score_versions set version = version + 1 where league_id = v_league and profile_id = v_player and hole = v_hole;
    return old;
  end if;
  insert into league_score_versions (league_id, profile_id, hole, version) values (v_league, v_player, v_hole, 1)
    on conflict (league_id, profile_id, hole) do update set version = league_score_versions.version + 1;
  return new;
end $$;
drop trigger if exists league_score_version on public.league_holes;
create trigger league_score_version before insert or update or delete on public.league_holes for each row execute function public.version_league_score();

create or replace function public.apply_league_score_operation(p_actor uuid, p_league uuid, p_player uuid, p_hole integer, p_strokes integer, p_base bigint, p_op uuid)
returns jsonb language plpgsql security definer set search_path = public as $$
declare v_version bigint; v_saved integer; v_prior public.league_score_operations;
begin
  if p_op is null or p_base is null or p_base < 0 or p_hole not between 1 and 18 or (p_strokes is not null and p_strokes not between 1 and 20) then raise exception 'Invalid score operation.' using errcode = '22023'; end if;
  -- Lock the group before checking authorization so a submission cannot pass concurrently.
  perform 1 from league_groups where league_id = p_league and p_player = any(players) for update;
  if not league_is_member(p_actor, p_league) then raise exception 'You are not in this league.' using errcode = '42501'; end if;
  select * into v_prior from league_score_operations where league_id = p_league and operation_id = p_op;
  if found then
    if (v_prior.actor_id, v_prior.player_id, v_prior.hole, v_prior.base_version, v_prior.strokes) is distinct from (p_actor, p_player, p_hole, p_base, p_strokes) then raise exception 'Operation id already used for different data.' using errcode = '22023'; end if;
    return jsonb_build_object('status', 'duplicate', 'version', v_prior.result_version);
  end if;
  perform league_check_scorer(p_actor, p_league, p_player);
  insert into league_score_versions (league_id, profile_id, hole) values (p_league, p_player, p_hole) on conflict do nothing;
  select version into v_version from league_score_versions where league_id = p_league and profile_id = p_player and hole = p_hole for update;
  select strokes into v_saved from league_holes where league_id = p_league and profile_id = p_player and hole = p_hole;
  if v_version <> p_base then return jsonb_build_object('status', 'conflict', 'version', v_version, 'strokes', v_saved); end if;
  perform set_league_strokes(p_actor, p_league, p_player, p_hole, p_strokes);
  select version into v_version from league_score_versions where league_id = p_league and profile_id = p_player and hole = p_hole;
  insert into league_score_operations (league_id, operation_id, actor_id, player_id, hole, base_version, strokes, result_version) values (p_league, p_op, p_actor, p_player, p_hole, p_base, p_strokes, v_version);
  return jsonb_build_object('status', 'applied', 'version', v_version);
end $$;
-- Lock the group before checking completeness, so a concurrent score edit cannot race submission.
create or replace function public.submit_league_group(p_profile uuid, p_league uuid, p_group integer)
returns void language plpgsql security definer set search_path = public as $$
declare v_players uuid[];
begin
  select players into v_players from league_groups where league_id = p_league and number = p_group for update;
  if v_players is null then raise exception 'That group isn''t in this league.' using errcode = '22023'; end if;
  perform league_check_scorer(p_profile, p_league, v_players[1]);
  if exists (select 1 from unnest(v_players) x where (select count(*) from league_holes h where h.league_id = p_league and h.profile_id = x) < 18) then
    raise exception 'Enter a score on every hole for everyone in the group first.' using errcode = '22023';
  end if;
  update league_groups set submitted_at = now() where league_id = p_league and number = p_group;
end $$;

-- Members can read versions for reconciliation, including holes whose score was cleared.
create or replace function public.get_league_score_versions(p_actor uuid, p_league uuid)
returns jsonb language plpgsql stable security definer set search_path = public as $$
begin
  if not league_is_member(p_actor, p_league) then raise exception 'You are not in this league.' using errcode = '42501'; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('player', v.profile_id, 'hole', v.hole, 'version', v.version, 'strokes', h.strokes))
    from league_score_versions v left join league_holes h on (h.league_id, h.profile_id, h.hole) = (v.league_id, v.profile_id, v.hole)
    where v.league_id = p_league), '[]'::jsonb);
end $$;
revoke all on function public.get_league_score_versions(uuid, uuid) from public, anon, authenticated;
grant execute on function public.get_league_score_versions(uuid, uuid) to service_role;
revoke all on function public.version_league_score() from public, anon, authenticated;
revoke all on function public.apply_league_score_operation(uuid, uuid, uuid, integer, integer, bigint, uuid) from public, anon, authenticated;
grant execute on function public.apply_league_score_operation(uuid, uuid, uuid, integer, integer, bigint, uuid) to service_role;
commit;

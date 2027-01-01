-- supabase/tournament_scorekeeper.sql
-- Scorekeeper in Tourneys (owner 2026-12-30, docs/architecture/scoring-modes.md; spec
-- docs/superpowers/specs/2026-12-30-scoring-part-5c-scorekeeper-and-accept-design.md, build 2).
--
-- What it does, in one sentence: a Tourney round can be set to Scorekeeper, where one player of each tee sheet group
-- enters everyone's scores and submits the round for the whole group, and every card goes straight to its player's profile.
--
-- * code_tournament_rounds.scoring_mode: 'scorekeeper' | 'individual' | 'attesting'. Empty = read from the old switch
--   (attestation_required: true = attesting, false = individual), so every existing round and older app build behaves
--   as before. Setting a mode keeps the old switch in step (only 'attesting' turns it on).
-- * set_code_tournament_scoring_mode: the organizer picks the mode, until scoring starts in that round.
-- * get_code_tournament_scoring_modes: a member reads each round's mode and picked scorekeepers.
-- * code_tournament_rounds.scorekeepers + set_code_tournament_scorekeepers: by default the FIRST player of a tee sheet
--   group keeps its card; the organizer can hand it to another player of the group at any time (a phone died).
-- * set_code_tournament_strokes_for: the scorekeeper writes a hole for a player of their group (their own card too).
--   The app's server works out who the group's scorekeeper is (the first player of the tee sheet group, the same way it
--   works out who attests whom) and only calls this for that person.
-- * submit_code_tournament_group: the scorekeeper submits every card in the group at once; each needs a score on every
--   hole. The existing trigger then publishes each card to its player's profile.
-- * In a Scorekeeper round nothing else can write a score or a card: a guard refuses any write that doesn't come
--   through the two functions above, so an older app build can't score its own card on the side.
--
-- NOT changed: set_code_tournament_strokes, submit_code_tournament_card, the attest functions, get_code_tournament. A
-- round in Individual or Attesting mode runs exactly what it ran before this file.
--
-- Run AFTER tournament_attestation_setting.sql (and tournament_score_locks.sql, tournament_field_lock.sql).
-- Adds only. Safe to run more than once. Until it is run, the app offers only the attesting On / Off switch.

begin;

alter table public.code_tournament_rounds add column if not exists scoring_mode text;
-- Players the organizer picked to keep their group's card in place of its first player (profile ids). A group's
-- scorekeeper is the first of its players in this list, else the first player of the group. It can change during play
-- (a phone died): scores already saved stay.
alter table public.code_tournament_rounds add column if not exists scorekeepers jsonb not null default '[]'::jsonb;
alter table public.code_tournament_rounds drop constraint if exists code_tournament_rounds_scoring_mode_check;
alter table public.code_tournament_rounds add constraint code_tournament_rounds_scoring_mode_check
  check (scoring_mode is null or scoring_mode in ('scorekeeper', 'individual', 'attesting'));

-- A round's scoring mode. The old attesting switch stays the truth for attesting (on = Attesting, whatever else is
-- saved), so an older app build that flips only that switch can never leave the two out of step. With it off, the round
-- is Scorekeeper when that was picked, else Individual.
create or replace function public.code_tournament_round_mode(p_tournament uuid, p_round integer) returns text
language sql stable security definer set search_path = public as $$
  select case when r.attestation_required then 'attesting' when r.scoring_mode = 'scorekeeper' then 'scorekeeper' else 'individual' end
    from code_tournament_rounds r where r.tournament_id = p_tournament and r.number = p_round;
$$;
revoke all on function public.code_tournament_round_mode(uuid, integer) from public, anon, authenticated;
grant execute on function public.code_tournament_round_mode(uuid, integer) to service_role;

-- The old attesting switch flipped on its own (an older app build, which knows nothing of scoring_mode) forgets the
-- saved pick, so the round is exactly what that switch says. set_code_tournament_scoring_mode changes both at once.
create or replace function public.code_tournament_mode_follows_switch() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.attestation_required is distinct from old.attestation_required and new.scoring_mode is not distinct from old.scoring_mode then
    new.scoring_mode := null;
  end if;
  return new;
end $$;
revoke all on function public.code_tournament_mode_follows_switch() from public, anon, authenticated;
drop trigger if exists tournament_scoring_mode_follows_switch on public.code_tournament_rounds;
create trigger tournament_scoring_mode_follows_switch before update of attestation_required on public.code_tournament_rounds
  for each row execute function public.code_tournament_mode_follows_switch();

-- The organizer hands a group's card to another of its players: p_keepers = every player picked to keep a card in place
-- of their group's first player (profile ids, at most 50). Any time while the tournament is live.
create or replace function public.set_code_tournament_scorekeepers(p_organizer uuid, p_tournament uuid, p_round integer, p_keepers jsonb)
returns jsonb language plpgsql security definer set search_path = public as $$
declare v_organizer uuid; v_status text;
begin
  select organizer, status into v_organizer, v_status from code_tournaments where id = p_tournament for update;
  if not found or v_organizer is distinct from p_organizer then
    raise exception 'Only the organizer can pick a scorekeeper.' using errcode = '42501';
  end if;
  if v_status <> 'live' then raise exception 'This tournament has ended.' using errcode = '22023'; end if;
  if p_keepers is null or jsonb_typeof(p_keepers) <> 'array' or jsonb_array_length(p_keepers) > 50
     or exists (select 1 from jsonb_array_elements(p_keepers) k where jsonb_typeof(k) <> 'string'
       or not exists (select 1 from code_tournament_players p where p.tournament_id = p_tournament and p.profile_id::text = k #>> '{}')) then
    raise exception 'The scorekeeper has to be a player in this tournament.' using errcode = '22023';
  end if;
  update code_tournament_rounds set scorekeepers = p_keepers where tournament_id = p_tournament and number = p_round;
  if not found then raise exception 'Round not found.' using errcode = '22023'; end if;
  return p_keepers;
end $$;
revoke all on function public.set_code_tournament_scorekeepers(uuid, uuid, integer, jsonb) from public, anon, authenticated;
grant execute on function public.set_code_tournament_scorekeepers(uuid, uuid, integer, jsonb) to service_role;

-- The organizer picks a round's mode, until scoring starts in it. The old switch is kept in step.
create or replace function public.set_code_tournament_scoring_mode(p_organizer uuid, p_tournament uuid, p_round integer, p_mode text)
returns text language plpgsql security definer set search_path = public as $$
declare v_organizer uuid; v_status text; v_started timestamptz;
begin
  if p_mode is null or p_mode not in ('scorekeeper', 'individual', 'attesting') then
    raise exception 'Choose Scorekeeper, Individual or Attesting.' using errcode = '22023';
  end if;
  select organizer, status into v_organizer, v_status from code_tournaments where id = p_tournament for update;
  if not found or v_organizer is distinct from p_organizer then
    raise exception 'Only the organizer can change how a round is scored.' using errcode = '42501';
  end if;
  if v_status <> 'live' then raise exception 'This tournament has ended.' using errcode = '22023'; end if;
  perform 1 from code_tournament_rounds where tournament_id = p_tournament order by number for update;
  select scoring_started_at into v_started from code_tournament_rounds where tournament_id = p_tournament and number = p_round;
  if not found then raise exception 'Round not found.' using errcode = '22023'; end if;
  if v_started is not null then raise exception 'How a round is scored cannot change after scoring starts.' using errcode = '22023'; end if;
  update code_tournament_rounds set scoring_mode = p_mode, attestation_required = (p_mode = 'attesting') where tournament_id = p_tournament and number = p_round;
  return p_mode;
end $$;
revoke all on function public.set_code_tournament_scoring_mode(uuid, uuid, integer, text) from public, anon, authenticated;
grant execute on function public.set_code_tournament_scoring_mode(uuid, uuid, integer, text) to service_role;

-- A member reads how every round is scored: { "<round number>": { "mode": "<mode>", "scorekeepers": [profile ids] } }.
-- Null when not in the tournament.
create or replace function public.get_code_tournament_scoring_modes(p_profile uuid, p_tournament uuid)
returns jsonb language plpgsql stable security definer set search_path = public as $$
begin
  if not code_tournament_is_member(p_profile, p_tournament) then return null; end if;
  return coalesce((select jsonb_object_agg(r.number::text, jsonb_build_object('mode', code_tournament_round_mode(p_tournament, r.number), 'scorekeepers', r.scorekeepers))
    from code_tournament_rounds r where r.tournament_id = p_tournament), '{}'::jsonb);
end $$;
revoke all on function public.get_code_tournament_scoring_modes(uuid, uuid) from public, anon, authenticated;
grant execute on function public.get_code_tournament_scoring_modes(uuid, uuid) to service_role;

-- In a Scorekeeper round, scores and cards only come through the scorekeeper functions below (they raise the flag).
create or replace function public.guard_code_tournament_scorekeeper() returns trigger
language plpgsql security definer set search_path = public as $$
declare v_tournament uuid; v_round integer;
begin
  if tg_op = 'DELETE' then v_tournament := old.tournament_id; v_round := old.round; else v_tournament := new.tournament_id; v_round := new.round; end if;
  -- Rows removed because the tournament, round or player is being removed are not score changes.
  if tg_op = 'DELETE' and pg_trigger_depth() > 1 then return old; end if;
  if code_tournament_round_mode(v_tournament, v_round) = 'scorekeeper' and coalesce(current_setting('balata.scorekeeper', true), '') <> 'on' then
    raise exception 'Your group''s scorekeeper keeps this card.' using errcode = '42501';
  end if;
  if tg_op = 'DELETE' then return old; end if;
  return new;
end $$;
revoke all on function public.guard_code_tournament_scorekeeper() from public, anon, authenticated;
drop trigger if exists tournament_scorekeeper_holes_guard on public.code_tournament_holes;
create trigger tournament_scorekeeper_holes_guard before insert or update or delete on public.code_tournament_holes
  for each row execute function public.guard_code_tournament_scorekeeper();
drop trigger if exists tournament_scorekeeper_cards_guard on public.code_tournament_cards;
create trigger tournament_scorekeeper_cards_guard before insert on public.code_tournament_cards
  for each row execute function public.guard_code_tournament_scorekeeper();

-- The scorekeeper writes one hole for a player of their group (null clears it). p_player may be the scorekeeper.
create or replace function public.set_code_tournament_strokes_for(p_keeper uuid, p_tournament uuid, p_round integer, p_player uuid, p_hole integer, p_strokes integer)
returns void language plpgsql security definer set search_path = public as $$
declare v_holes integer;
begin
  if not exists (select 1 from code_tournaments where id = p_tournament and status = 'live') then raise exception 'This tournament has ended.' using errcode = '22023'; end if;
  if not exists (select 1 from code_tournament_players where tournament_id = p_tournament and profile_id = p_keeper)
     or not exists (select 1 from code_tournament_players where tournament_id = p_tournament and profile_id = p_player) then
    raise exception 'You''re not playing in this tournament.' using errcode = '42501';
  end if;
  select jsonb_array_length(setup #> '{course,par}') into v_holes from code_tournament_rounds where tournament_id = p_tournament and number = p_round;
  if v_holes is null then raise exception 'That round isn''t in this tournament.' using errcode = '22023'; end if;
  if code_tournament_round_mode(p_tournament, p_round) is distinct from 'scorekeeper' then
    raise exception 'This isn''t a Scorekeeper round.' using errcode = '22023';
  end if;
  if p_hole not between 1 and v_holes then raise exception 'That hole isn''t on this round''s card.' using errcode = '22023'; end if;
  if p_strokes is not null and p_strokes not between 1 and 20 then raise exception 'Strokes must be 1 to 20.' using errcode = '22023'; end if;
  if exists (select 1 from code_tournament_cards where tournament_id = p_tournament and round = p_round and profile_id = p_player) then
    raise exception 'That card has already been submitted.' using errcode = '22023';
  end if;
  perform set_config('balata.scorekeeper', 'on', true);
  if p_strokes is null then
    delete from code_tournament_holes where tournament_id = p_tournament and round = p_round and profile_id = p_player and hole = p_hole;
  else
    insert into code_tournament_holes (tournament_id, round, profile_id, hole, strokes) values (p_tournament, p_round, p_player, p_hole, p_strokes)
    on conflict (tournament_id, round, profile_id, hole) do update set strokes = excluded.strokes, updated_at = now();
  end if;
  perform set_config('balata.scorekeeper', 'off', true);
end $$;
revoke all on function public.set_code_tournament_strokes_for(uuid, uuid, integer, uuid, integer, integer) from public, anon, authenticated;
grant execute on function public.set_code_tournament_strokes_for(uuid, uuid, integer, uuid, integer, integer) to service_role;

-- The scorekeeper submits every card in their group (p_players = the whole group, the scorekeeper included).
-- Answers { status: 'submitted', players } | { status: 'rejected', reason: 'incomplete', missing: [{ profileId, holes }] }.
create or replace function public.submit_code_tournament_group(p_keeper uuid, p_tournament uuid, p_round integer, p_players uuid[])
returns jsonb language plpgsql security definer set search_path = public as $$
declare v_holes integer; v_missing jsonb; v_count integer := 0; v_player uuid;
begin
  -- The same lock as every other tournament score write.
  perform 1 from code_tournaments where id = p_tournament for update;
  if not exists (select 1 from code_tournaments where id = p_tournament and status = 'live') then raise exception 'This tournament has ended.' using errcode = '22023'; end if;
  -- Up to 50: with a saved tee sheet, everyone not placed on it lands in one last group of any size.
  if p_players is null or cardinality(p_players) not between 1 and 50 or not (p_keeper = any (p_players)) then
    raise exception 'Check the group.' using errcode = '22023';
  end if;
  if exists (select 1 from unnest(p_players) id where not exists (select 1 from code_tournament_players where tournament_id = p_tournament and profile_id = id)) then
    raise exception 'A player in that group is no longer in the tournament. Refresh your card.' using errcode = '22023';
  end if;
  select jsonb_array_length(setup #> '{course,par}') into v_holes from code_tournament_rounds where tournament_id = p_tournament and number = p_round;
  if v_holes is null then raise exception 'That round isn''t in this tournament.' using errcode = '22023'; end if;
  if code_tournament_round_mode(p_tournament, p_round) is distinct from 'scorekeeper' then
    raise exception 'This isn''t a Scorekeeper round.' using errcode = '22023';
  end if;

  select jsonb_agg(jsonb_build_object('profileId', m.id, 'holes', to_jsonb(m.holes))) into v_missing from (
    select id, array_agg(h order by h) as holes from unnest(p_players) id cross join generate_series(1, v_holes) h
      where not exists (select 1 from code_tournament_cards c where c.tournament_id = p_tournament and c.round = p_round and c.profile_id = id)
        and not exists (select 1 from code_tournament_holes s where s.tournament_id = p_tournament and s.round = p_round and s.profile_id = id and s.hole = h)
      group by id) m;
  if v_missing is not null then return jsonb_build_object('status', 'rejected', 'reason', 'incomplete', 'missing', v_missing); end if;

  perform set_config('balata.scorekeeper', 'on', true);
  foreach v_player in array p_players loop
    insert into code_tournament_cards (tournament_id, round, profile_id) values (p_tournament, p_round, v_player) on conflict do nothing;
    v_count := v_count + 1;
  end loop;
  perform set_config('balata.scorekeeper', 'off', true);
  return jsonb_build_object('status', 'submitted', 'players', v_count);
end $$;
revoke all on function public.submit_code_tournament_group(uuid, uuid, integer, uuid[]) from public, anon, authenticated;
grant execute on function public.submit_code_tournament_group(uuid, uuid, integer, uuid[]) to service_role;

commit;

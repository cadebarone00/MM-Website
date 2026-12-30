-- supabase/scored_round_appeals.sql
-- Appeal a scorekeeper's round (owner 2026-12-30, docs/architecture/scoring-modes.md; spec
-- docs/superpowers/specs/2026-12-30-scoring-part-5c-scorekeeper-and-accept-design.md, build 3).
--
-- What it does, in one sentence: a League or Tourney round a scorekeeper submitted for me can be appealed the way an
-- imported trip's round already can: I send the correct score, the scorekeeper Accepts or Declines, and the round
-- doesn't count while the appeal is open (I can also take my appeal back).
--
-- Which rounds, and why only these two:
--   * League and Tourney rounds a scorekeeper submitted: the player has no other way to fix their saved round.
--   * NOT Play rounds: a player can already change the strokes on their own saved Play round (player_round_owner_edits.sql).
--   * NOT trip rounds: a trip has Corrections (the player asks, the organizer approves, the scorekeeper fixes it and
--     the trip's result changes with it). A trip card is also saved again whenever it is corrected, which would undo
--     an appeal's change.
--
-- * player_round_scorers: who scored a saved round when it wasn't its own player. Filled when the scorekeeper submits:
--   leagues by a trigger here; Tourneys by the app's server (mark_player_round_scorer_by_key).
-- * imported_round_appeals also holds these appeals now: no trip (golf_trip_id / member_id empty), the event's name,
--   and what the round was before the appeal (did it count, its differential, why not), so Decline puts it back exactly.
-- * NEW scored_round_appeal_info / submit_scored_round_appeal: the Appeal button and Send for a scorekeeper's round.
--   The imported-trip functions (imported_round_appeal_info, submit_imported_round_appeal) are NOT changed.
-- * CHANGED, each the same function as in imported_round_appeals.sql with one part added, so imported trips behave
--   exactly as before: imported_round_appeal_apply (a scorekeeper's round goes back to counting as it did),
--   decide_imported_round_appeal (whoever the appeal was sent to answers; the event's name when there is no trip),
--   dm_invite_card (the chat card shows an appeal that has no trip).
-- * Accepting changes the player's own round only. The event's result (a league's standings, a trip match, a Tourney
--   board) stays as the scorekeeper submitted it, exactly as an imported trip's saved match results do.
--
-- Run AFTER imported_round_appeals.sql (and leagues.sql, rounds_everywhere.sql). If imported_round_appeals.sql or
-- direct_messages.sql is ever run again, run this file again after it. Safe to run more than once. Until it is run,
-- the Appeal button simply doesn't show on a scorekeeper's round.

begin;

create table if not exists public.player_round_scorers (
  player_round_id uuid primary key references public.player_rounds(id) on delete cascade,
  scorer_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.player_round_scorers enable row level security;
revoke all on public.player_round_scorers from anon, authenticated;

alter table public.imported_round_appeals alter column golf_trip_id drop not null;
alter table public.imported_round_appeals alter column member_id drop not null;
alter table public.imported_round_appeals add column if not exists event_name text;
alter table public.imported_round_appeals add column if not exists was_counted boolean;
alter table public.imported_round_appeals add column if not exists was_differential numeric;
alter table public.imported_round_appeals add column if not exists was_reason text;

-- Someone else scored this saved round: remember who. False when the scorer is the round's own player (nothing to mark).
create or replace function public.mark_player_round_scorer(p_round uuid, p_scorer uuid) returns boolean
language plpgsql security definer set search_path = public as $$
begin
  insert into player_round_scorers (player_round_id, scorer_id)
    select r.id, p_scorer from player_rounds r where r.id = p_round and r.profile_id <> p_scorer
    on conflict (player_round_id) do update set scorer_id = excluded.scorer_id;
  return found;
end $$;
revoke all on function public.mark_player_round_scorer(uuid, uuid) from public, anon, authenticated;
grant execute on function public.mark_player_round_scorer(uuid, uuid) to service_role;

-- The same, finding the round by whose it is and where it came from ('tourney', 'tourney:<id>:<round>'; 'league', 'league:<id>').
create or replace function public.mark_player_round_scorer_by_key(p_profile uuid, p_source text, p_source_key text, p_scorer uuid) returns boolean
language plpgsql security definer set search_path = public as $$
begin
  insert into player_round_scorers (player_round_id, scorer_id)
    select r.id, p_scorer from player_rounds r where r.profile_id = p_profile and r.source = p_source and r.source_key = p_source_key and r.profile_id <> p_scorer
    on conflict (player_round_id) do update set scorer_id = excluded.scorer_id;
  return found;
end $$;
revoke all on function public.mark_player_round_scorer_by_key(uuid, text, text, uuid) from public, anon, authenticated;
grant execute on function public.mark_player_round_scorer_by_key(uuid, text, text, uuid) to service_role;

-- Leagues: when the scorer submits the group card, each other player's saved round remembers the scorer. Runs after
-- league_groups_to_profile (triggers on one table fire in name order), which is what saves those rounds.
create or replace function public.league_group_mark_scorer() returns trigger
language plpgsql security definer set search_path = public as $$
declare v_player uuid;
begin
  if old.submitted_at is null and new.submitted_at is not null and new.scorer is not null then
    foreach v_player in array new.players loop
      perform mark_player_round_scorer_by_key(v_player, 'league', 'league:' || new.league_id, new.scorer);
    end loop;
  end if;
  return new;
end $$;
revoke all on function public.league_group_mark_scorer() from public, anon, authenticated;
-- Only where leagues are installed (leagues.sql).
do $$ begin
  if to_regclass('public.league_groups') is not null then
    drop trigger if exists league_groups_to_profile_scorer on public.league_groups;
    create trigger league_groups_to_profile_scorer after update of submitted_at on public.league_groups
      for each row execute function public.league_group_mark_scorer();
  end if;
end $$;

-- Who scored this saved round for its player (the mark above), or null: they scored it themselves, or it is a kind of
-- round that isn't appealed this way (a Play round: the player edits their own; a trip round: Corrections).
create or replace function public.player_round_scorer(p_round uuid) returns uuid
language plpgsql stable security definer set search_path = public as $$
declare r player_rounds%rowtype; v_scorer uuid;
begin
  select * into r from player_rounds where id = p_round;
  if r.id is null or r.source not in ('league', 'tourney') or r.golf_trip_id is not null then return null; end if;
  select scorer_id into v_scorer from player_round_scorers where player_round_id = p_round;
  if v_scorer is not null and v_scorer <> r.profile_id then return v_scorer; end if;
  return null;
end $$;
revoke all on function public.player_round_scorer(uuid) from public, anon, authenticated;
grant execute on function public.player_round_scorer(uuid) to service_role;

-- What the round's Appeal button needs for a round a scorekeeper submitted (my own round only; else null). The same
-- shape as imported_round_appeal_info, with kind 'scored', no trip, and who answers.
create or replace function public.scored_round_appeal_info(p_profile uuid, p_round uuid)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare r player_rounds%rowtype; v_scorer uuid; v_number integer; v_last imported_round_appeals%rowtype;
begin
  select * into r from player_rounds where id = p_round and profile_id = p_profile;
  if r.id is null then return null; end if;
  -- An imported trip's round keeps its own Appeal (to the importer).
  if r.golf_trip_id is not null and exists (select 1 from golf_trips t where t.id = r.golf_trip_id and t.imported) then return null; end if;
  v_scorer := player_round_scorer(p_round);
  if v_scorer is null then return null; end if;
  select round_number into v_number from golf_trip_rounds where id = r.golf_trip_round_id;
  select * into v_last from imported_round_appeals where player_round_id = p_round order by created_at desc limit 1;
  return jsonb_build_object('kind', 'scored', 'tripId', null, 'tripName', coalesce(nullif(r.source_label, ''), r.course_name), 'roundNumber', coalesce(v_number, 1),
    'course', r.course_name, 'date', r.date_played, 'total', r.total, 'holesPlayed', r.holes_played, 'isImporter', false,
    'answererName', coalesce((select display_name from profiles where id = v_scorer), 'The scorekeeper'),
    'holes', case when jsonb_array_length(r.holes) = 0 then null else (select jsonb_agg(h->'strokes' order by (h->>'number')::integer) from jsonb_array_elements(r.holes) h) end,
    'appeal', case when v_last.id is null then null else jsonb_build_object('status', v_last.status, 'importedTotal', v_last.imported_total, 'requestedTotal', v_last.requested_total) end);
end $$;
revoke all on function public.scored_round_appeal_info(uuid, uuid) from public, anon, authenticated;
grant execute on function public.scored_round_appeal_info(uuid, uuid) to service_role;

-- I appeal a round a scorekeeper submitted for me: { appealId, importerId (the scorekeeper), applied: false }.
-- p_holes: the corrected strokes, hole by hole (rounds saved hole by hole); else p_total (total-only rounds).
create or replace function public.submit_scored_round_appeal(p_profile uuid, p_round uuid, p_total integer, p_holes jsonb)
returns jsonb language plpgsql security definer set search_path = public as $$
declare r player_rounds%rowtype; v_scorer uuid; v_number integer; v_total integer; v_appeal uuid; v_i integer;
begin
  select * into r from player_rounds where id = p_round and profile_id = p_profile for update;
  if r.id is null then raise exception 'That round isn''t one of yours.' using errcode = '42501'; end if;
  v_scorer := player_round_scorer(p_round);
  if v_scorer is null or (r.golf_trip_id is not null and exists (select 1 from golf_trips t where t.id = r.golf_trip_id and t.imported)) then
    raise exception 'This round can''t be appealed.' using errcode = '22023';
  end if;
  if exists (select 1 from imported_round_appeals where player_round_id = p_round and status = 'pending') then
    raise exception 'This round already has an appeal waiting.' using errcode = '22023';
  end if;
  select round_number into v_number from golf_trip_rounds where id = r.golf_trip_round_id;

  if jsonb_array_length(r.holes) > 0 then
    if p_holes is null or jsonb_typeof(p_holes) <> 'array' or jsonb_array_length(p_holes) <> r.holes_played then
      raise exception 'Enter a score for every hole.' using errcode = '22023';
    end if;
    v_total := 0;
    for v_i in 0 .. r.holes_played - 1 loop
      if jsonb_typeof(p_holes->v_i) <> 'number' or (p_holes->>v_i)::numeric not between 1 and 20 or (p_holes->>v_i)::numeric <> floor((p_holes->>v_i)::numeric) then
        raise exception 'Hole %: strokes must be 1 to 20.', v_i + 1 using errcode = '22023';
      end if;
      v_total := v_total + (p_holes->>v_i)::integer;
    end loop;
    if p_holes = (select jsonb_agg(h->'strokes' order by (h->>'number')::integer) from jsonb_array_elements(r.holes) h) then
      raise exception 'That''s the same score.' using errcode = '22023';
    end if;
  else
    p_holes := null;
    v_total := p_total;
    if v_total is null or v_total not between 18 and 200 then raise exception 'Enter a score from 18 to 200.' using errcode = '22023'; end if;
    if v_total = r.total then raise exception 'That''s the same score.' using errcode = '22023'; end if;
  end if;

  insert into imported_round_appeals (player_round_id, golf_trip_id, member_id, profile_id, importer_id, round_number, course_name, date_played,
    imported_total, requested_total, requested_holes, event_name, was_counted, was_differential, was_reason)
  values (p_round, null, null, p_profile, v_scorer, coalesce(v_number, 1), r.course_name, r.date_played, r.total, v_total, p_holes,
    coalesce(nullif(r.source_label, ''), r.course_name), r.counts_for_handicap, r.differential, r.not_counted_reason)
  returning id into v_appeal;

  update player_rounds set counts_for_handicap = false, differential = null, not_counted_reason = 'Under appeal' where id = p_round;
  perform dm_post_invite(p_profile, v_scorer, 'appeal', v_appeal);
  return jsonb_build_object('appealId', v_appeal, 'importerId', v_scorer, 'applied', false);
end $$;
revoke all on function public.submit_scored_round_appeal(uuid, uuid, integer, jsonb) from public, anon, authenticated;
grant execute on function public.submit_scored_round_appeal(uuid, uuid, integer, jsonb) to service_role;

-- I take my own waiting appeal back (the scorekeeper never answered, or I changed my mind): the round counts again
-- exactly as it did, and the card in the scorekeeper's messages shows it as declined. False when nothing was waiting.
create or replace function public.withdraw_scored_round_appeal(p_profile uuid, p_round uuid)
returns boolean language plpgsql security definer set search_path = public as $$
declare v_appeal uuid;
begin
  select a.id into v_appeal from imported_round_appeals a
    where a.player_round_id = p_round and a.profile_id = p_profile and a.status = 'pending' and a.golf_trip_id is null for update;
  if v_appeal is null then return false; end if;
  perform imported_round_appeal_apply(v_appeal, false);
  return true;
end $$;
revoke all on function public.withdraw_scored_round_appeal(uuid, uuid) from public, anon, authenticated;
grant execute on function public.withdraw_scored_round_appeal(uuid, uuid) to service_role;

-- imported_round_appeal_apply from imported_round_appeals.sql, unchanged for an imported trip; a scorekeeper's round
-- (no trip on the appeal) goes back to counting as it did. Keep the two in step.
create or replace function public.imported_round_appeal_apply(p_appeal uuid, p_accept boolean)
returns void language plpgsql security definer set search_path = public as $$
declare a imported_round_appeals%rowtype; v_results jsonb; v_scores jsonb := '[]'::jsonb; v_el jsonb; v_holes jsonb; v_i integer;
begin
  select * into a from imported_round_appeals where id = p_appeal for update;
  if a.id is null or a.status <> 'pending' then return; end if;
  update imported_round_appeals set status = case when p_accept then 'accepted' else 'declined' end, decided_at = now() where id = p_appeal;

  if p_accept then
    select results into v_results from golf_trip_imported_results where golf_trip_id = a.golf_trip_id for update;
    if v_results is not null then
      for v_el in select value from jsonb_array_elements(coalesce(v_results->'scores', '[]'::jsonb)) loop
        if v_el->>'player' = a.member_id::text and (v_el->>'round')::integer = a.round_number then
          if a.requested_holes is not null then
            v_holes := case when jsonb_typeof(v_el->'holes') = 'array' then v_el->'holes' else '[]'::jsonb end;
            for v_i in 0 .. jsonb_array_length(a.requested_holes) - 1 loop
              if v_i < jsonb_array_length(v_holes) then v_holes := jsonb_set(v_holes, array[v_i::text], a.requested_holes->v_i);
              else v_holes := v_holes || jsonb_build_array(a.requested_holes->v_i); end if;
            end loop;
            v_el := v_el || jsonb_build_object('holes', v_holes, 'total', a.requested_total);
          else
            v_el := v_el || jsonb_build_object('total', a.requested_total);
          end if;
        end if;
        v_scores := v_scores || jsonb_build_array(v_el);
      end loop;
      perform set_config('balata.applying_appeal', 'on', true);
      update golf_trip_imported_results set results = jsonb_set(results, '{scores}', v_scores) where golf_trip_id = a.golf_trip_id;
      perform set_config('balata.applying_appeal', 'off', true);
    end if;
    update player_rounds set
      holes = case when a.requested_holes is null or jsonb_array_length(holes) = 0 then holes else
        (select jsonb_agg(h || jsonb_build_object('strokes', a.requested_holes -> ((h->>'number')::integer - 1)) order by (h->>'number')::integer) from jsonb_array_elements(holes) h) end,
      total = a.requested_total, counts_for_handicap = false, differential = null, not_counted_reason = 'Saving'
      where id = a.player_round_id;
  else
    update player_rounds set counts_for_handicap = false, differential = null, not_counted_reason = 'Saving' where id = a.player_round_id;
  end if;
  if a.golf_trip_id is not null then
    perform imported_round_recount(a.player_round_id);
    return;
  end if;
  -- A scorekeeper's round (no imported trip): it goes back to counting exactly as it did before the appeal. Accepted and
  -- it counted: the differential is worked out again from the corrected total and the round's own tee.
  update player_rounds r set
    counts_for_handicap = coalesce(a.was_counted, false) and (not p_accept or (r.tee_rating is not null and r.tee_slope is not null)),
    differential = case when not coalesce(a.was_counted, false) then null when not p_accept then a.was_differential
      when r.tee_rating is not null and r.tee_slope is not null then round(((r.total - r.tee_rating) * 113.0 / r.tee_slope)::numeric, 1) end,
    not_counted_reason = case when not coalesce(a.was_counted, false) then a.was_reason
      when p_accept and (r.tee_rating is null or r.tee_slope is null) then 'No course rating for this tee' end
    where r.id = a.player_round_id;
end $$;
revoke all on function public.imported_round_appeal_apply(uuid, boolean) from public, anon, authenticated;
grant execute on function public.imported_round_appeal_apply(uuid, boolean) to service_role;

-- decide_imported_round_appeal from imported_round_appeals.sql: whoever the appeal was sent to answers (the importer,
-- or the scorekeeper), and the event's name stands in when there is no trip. Keep the two in step.
create or replace function public.decide_imported_round_appeal(p_profile uuid, p_appeal uuid, p_accept boolean)
returns jsonb language plpgsql security definer set search_path = public as $$
declare a imported_round_appeals%rowtype; v_trip text;
begin
  select * into a from imported_round_appeals where id = p_appeal;
  if a.id is null then raise exception 'That appeal is gone.' using errcode = '22023'; end if;
  if a.importer_id <> p_profile and a.golf_trip_id is not null then raise exception 'Only the person who imported this trip can answer.' using errcode = '42501'; end if;
  if a.importer_id <> p_profile then raise exception 'Only the person this appeal was sent to can answer.' using errcode = '42501'; end if;
  if a.status <> 'pending' then raise exception 'This appeal was already answered.' using errcode = '22023'; end if;
  perform imported_round_appeal_apply(p_appeal, p_accept);
  select name into v_trip from golf_trips where id = a.golf_trip_id;
  return jsonb_build_object('playerId', a.profile_id, 'accepted', p_accept, 'tripId', a.golf_trip_id, 'tripName', coalesce(v_trip, a.event_name, 'the round'),
    'roundNumber', a.round_number, 'course', a.course_name, 'requestedTotal', a.requested_total, 'importedTotal', a.imported_total);
end $$;
revoke all on function public.decide_imported_round_appeal(uuid, uuid, boolean) from public, anon, authenticated;
grant execute on function public.decide_imported_round_appeal(uuid, uuid, boolean) to service_role;

-- dm_invite_card from imported_round_appeals.sql (itself from direct_messages.sql), unchanged except the 'appeal' card,
-- which now also shows an appeal that has no trip. Keep the three in step.
create or replace function public.dm_invite_card(p_kind text, p_invite uuid)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare v_card jsonb := jsonb_build_object('kind', p_kind, 'inviteId', p_invite, 'eventId', null, 'name', 'This invite', 'status', 'closed',
  'needsHandicap', false, 'scoring', null);
  v_trip record; v_tourney record; v_league record; v_appeal record;
begin
  if p_kind = 'trip' then
    select m.profile_id, m.invitation_status, t.id, t.name into v_trip
      from golf_trip_members m join golf_trips t on t.id = m.golf_trip_id where m.id = p_invite;
    if v_trip.id is null then return v_card; end if;
    return v_card || jsonb_build_object('eventId', v_trip.id, 'name', v_trip.name, 'status', case
      when v_trip.profile_id is not null and v_trip.invitation_status = 'accepted' then 'accepted'
      when v_trip.invitation_status = 'declined' then 'declined'
      when v_trip.invitation_status = 'pending' and v_trip.profile_id is null then 'waiting' else 'closed' end);
  elsif p_kind = 'tourney' then
    select i.accepted_at, i.declined_at, i.handicap, t.id, t.name, t.scoring, t.status into v_tourney
      from code_tournament_invites i join code_tournaments t on t.id = i.tournament_id where i.id = p_invite;
    if v_tourney.id is null then return v_card; end if;
    return v_card || jsonb_build_object('eventId', v_tourney.id, 'name', v_tourney.name, 'scoring', v_tourney.scoring,
      'needsHandicap', v_tourney.scoring = 'Net' and v_tourney.handicap is null, 'status', case
      when v_tourney.accepted_at is not null then 'accepted' when v_tourney.declined_at is not null then 'declined'
      when v_tourney.status <> 'live' or event_scoring_started('tourney', v_tourney.id) then 'closed' else 'waiting' end);
  elsif p_kind = 'league' then
    select i.accepted_at, i.declined_at, l.id, l.name, l.scoring, l.status into v_league
      from league_invites i join leagues l on l.id = i.league_id where i.id = p_invite;
    if v_league.id is null then return v_card; end if;
    return v_card || jsonb_build_object('eventId', v_league.id, 'name', v_league.name, 'scoring', v_league.scoring,
      'needsHandicap', v_league.scoring = 'Net', 'status', case
      when v_league.accepted_at is not null then 'accepted' when v_league.declined_at is not null then 'declined'
      when v_league.status <> 'live' then 'closed' else 'waiting' end);
  elsif p_kind = 'appeal' then
    select a.id, a.status, a.golf_trip_id, a.round_number, a.course_name, a.date_played, a.imported_total, a.requested_total,
        coalesce(t.name, a.event_name, 'Score appeal') as name into v_appeal
      from imported_round_appeals a left join golf_trips t on t.id = a.golf_trip_id where a.id = p_invite;
    if v_appeal.id is null then return v_card; end if;
    -- 'scored' = a round a scorekeeper submitted (no imported trip): the card says "Scored" where it says "Imported".
    return v_card || jsonb_build_object('eventId', v_appeal.golf_trip_id, 'name', v_appeal.name,
      'status', case v_appeal.status when 'pending' then 'waiting' else v_appeal.status end,
      'appeal', jsonb_build_object('round', v_appeal.round_number, 'course', v_appeal.course_name, 'date', v_appeal.date_played,
        'imported', v_appeal.imported_total, 'requested', v_appeal.requested_total, 'scored', v_appeal.golf_trip_id is null));
  end if;
  return v_card;
end $$;

commit;

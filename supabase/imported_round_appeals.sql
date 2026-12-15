-- Imported rounds count + Appeal a score (owner 2026-12-14, project_specs.md "Imported rounds count + Appeal a score").
--
-- 1. A past trip's rounds on a player's profile now count for everything, handicap included. The tee rating / slope
--    comes from the course library when the round's course is there (its middle rated men's tee); otherwise the round
--    uses rating = par, slope = 113 (score minus par), saved with the tee name "Estimated".
--    Own ball 18-hole rounds count; 9s count in pairs (like Play); team-ball rounds (Alt Shot, Scramble...) don't.
-- 2. Appeal: the player says an imported score is wrong. The trip's importer gets a chat card with Accept / Decline.
--    While it's open the round shows "Under appeal" and doesn't count toward handicap. Accept → the corrected score
--    replaces the old one (on the profile and in the trip's saved scores); Decline → the old score stays. Either way
--    it counts again. If the importer appeals their own round it's applied straight away.
--
-- Prerequisites: imported_trip_claims.sql, direct_messages.sql, invites_cleanup.sql, golf_course_data.sql.
-- Safe to run more than once. Run once in Supabase → SQL Editor.

begin;

-- === 1. Rating + counting ===============================================================================================

-- The tee an imported round is rated from: the course library's middle rated men's tee, else par / 113 ("Estimated").
create or replace function public.imported_round_tee(p_course text, p_par integer)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare v_course uuid; v_rated jsonb; v_count integer;
begin
  select c.id into v_course from golf_courses c
    where lower(trim(c.name)) = lower(trim(coalesce(p_course, ''))) and c.hole_count >= 18
      and exists (select 1 from golf_tee_sets ts where ts.course_id = c.id and ts.ratings is not null and jsonb_array_length(ts.ratings) > 0)
    order by c.id limit 1;
  if v_course is not null then
    select coalesce(jsonb_agg(jsonb_build_object('name', t.name, 'rating', t.rating, 'slope', t.slope) order by t.position), '[]'::jsonb) into v_rated
    from (
      select ts.position, ts.name, (x.r->>'courseRating')::numeric as rating, (x.r->>'slopeRating')::numeric as slope
      from golf_tee_sets ts
      cross join lateral (
        select value as r from jsonb_array_elements(coalesce(ts.ratings, '[]'::jsonb))
        where coalesce(value->>'gender', 'men') = 'men' and jsonb_typeof(value->'courseRating') = 'number' and jsonb_typeof(value->'slopeRating') = 'number'
        limit 1) x
      where ts.course_id = v_course
    ) t where t.rating between 50 and 90 and t.slope between 55 and 155;
    v_count := jsonb_array_length(v_rated);
    if v_count > 0 then
      return (v_rated -> ((v_count - 1) / 2)) || jsonb_build_object('slope', round((v_rated -> ((v_count - 1) / 2) ->> 'slope')::numeric)::integer, 'estimated', false);
    end if;
  end if;
  if p_par between 27 and 90 then
    return jsonb_build_object('name', 'Estimated', 'rating', p_par, 'slope', 113, 'estimated', true);
  end if;
  return null;
end $$;
revoke all on function public.imported_round_tee(text, integer) from public, anon, authenticated;
grant execute on function public.imported_round_tee(text, integer) to service_role;

-- Whether a saved trip round counts toward handicap, from its own tee / format / holes (same rules as Play,
-- lib/platform/playerRounds.ts handicapEligibility). Leaves a round under appeal alone.
create or replace function public.imported_round_recount(p_round uuid)
returns void language plpgsql security definer set search_path = public as $$
declare r player_rounds%rowtype; v_reason text; v_diff numeric;
begin
  select * into r from player_rounds where id = p_round;
  if r.id is null or r.not_counted_reason = 'Under appeal' then return; end if;
  if r.format ~* 'scramble|alternate[- ]?shot|alt[- ]?shot|foursome|shamble|greensome|chapman|pinehurst|gruesome' then
    v_reason := left(r.format || ' isn''t an own ball format', 200);
  elsif r.holes_played = 9 then v_reason := '9 holes: counts when combined with another 9';
  elsif jsonb_array_length(r.holes) not in (0, 18) then v_reason := 'Not every hole was scored';
  elsif r.tee_rating is null or r.tee_slope is null then v_reason := 'No course rating for this tee';
  else v_diff := round(((r.total - r.tee_rating) * 113.0 / r.tee_slope)::numeric, 1);
  end if;
  update player_rounds set counts_for_handicap = v_diff is not null, differential = v_diff, not_counted_reason = v_reason where id = p_round;
end $$;
revoke all on function public.imported_round_recount(uuid) from public, anon, authenticated;
grant execute on function public.imported_round_recount(uuid) to service_role;

-- save_imported_trip_rounds from imported_trip_claims.sql, changed: each round gets a tee (library or Estimated),
-- is entered as the player's own (they claimed it; Appeal fixes mistakes), and counts like a Play round. A round
-- already saved is refreshed (a changed score replaces its holes; the same score keeps the player's edited stats),
-- except one under appeal.
create or replace function public.save_imported_trip_rounds(p_trip uuid, p_member uuid)
returns integer language plpgsql security definer set search_path = public as $$
declare
  v_profile uuid; v_trip golf_trips%rowtype; v_results jsonb; v_score jsonb; v_round jsonb; v_trip_round uuid;
  v_holes_played integer; v_holes jsonb; v_total integer; v_date date; v_saved integer := 0; v_h integer; v_strokes jsonb;
  v_complete boolean; v_sum integer; v_fw text; v_gr text; v_par integer; v_par_sum integer; v_tee jsonb; v_id uuid;
begin
  select profile_id into v_profile from golf_trip_members where id = p_member and golf_trip_id = p_trip;
  select * into v_trip from golf_trips where id = p_trip;
  select results into v_results from golf_trip_imported_results where golf_trip_id = p_trip;
  if v_profile is null or v_trip.id is null or not v_trip.imported or v_results is null then return 0; end if;

  for v_score in select * from jsonb_array_elements(coalesce(v_results->'scores', '[]'::jsonb)) where value->>'player' = p_member::text loop
    select value into v_round from jsonb_array_elements(coalesce(v_results->'rounds', '[]'::jsonb)) where (value->>'number')::integer = (v_score->>'round')::integer limit 1;
    if v_round is null then continue; end if;
    select id into v_trip_round from golf_trip_rounds where golf_trip_id = p_trip and round_number = (v_round->>'number')::integer;
    if v_trip_round is null then continue; end if;
    v_holes_played := case when (v_round->>'holes') = '9' then 9 else 18 end;

    -- Hole by hole when every hole has strokes; otherwise a total-only round.
    v_holes := '[]'::jsonb; v_complete := jsonb_typeof(v_score->'holes') = 'array' and jsonb_array_length(v_score->'holes') >= v_holes_played; v_sum := 0;
    if v_complete then
      for v_h in 0 .. v_holes_played - 1 loop
        v_strokes := v_score->'holes'->v_h;
        if v_strokes is null or jsonb_typeof(v_strokes) <> 'number' then v_complete := false; exit; end if;
        v_sum := v_sum + (v_strokes)::integer;
        v_fw := v_score->'fairway'->>v_h; v_gr := v_score->'green'->>v_h;
        v_holes := v_holes || jsonb_build_object('number', v_h + 1,
          'par', case when jsonb_typeof(v_round->'holePars'->v_h) = 'number' then (v_round->'holePars'->>v_h)::integer else null end,
          'strokes', (v_strokes)::integer,
          'putts', case when (v_round->>'stats') = 'false' or jsonb_typeof(v_score->'putts'->v_h) <> 'number' then null else (v_score->'putts'->>v_h)::integer end,
          'fairway', case when (v_round->>'stats') = 'false' or v_fw is null then null when v_fw = 'center' then 'center' else 'miss' end,
          'green', case when (v_round->>'stats') = 'false' or v_gr is null then null when v_gr = 'center' then 'center' else 'miss' end);
      end loop;
      if not v_complete then v_holes := '[]'::jsonb; end if;
    end if;
    v_total := case when jsonb_typeof(v_score->'total') = 'number' then (v_score->>'total')::integer when v_complete then v_sum else null end;
    if v_complete then v_total := v_sum; end if;
    if v_total is null or v_total < 18 or v_total > 200 then continue; end if;

    -- The course par (typed, else the hole pars added up) for an Estimated rating.
    v_par := case when jsonb_typeof(v_round->'par') = 'number' then (v_round->>'par')::integer else null end;
    if v_par is null and jsonb_typeof(v_round->'holePars') = 'array' then
      select sum((value)::integer), count(*) into v_par_sum, v_h from (select value from jsonb_array_elements(v_round->'holePars') limit v_holes_played) p where jsonb_typeof(value) = 'number';
      if v_h = v_holes_played then v_par := v_par_sum; end if;
    end if;
    v_tee := imported_round_tee(v_round->>'course', v_par);

    v_date := coalesce((v_round->>'date')::date, v_trip.start_date);
    v_id := null;
    insert into player_rounds (profile_id, source, source_key, source_label, date_played, course_name, holes_played, format, holes, total,
      tee_name, tee_rating, tee_slope, counts_for_handicap, not_counted_reason, entered_by, golf_trip_id, golf_trip_round_id)
    values (v_profile, 'trip', 'trip:' || p_trip || ':' || v_trip_round, left(v_trip.name, 120), v_date,
      left(coalesce(nullif(trim(v_round->>'course'), ''), nullif(trim(v_trip.destination), ''), 'Past trip round'), 200), v_holes_played,
      left(coalesce(nullif(trim(v_round->>'format'), ''), 'Stroke Play'), 60), v_holes, v_total,
      left(v_tee->>'name', 60), (v_tee->>'rating')::numeric, (v_tee->>'slope')::integer, false, 'Saving', 'player', p_trip, v_trip_round)
    on conflict (profile_id, source_key) do update set
      holes = case when player_rounds.total = excluded.total and jsonb_array_length(player_rounds.holes) = jsonb_array_length(excluded.holes) then player_rounds.holes else excluded.holes end,
      total = excluded.total, date_played = excluded.date_played, course_name = excluded.course_name, holes_played = excluded.holes_played,
      format = excluded.format, tee_name = excluded.tee_name, tee_rating = excluded.tee_rating, tee_slope = excluded.tee_slope,
      counts_for_handicap = false, differential = null, not_counted_reason = 'Saving', entered_by = 'player'
      where player_rounds.not_counted_reason is distinct from 'Under appeal'
    returning id into v_id;
    if v_id is not null then
      perform imported_round_recount(v_id);
      v_saved := v_saved + 1;
    end if;
  end loop;
  return v_saved;
end $$;
revoke all on function public.save_imported_trip_rounds(uuid, uuid) from public, anon, authenticated;
grant execute on function public.save_imported_trip_rounds(uuid, uuid) to service_role;

-- imported_trip_results_saved from imported_trip_claims.sql, changed: an accepted appeal (which writes the corrected
-- score into the trip's results itself) doesn't re-save everyone.
create or replace function public.imported_trip_results_saved() returns trigger language plpgsql security definer set search_path = public as $$
declare v_member uuid;
begin
  if current_setting('balata.applying_appeal', true) = 'on' then return new; end if;
  for v_member in select id from golf_trip_members where golf_trip_id = new.golf_trip_id and profile_id is not null loop
    perform save_imported_trip_rounds(new.golf_trip_id, v_member);
  end loop;
  return new;
end $$;

-- === 2. Appeals =========================================================================================================
create table if not exists public.imported_round_appeals (
  id uuid primary key default gen_random_uuid(),
  player_round_id uuid not null references public.player_rounds(id) on delete cascade,
  golf_trip_id uuid not null references public.golf_trips(id) on delete cascade,
  member_id uuid not null references public.golf_trip_members(id) on delete cascade,
  profile_id uuid not null references public.profiles(id) on delete cascade,
  importer_id uuid not null references public.profiles(id) on delete cascade,
  round_number integer not null,
  course_name text not null,
  date_played date not null,
  imported_total integer not null,
  requested_total integer not null check (requested_total between 18 and 200),
  requested_holes jsonb check (requested_holes is null or jsonb_typeof(requested_holes) = 'array'),
  status text not null default 'pending' check (status in ('pending', 'accepted', 'declined')),
  created_at timestamptz not null default now(),
  decided_at timestamptz
);
create unique index if not exists imported_round_appeals_open_idx on public.imported_round_appeals (player_round_id) where status = 'pending';
create index if not exists imported_round_appeals_importer_idx on public.imported_round_appeals (importer_id, status);
alter table public.imported_round_appeals enable row level security;
revoke all on public.imported_round_appeals from anon, authenticated;

-- Puts the corrected score in (trip results + the player's round), or keeps the old one; either way it counts again.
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
  perform imported_round_recount(a.player_round_id);
end $$;
revoke all on function public.imported_round_appeal_apply(uuid, boolean) from public, anon, authenticated;
grant execute on function public.imported_round_appeal_apply(uuid, boolean) to service_role;

-- What the round's Appeal button needs (my own imported-trip round only; else null).
create or replace function public.imported_round_appeal_info(p_profile uuid, p_round uuid)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare r player_rounds%rowtype; t golf_trips%rowtype; v_number integer; v_last imported_round_appeals%rowtype;
begin
  select * into r from player_rounds where id = p_round and profile_id = p_profile and golf_trip_id is not null;
  if r.id is null then return null; end if;
  select * into t from golf_trips where id = r.golf_trip_id and imported;
  if t.id is null then return null; end if;
  select round_number into v_number from golf_trip_rounds where id = r.golf_trip_round_id;
  select * into v_last from imported_round_appeals where player_round_id = p_round order by created_at desc limit 1;
  return jsonb_build_object('tripId', t.id, 'tripName', t.name, 'roundNumber', coalesce(v_number, 1), 'course', r.course_name, 'date', r.date_played,
    'total', r.total, 'holesPlayed', r.holes_played, 'isImporter', t.created_by = p_profile,
    'holes', case when jsonb_array_length(r.holes) = 0 then null else (select jsonb_agg(h->'strokes' order by (h->>'number')::integer) from jsonb_array_elements(r.holes) h) end,
    'appeal', case when v_last.id is null then null else jsonb_build_object('status', v_last.status, 'importedTotal', v_last.imported_total, 'requestedTotal', v_last.requested_total) end);
end $$;
revoke all on function public.imported_round_appeal_info(uuid, uuid) from public, anon, authenticated;
grant execute on function public.imported_round_appeal_info(uuid, uuid) to service_role;

-- The player appeals: { appealId, importerId, applied } (applied = the importer's own round, fixed straight away).
-- p_holes: the corrected strokes, hole by hole (rounds saved hole by hole); else p_total (total-only rounds).
create or replace function public.submit_imported_round_appeal(p_profile uuid, p_round uuid, p_total integer, p_holes jsonb)
returns jsonb language plpgsql security definer set search_path = public as $$
declare r player_rounds%rowtype; t golf_trips%rowtype; v_member uuid; v_number integer; v_total integer; v_appeal uuid; v_i integer;
begin
  select * into r from player_rounds where id = p_round and profile_id = p_profile and golf_trip_id is not null for update;
  if r.id is null then raise exception 'That round isn''t one of yours.' using errcode = '42501'; end if;
  select * into t from golf_trips where id = r.golf_trip_id and imported;
  if t.id is null then raise exception 'Only rounds from an imported trip can be appealed.' using errcode = '22023'; end if;
  if t.created_by is null then raise exception 'This trip has no importer to send it to.' using errcode = '22023'; end if;
  if exists (select 1 from imported_round_appeals where player_round_id = p_round and status = 'pending') then
    raise exception 'This round already has an appeal waiting.' using errcode = '22023';
  end if;
  select id into v_member from golf_trip_members where golf_trip_id = t.id and profile_id = p_profile limit 1;
  if v_member is null then raise exception 'You''re not on this trip.' using errcode = '42501'; end if;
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
    imported_total, requested_total, requested_holes)
  values (p_round, t.id, v_member, p_profile, t.created_by, coalesce(v_number, 1), r.course_name, r.date_played, r.total, v_total, p_holes)
  returning id into v_appeal;

  if t.created_by = p_profile then
    perform imported_round_appeal_apply(v_appeal, true);
    return jsonb_build_object('appealId', v_appeal, 'importerId', t.created_by, 'applied', true);
  end if;
  update player_rounds set counts_for_handicap = false, differential = null, not_counted_reason = 'Under appeal' where id = p_round;
  perform dm_post_invite(p_profile, t.created_by, 'appeal', v_appeal);
  return jsonb_build_object('appealId', v_appeal, 'importerId', t.created_by, 'applied', false);
end $$;
revoke all on function public.submit_imported_round_appeal(uuid, uuid, integer, jsonb) from public, anon, authenticated;
grant execute on function public.submit_imported_round_appeal(uuid, uuid, integer, jsonb) to service_role;

-- The importer answers: { playerId, accepted, tripName, roundNumber, course, requestedTotal, importedTotal }.
create or replace function public.decide_imported_round_appeal(p_profile uuid, p_appeal uuid, p_accept boolean)
returns jsonb language plpgsql security definer set search_path = public as $$
declare a imported_round_appeals%rowtype; v_trip text;
begin
  select * into a from imported_round_appeals where id = p_appeal;
  if a.id is null then raise exception 'That appeal is gone.' using errcode = '22023'; end if;
  if a.importer_id <> p_profile then raise exception 'Only the person who imported this trip can answer.' using errcode = '42501'; end if;
  if a.status <> 'pending' then raise exception 'This appeal was already answered.' using errcode = '22023'; end if;
  perform imported_round_appeal_apply(p_appeal, p_accept);
  select name into v_trip from golf_trips where id = a.golf_trip_id;
  return jsonb_build_object('playerId', a.profile_id, 'accepted', p_accept, 'tripId', a.golf_trip_id, 'tripName', coalesce(v_trip, 'the trip'),
    'roundNumber', a.round_number, 'course', a.course_name, 'requestedTotal', a.requested_total, 'importedTotal', a.imported_total);
end $$;
revoke all on function public.decide_imported_round_appeal(uuid, uuid, boolean) from public, anon, authenticated;
grant execute on function public.decide_imported_round_appeal(uuid, uuid, boolean) to service_role;

-- === 3. The appeal as a chat card =======================================================================================
alter table public.dm_messages drop constraint if exists dm_messages_invite_kind_check;
alter table public.dm_messages add constraint dm_messages_invite_kind_check check (invite_kind is null or invite_kind in ('trip', 'tourney', 'league', 'appeal'));

-- dm_invite_card from direct_messages.sql, unchanged except the new 'appeal' card. Keep the two in step.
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
    select a.status, a.golf_trip_id, a.round_number, a.course_name, a.date_played, a.imported_total, a.requested_total, t.name into v_appeal
      from imported_round_appeals a join golf_trips t on t.id = a.golf_trip_id where a.id = p_invite;
    if v_appeal.golf_trip_id is null then return v_card; end if;
    return v_card || jsonb_build_object('eventId', v_appeal.golf_trip_id, 'name', v_appeal.name,
      'status', case v_appeal.status when 'pending' then 'waiting' else v_appeal.status end,
      'appeal', jsonb_build_object('round', v_appeal.round_number, 'course', v_appeal.course_name, 'date', v_appeal.date_played,
        'imported', v_appeal.imported_total, 'requested', v_appeal.requested_total));
  end if;
  return v_card;
end $$;

-- === 4. Re-save every imported trip's rounds with the new counting =====================================================
do $$ declare v record; begin
  for v in select m.golf_trip_id, m.id from golf_trip_members m join golf_trips t on t.id = m.golf_trip_id
    where t.imported and m.profile_id is not null loop
    perform save_imported_trip_rounds(v.golf_trip_id, v.id);
  end loop;
end $$;

commit;

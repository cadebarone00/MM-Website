-- Import a trip → Lobby + claim (owner 2026-12-14, project_specs.md "Import a trip: Lobby + claim invites").
--
-- 1. A past trip's rounds become each player's own rounds once their spot has an account: the importer's own spot, a
--    player who accepts their invite, or someone who claims a spot with the trip's code. They're saved in player_rounds
--    (source 'trip', key 'trip:<trip>:<round>', so never twice), so they count in Rounds played, Profile → Rounds,
--    Stats and Predict like a round from Play. They don't count toward handicap (no tee rating / slope).
-- 2. Each imported trip has a 6-character claim code (only imported trips; normal trips use the trip link). Someone
--    without an account gets it by text, signs up, enters it, and picks their name from the spots nobody has claimed.
--
-- Prerequisites: golf_trip_import.sql, player_rounds.sql (+ rounds_everywhere.sql, player_rounds_totals_count.sql).
-- Safe to run more than once. Run once in Supabase → SQL Editor.

begin;

-- === 1. Imported scores → player rounds =================================================================================
-- One member's scores from the imported results, written as their player rounds. Skips rounds with no usable total.
create or replace function public.save_imported_trip_rounds(p_trip uuid, p_member uuid)
returns integer language plpgsql security definer set search_path = public as $$
declare
  v_profile uuid; v_trip golf_trips%rowtype; v_results jsonb; v_score jsonb; v_round jsonb; v_trip_round uuid;
  v_holes_played integer; v_holes jsonb; v_total integer; v_date date; v_saved integer := 0; v_h integer; v_strokes jsonb;
  v_complete boolean; v_sum integer; v_fw text; v_gr text;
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

    v_date := coalesce((v_round->>'date')::date, v_trip.start_date);
    insert into player_rounds (profile_id, source, source_key, source_label, date_played, course_name, holes_played, format, holes, total,
      counts_for_handicap, not_counted_reason, entered_by, golf_trip_id, golf_trip_round_id)
    values (v_profile, 'trip', 'trip:' || p_trip || ':' || v_trip_round, left(v_trip.name, 120), v_date,
      left(coalesce(nullif(trim(v_round->>'course'), ''), nullif(trim(v_trip.destination), ''), 'Past trip round'), 200), v_holes_played,
      left(coalesce(nullif(trim(v_round->>'format'), ''), 'Stroke Play'), 60), v_holes, v_total,
      false, 'Imported past trip (no tee rating)', 'organizer', p_trip, v_trip_round)
    on conflict (profile_id, source_key) do nothing;
    if found then v_saved := v_saved + 1; end if;
  end loop;
  return v_saved;
end $$;
revoke all on function public.save_imported_trip_rounds(uuid, uuid) from public, anon, authenticated;
grant execute on function public.save_imported_trip_rounds(uuid, uuid) to service_role;

-- A spot gets an account (invite accepted, code claimed): save that player's rounds.
create or replace function public.imported_trip_member_claimed() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.profile_id is not null and old.profile_id is distinct from new.profile_id
    and exists (select 1 from golf_trips where id = new.golf_trip_id and imported) then
    perform save_imported_trip_rounds(new.golf_trip_id, new.id);
  end if;
  return new;
end $$;
drop trigger if exists imported_trip_member_claimed on public.golf_trip_members;
create trigger imported_trip_member_claimed after update of profile_id on public.golf_trip_members
  for each row execute function public.imported_trip_member_claimed();

-- The trip's results are saved (right after the importer's own row): save the importer's rounds.
create or replace function public.imported_trip_results_saved() returns trigger language plpgsql security definer set search_path = public as $$
declare v_member uuid;
begin
  for v_member in select id from golf_trip_members where golf_trip_id = new.golf_trip_id and profile_id is not null loop
    perform save_imported_trip_rounds(new.golf_trip_id, v_member);
  end loop;
  return new;
end $$;
drop trigger if exists imported_trip_results_saved on public.golf_trip_imported_results;
create trigger imported_trip_results_saved after insert or update of results on public.golf_trip_imported_results
  for each row execute function public.imported_trip_results_saved();

-- Trips imported before this file: everyone already on them gets their rounds now.
do $$ declare v record; begin
  for v in select m.golf_trip_id, m.id from golf_trip_members m join golf_trips t on t.id = m.golf_trip_id
    where t.imported and m.profile_id is not null loop
    perform save_imported_trip_rounds(v.golf_trip_id, v.id);
  end loop;
end $$;

-- === 2. Claim code ======================================================================================================
alter table public.golf_trips add column if not exists claim_code text check (claim_code is null or claim_code ~ '^[A-Z2-9]{6}$');
create unique index if not exists golf_trips_claim_code_idx on public.golf_trips (claim_code) where claim_code is not null;

-- The trip's code (made the first time it's asked for). The importer only.
create or replace function public.imported_trip_claim_code(p_profile uuid, p_trip uuid)
returns text language plpgsql security definer set search_path = public as $$
declare v_code text; v_alphabet text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; v_try integer := 0;
begin
  if not exists (select 1 from golf_trips where id = p_trip and imported and created_by = p_profile) then
    raise exception 'Only the person who imported this trip can share its code.' using errcode = '42501';
  end if;
  select claim_code into v_code from golf_trips where id = p_trip;
  while v_code is null loop
    v_try := v_try + 1;
    if v_try > 20 then raise exception 'Couldn''t make a code. Try again.' using errcode = '22023'; end if;
    v_code := (select string_agg(substr(v_alphabet, 1 + floor(random() * length(v_alphabet))::integer, 1), '') from generate_series(1, 6));
    begin
      update golf_trips set claim_code = v_code where id = p_trip and claim_code is null;
    exception when unique_violation then v_code := null;
    end;
    select claim_code into v_code from golf_trips where id = p_trip;
  end loop;
  return v_code;
end $$;
revoke all on function public.imported_trip_claim_code(uuid, uuid) from public, anon, authenticated;
grant execute on function public.imported_trip_claim_code(uuid, uuid) to service_role;

-- Look a code up: the trip, its year, and the spots nobody has claimed (names only).
create or replace function public.find_imported_trip_by_code(p_profile uuid, p_code text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare v_trip golf_trips%rowtype;
begin
  select * into v_trip from golf_trips where claim_code = upper(trim(p_code)) and imported;
  if v_trip.id is null then return jsonb_build_object('status', 'not_found'); end if;
  if exists (select 1 from golf_trip_members where golf_trip_id = v_trip.id and profile_id = p_profile) then
    return jsonb_build_object('status', 'already_member', 'tripId', v_trip.id);
  end if;
  return jsonb_build_object('status', 'ok', 'tripId', v_trip.id, 'name', v_trip.name, 'year', extract(year from v_trip.start_date)::integer,
    'spots', coalesce((select jsonb_agg(jsonb_build_object('id', m.id, 'name', m.display_name) order by m.display_name)
      from golf_trip_members m where m.golf_trip_id = v_trip.id and m.profile_id is null and m.role = 'member'
        and (m.invited_profile is null or m.invited_profile = p_profile)), '[]'::jsonb));
end $$;
revoke all on function public.find_imported_trip_by_code(uuid, text) from public, anon, authenticated;
grant execute on function public.find_imported_trip_by_code(uuid, text) to service_role;

-- Claim a spot with the code: the spot becomes mine (the trigger above saves its rounds as mine).
create or replace function public.claim_imported_trip_spot(p_profile uuid, p_code text, p_member uuid)
returns jsonb language plpgsql security definer set search_path = public as $$
declare v_trip uuid; v_member golf_trip_members%rowtype;
begin
  select id into v_trip from golf_trips where claim_code = upper(trim(p_code)) and imported;
  if v_trip is null then return jsonb_build_object('status', 'not_found'); end if;
  if exists (select 1 from golf_trip_members where golf_trip_id = v_trip and profile_id = p_profile) then
    return jsonb_build_object('status', 'already_member', 'tripId', v_trip);
  end if;
  select * into v_member from golf_trip_members where id = p_member and golf_trip_id = v_trip for update;
  if v_member.id is null or v_member.profile_id is not null or v_member.role <> 'member'
    or (v_member.invited_profile is not null and v_member.invited_profile <> p_profile) then
    return jsonb_build_object('status', 'taken');
  end if;
  update golf_trip_members set profile_id = p_profile, invitation_status = 'accepted', claimed_at = now(), invite_token_hash = null
  where id = v_member.id and profile_id is null;
  return jsonb_build_object('status', 'claimed', 'tripId', v_trip);
end $$;
revoke all on function public.claim_imported_trip_spot(uuid, text, uuid) from public, anon, authenticated;
grant execute on function public.claim_imported_trip_spot(uuid, text, uuid) to service_role;

-- The Lobby: every player spot on my imported trip, with whether it's mine, joined, sent, or open, and the account
-- the importer picked for it (from the saved results), so "Send" knows who to invite.
create or replace function public.imported_trip_lobby(p_profile uuid, p_trip uuid)
returns jsonb language plpgsql security definer set search_path = public as $$
declare v_trip golf_trips%rowtype; v_results jsonb;
begin
  select * into v_trip from golf_trips where id = p_trip and imported and created_by = p_profile;
  if v_trip.id is null then raise exception 'Only the person who imported this trip can open its lobby.' using errcode = '42501'; end if;
  select results into v_results from golf_trip_imported_results where golf_trip_id = p_trip;
  return jsonb_build_object('tripId', v_trip.id, 'name', v_trip.name, 'year', extract(year from v_trip.start_date)::integer,
    'players', coalesce((select jsonb_agg(jsonb_build_object(
        'id', m.id, 'name', m.display_name,
        'status', case when m.profile_id = p_profile then 'me' when m.profile_id is not null then 'joined'
          when m.invited_profile is not null and m.invitation_status = 'pending' then 'sent' else 'open' end,
        'account', (select p.username from profiles p where p.id = coalesce(m.profile_id, m.invited_profile,
          (select (x->>'profileId')::uuid from jsonb_array_elements(coalesce(v_results->'players', '[]'::jsonb)) x where x->>'id' = m.id::text and x->>'profileId' is not null limit 1))
          and p.deleted_at is null),
        'profileId', coalesce(m.invited_profile, (select (x->>'profileId')::uuid from jsonb_array_elements(coalesce(v_results->'players', '[]'::jsonb)) x where x->>'id' = m.id::text and x->>'profileId' is not null limit 1)))
      order by (m.profile_id = p_profile) desc nulls last, m.display_name)
      from golf_trip_members m where m.golf_trip_id = p_trip and (m.role = 'member' or m.profile_id = p_profile)
        and (v_results is null or exists (select 1 from jsonb_array_elements(coalesce(v_results->'players', '[]'::jsonb)) x where x->>'id' = m.id::text))), '[]'::jsonb));
end $$;
revoke all on function public.imported_trip_lobby(uuid, uuid) from public, anon, authenticated;
grant execute on function public.imported_trip_lobby(uuid, uuid) to service_role;

commit;

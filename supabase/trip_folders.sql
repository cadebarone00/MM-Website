-- Trip folders and editions, and Delete = Retire (owner approved 2026-12-23).
-- Design: docs/superpowers/specs/2026-12-23-trip-folders-editions-design.md
-- Run after golf_trips.sql, golf_trip_invitations.sql and golf_trip_details.sql. Safe to run more than once.
--
-- Part 1, Retire: an organizer's Delete no longer erases anything. The trip gets retired_at, leaves everyone's Trips
-- page, and stays read-only in every member's Trip Archive with all scores. Retired trips are frozen in the database:
-- every table that holds trip content refuses writes for a retired trip ('trip_retired'), except the named exceptions
-- (caches, push queues, player-owned copies and account-deletion paths) in retired_trip_unfrozen_tables().

begin;

alter table public.golf_trips add column if not exists retired_at timestamptz;

-- Tables that keep accepting writes for a retired trip. Everything else holding a golf_trip_id / golf_trip_round_id
-- (or a scoring group's group_id) is frozen. A new trip table must be added here or it is frozen by default on the next run.
create or replace function public.retired_trip_unfrozen_tables()
returns text[] language sql immutable as $$
  select array[
    'golf_trip_card_odds', 'golf_trip_predict_odds', 'golf_trip_predict_candles', 'golf_trip_predict_refresh',
    'golf_trip_predict_against_windows', 'trip_push_deliveries', 'trip_push_subscriptions', 'trip_momentum_events',
    'live_activity_tokens', 'golf_trip_organizer_handoffs', 'golf_trip_flights', 'golf_trip_personal_plans',
    'place_area_fetches', 'place_rating_skips', 'place_ratings', 'place_saves', 'place_trip_adds',
    'player_rounds', 'historical_imports', 'historical_events', 'imported_round_appeals'
  ]::text[];
$$;

-- Is this trip retired? Null-safe.
create or replace function public.golf_trip_is_retired(p_trip uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select coalesce((select retired_at is not null from golf_trips where id = p_trip), false);
$$;

-- Escape hatches: account deletion (account_deletion.sql sets maroon.account_deletion) must be able to scrub a
-- former member's name and email on retired trips, and an owner-run one-off migration can set
-- maroon.retire_bypass = 'on' for its own transaction (select set_config('maroon.retire_bypass', 'on', true)).
create or replace function public.retired_trip_bypass()
returns boolean language sql stable as $$
  select coalesce(current_setting('maroon.account_deletion', true), '') = 'on'
      or coalesce(current_setting('maroon.retire_bypass', true), '') = 'on';
$$;

-- Row trigger for content tables: finds the row's trip (golf_trip_id, else golf_trip_round_id, else a scoring group's
-- group_id) and refuses the write when the trip is retired. Writes made by another trigger or a foreign-key cascade
-- (pg_trigger_depth() > 1, e.g. a deleted profile nulling profile_id) are allowed.
create or replace function public.refuse_retired_trip_write()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_row jsonb := to_jsonb(case when tg_op = 'DELETE' then old else new end);
  v_trip uuid;
begin
  if pg_trigger_depth() > 1 or public.retired_trip_bypass() then return case when tg_op = 'DELETE' then old else new end; end if;
  -- Each way to the trip is tried in turn; a blank column falls through to the next.
  v_trip := (v_row->>'golf_trip_id')::uuid;
  if v_trip is null and v_row->>'golf_trip_round_id' is not null then
    select r.golf_trip_id into v_trip from golf_trip_rounds r where r.id = (v_row->>'golf_trip_round_id')::uuid;
  end if;
  if v_trip is null and v_row->>'group_id' is not null then
    select coalesce(g.golf_trip_id, r.golf_trip_id) into v_trip
    from scoring_groups g left join golf_trip_rounds r on r.id = g.golf_trip_round_id where g.id = (v_row->>'group_id')::uuid;
  end if;
  -- Presses (golf_trip_press.sql) and trip GPS shots (round_hole_shots.sql, scope 'trip') name a trip round as round_id.
  if v_trip is null and v_row->>'round_id' is not null
     and (tg_table_name = 'golf_trip_press_decisions' or (tg_table_name = 'round_hole_shots' and v_row->>'scope' = 'trip')) then
    select r.golf_trip_id into v_trip from golf_trip_rounds r where r.id = (v_row->>'round_id')::uuid;
  end if;
  if v_trip is not null and public.golf_trip_is_retired(v_trip) then
    -- Organizer succession when an account is deleted (account_deletion.sql) only changes a member's role.
    if tg_table_name = 'golf_trip_members' and tg_op = 'UPDATE'
       and (to_jsonb(new) - 'role' - 'profile_id') = (to_jsonb(old) - 'role' - 'profile_id') then
      return new;
    end if;
    raise exception 'trip_retired' using errcode = 'P0001';
  end if;
  return case when tg_op = 'DELETE' then old else new end;
end;
$$;

-- golf_trips itself: a retired trip can't be un-retired, edited or deleted. Moving it into a folder (folder_id,
-- edition_name) and the account-deletion ownership columns still work.
create or replace function public.refuse_retired_trip_change()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_free text[] := array['folder_id', 'edition_name', 'ownership_state', 'ownership_changed_at', 'created_by', 'updated_at'];
begin
  if old.retired_at is null or pg_trigger_depth() > 1 or public.retired_trip_bypass() then return case when tg_op = 'DELETE' then old else new end; end if;
  if tg_op = 'DELETE' then raise exception 'trip_retired' using errcode = 'P0001'; end if;
  if (to_jsonb(new) - v_free) is distinct from (to_jsonb(old) - v_free) then
    raise exception 'trip_retired' using errcode = 'P0001';
  end if;
  return new;
end;
$$;

drop trigger if exists refuse_retired_trip_change on public.golf_trips;
create trigger refuse_retired_trip_change before update or delete on public.golf_trips
  for each row execute function public.refuse_retired_trip_change();

-- Attach the content trigger to every trip-linked table that exists now (rerun after adding trip tables).
do $$
declare v_table text;
begin
  for v_table in
    select distinct c.table_name from information_schema.columns c
    join information_schema.tables t on t.table_schema = c.table_schema and t.table_name = c.table_name and t.table_type = 'BASE TABLE'
    where c.table_schema = 'public' and c.table_name <> 'golf_trips'
      and (c.column_name in ('golf_trip_id', 'golf_trip_round_id')
        or (c.column_name = 'group_id' and c.table_name in ('hole_score_entries', 'scoring_group_players', 'scorecard_submission_revisions'))
        or (c.column_name = 'round_id' and c.table_name in ('golf_trip_press_decisions', 'round_hole_shots')))
      and c.table_name <> all (public.retired_trip_unfrozen_tables())
  loop
    execute format('drop trigger if exists refuse_retired_trip_write on public.%I', v_table);
    execute format('create trigger refuse_retired_trip_write before insert or update or delete on public.%I
      for each row execute function public.refuse_retired_trip_write()', v_table);
  end loop;
end;
$$;

-- Delete Golf Trip = Retire. Organizer only; false when missing, not theirs, or already retired. Nothing is erased.
create or replace function public.delete_golf_trip(p_profile uuid, p_trip uuid)
returns boolean
language plpgsql security definer set search_path = public as $$
begin
  update golf_trips t set retired_at = now(), updated_at = now()
  where t.id = p_trip and t.retired_at is null
    and exists (select 1 from golf_trip_members m where m.golf_trip_id = t.id and m.profile_id = p_profile and m.role = 'organizer');
  return found;
end;
$$;

-- Part 2, Folders: a yearly trip is one folder ("The Maroon Masters") holding its editions (2024, 2026, 2027).
-- Every trip is an edition in exactly one folder; a trip on its own is a folder with one edition. The folder's
-- organizer is the person who made it (created_by). Members only ever see editions they're an accepted member of.

create table if not exists public.trip_folders (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(trim(name)) between 1 and 120),
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.trip_folders enable row level security;
revoke all on public.trip_folders from public, anon, authenticated;

alter table public.golf_trips add column if not exists folder_id uuid references public.trip_folders(id);
alter table public.golf_trips add column if not exists edition_name text;
create index if not exists golf_trips_folder_id_idx on public.golf_trips(folder_id);

-- Every new trip (create, import) gets its own folder named after it, and its start year as edition name.
create or replace function public.assign_trip_folder()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.folder_id is null then
    insert into trip_folders (name, created_by) values (left(trim(new.name), 120), new.created_by) returning id into new.folder_id;
  end if;
  new.edition_name := coalesce(nullif(trim(new.edition_name), ''), to_char(new.start_date, 'YYYY'));
  return new;
end;
$$;
drop trigger if exists assign_trip_folder on public.golf_trips;
create trigger assign_trip_folder before insert on public.golf_trips for each row execute function public.assign_trip_folder();

-- Backfill: every existing trip without a folder gets its own (reruns touch nothing already done).
do $$
declare v_trip record; v_folder uuid;
begin
  for v_trip in select id, name, created_by, start_date from golf_trips where folder_id is null loop
    insert into trip_folders (name, created_by) values (left(trim(v_trip.name), 120), v_trip.created_by) returning id into v_folder;
    update golf_trips set folder_id = v_folder, edition_name = coalesce(nullif(trim(edition_name), ''), to_char(v_trip.start_date, 'YYYY'))
      where id = v_trip.id;
  end loop;
end;
$$;
alter table public.golf_trips alter column folder_id set not null;

-- Removes a folder once nothing is in it.
create or replace function public.drop_empty_trip_folder(p_folder uuid)
returns void language sql security definer set search_path = public as $$
  delete from trip_folders f where f.id = p_folder and not exists (select 1 from golf_trips t where t.folder_id = f.id);
$$;

-- The organizer creates the next edition inside their folder (Trip History → Create next edition).
create or replace function public.create_golf_trip_in_folder(p_profile uuid, p_input jsonb, p_folder uuid)
returns jsonb language plpgsql security definer set search_path = public as $$
declare v_reply jsonb; v_trip uuid; v_old uuid;
begin
  if not exists (select 1 from trip_folders where id = p_folder and created_by = p_profile) then
    raise exception 'folder_not_yours' using errcode = '42501';
  end if;
  v_reply := public.create_golf_trip(p_profile, p_input);
  v_trip := (v_reply->>'tripId')::uuid;
  select folder_id into v_old from golf_trips where id = v_trip;
  if v_old is distinct from p_folder then
    update golf_trips set folder_id = p_folder where id = v_trip;
    perform public.drop_empty_trip_folder(v_old);
  end if;
  return v_reply;
end;
$$;

-- Trip History → Add a past trip: any trip from the folder organizer's own Archive (finished or retired, and they're
-- an accepted member). True when moved or already there.
create or replace function public.move_trip_into_folder(p_profile uuid, p_trip uuid, p_folder uuid)
returns boolean language plpgsql security definer set search_path = public as $$
declare v_old uuid;
begin
  if not exists (select 1 from trip_folders where id = p_folder and created_by = p_profile) then return false; end if;
  select t.folder_id into v_old from golf_trips t
  where t.id = p_trip and (t.end_date < current_date or t.retired_at is not null)
    and exists (select 1 from golf_trip_members m where m.golf_trip_id = t.id and m.profile_id = p_profile and m.invitation_status = 'accepted');
  if not found then return false; end if;
  if v_old = p_folder then return true; end if;
  update golf_trips set folder_id = p_folder, updated_at = now() where id = p_trip;
  perform public.drop_empty_trip_folder(v_old);
  return true;
end;
$$;

-- Trip History → Remove from history: the trip gets a folder of its own, named after it. The folder organizer only.
-- True when moved or already alone.
create or replace function public.move_trip_out_of_folder(p_profile uuid, p_trip uuid)
returns boolean language plpgsql security definer set search_path = public as $$
declare v_trip record; v_new uuid;
begin
  select t.id, t.name, t.folder_id into v_trip from golf_trips t join trip_folders f on f.id = t.folder_id
  where t.id = p_trip and f.created_by = p_profile;
  if not found then return false; end if;
  if not exists (select 1 from golf_trips where folder_id = v_trip.folder_id and id <> p_trip) then return true; end if;
  insert into trip_folders (name, created_by) values (left(trim(v_trip.name), 120), coalesce(
    (select m.profile_id from golf_trip_members m where m.golf_trip_id = p_trip and m.role = 'organizer' and m.profile_id is not null limit 1), p_profile))
  returning id into v_new;
  update golf_trips set folder_id = v_new, updated_at = now() where id = p_trip;
  return true;
end;
$$;

-- Trip Settings → Edition name: this one year's label ("2027"). The trip's organizer; 1 to 40 characters.
create or replace function public.set_trip_edition_name(p_profile uuid, p_trip uuid, p_edition text)
returns boolean language plpgsql security definer set search_path = public as $$
begin
  if length(trim(coalesce(p_edition, ''))) not between 1 and 40 then return false; end if;
  update golf_trips t set edition_name = trim(p_edition), updated_at = now()
  where t.id = p_trip and exists (select 1 from golf_trip_members m where m.golf_trip_id = t.id and m.profile_id = p_profile
      and m.role = 'organizer' and m.invitation_status = 'accepted');
  return found;
end;
$$;

-- Trip Settings → General (golf_trip_details.sql, same signature): Trip name now also renames the FOLDER, shared by
-- every edition, when the caller is the folder's organizer. This edition's own name follows it; older editions keep theirs.
create or replace function public.update_golf_trip_details(
  p_profile uuid, p_trip uuid, p_name text, p_destination text,
  p_latitude double precision, p_longitude double precision, p_place_id text, p_flight_plan text
) returns boolean
language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from golf_trip_members where golf_trip_id = p_trip and profile_id = p_profile
      and role = 'organizer' and invitation_status = 'accepted') then
    raise exception 'Only the organizer can change trip details.' using errcode = '42501';
  end if;
  if length(trim(coalesce(p_name, ''))) not between 1 and 120 or length(trim(coalesce(p_destination, ''))) not between 1 and 200
    or p_flight_plan not in ('yes', 'no', 'undecided') or (p_latitude is null) <> (p_longitude is null) then
    raise exception 'Invalid trip details.' using errcode = '22023';
  end if;
  update golf_trips set name = trim(p_name), destination = trim(p_destination),
    latitude = p_latitude, longitude = p_longitude, external_place_id = nullif(trim(p_place_id), ''),
    flight_plan = p_flight_plan, updated_at = now()
    where id = p_trip;
  if not found then return false; end if;
  update trip_folders f set name = trim(p_name), updated_at = now()
  from golf_trips t where t.id = p_trip and f.id = t.folder_id and f.created_by = p_profile;
  return true;
end;
$$;

-- Join link (golf_trip_join_links.sql, same signature): a retired trip has no join link (null), instead of failing
-- when the link would be refreshed.
create or replace function public.golf_trip_join_code(p_profile uuid, p_trip uuid, p_new_code text)
returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_trip golf_trips;
begin
  if not is_golf_trip_member(p_trip, p_profile) or public.golf_trip_is_retired(p_trip) then
    return null;
  end if;
  select * into v_trip from golf_trips where id = p_trip for update;
  if v_trip.join_code is null or v_trip.join_code_expires_at is null or v_trip.join_code_expires_at <= now() + interval '5 minutes' then
    update golf_trips set join_code = p_new_code, join_code_expires_at = now() + interval '30 minutes'
    where id = p_trip returning * into v_trip;
  end if;
  return jsonb_build_object('code', v_trip.join_code, 'expiresAt', v_trip.join_code_expires_at);
end;
$$;

-- My Trips list: every existing field, plus retiredAt and the folder (only editions I'm on are ever listed).
create or replace function public.list_my_golf_trips(p_profile uuid)
returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object(
      'id', t.id, 'name', t.name, 'destination', t.destination, 'startDate', t.start_date, 'endDate', t.end_date,
      'status', t.status, 'expectedTravelerCount', t.expected_traveler_count,
      'memberCount', (select count(*) from golf_trip_members x where x.golf_trip_id = t.id and x.profile_id is not null and x.invitation_status = 'accepted'),
      'role', m.role,
      'retiredAt', t.retired_at,
      'folderId', t.folder_id, 'folderName', coalesce(f.name, t.name), 'editionName', t.edition_name,
      'folderOrganizer', coalesce(f.created_by = p_profile, false)
    ) order by t.start_date, t.created_at), '[]'::jsonb)
  from golf_trip_members m join golf_trips t on t.id = m.golf_trip_id left join trip_folders f on f.id = t.folder_id
  where m.profile_id = p_profile;
$$;

revoke all on function public.retired_trip_bypass() from public, anon, authenticated;
revoke all on function public.golf_trip_join_code(uuid, uuid, text) from public, anon, authenticated;
grant execute on function public.golf_trip_join_code(uuid, uuid, text) to service_role;
revoke all on function public.retired_trip_unfrozen_tables() from public, anon, authenticated;
revoke all on function public.golf_trip_is_retired(uuid) from public, anon, authenticated;
revoke all on function public.refuse_retired_trip_write() from public, anon, authenticated;
revoke all on function public.refuse_retired_trip_change() from public, anon, authenticated;
revoke all on function public.delete_golf_trip(uuid, uuid) from public, anon, authenticated;
revoke all on function public.list_my_golf_trips(uuid) from public, anon, authenticated;
revoke all on function public.assign_trip_folder() from public, anon, authenticated;
revoke all on function public.drop_empty_trip_folder(uuid) from public, anon, authenticated;
revoke all on function public.create_golf_trip_in_folder(uuid, jsonb, uuid) from public, anon, authenticated;
revoke all on function public.move_trip_into_folder(uuid, uuid, uuid) from public, anon, authenticated;
revoke all on function public.move_trip_out_of_folder(uuid, uuid) from public, anon, authenticated;
revoke all on function public.set_trip_edition_name(uuid, uuid, text) from public, anon, authenticated;
revoke all on function public.update_golf_trip_details(uuid, uuid, text, text, double precision, double precision, text, text) from public, anon, authenticated;
grant execute on function public.delete_golf_trip(uuid, uuid) to service_role;
grant execute on function public.list_my_golf_trips(uuid) to service_role;
grant execute on function public.create_golf_trip_in_folder(uuid, jsonb, uuid) to service_role;
grant execute on function public.move_trip_into_folder(uuid, uuid, uuid) to service_role;
grant execute on function public.move_trip_out_of_folder(uuid, uuid) to service_role;
grant execute on function public.set_trip_edition_name(uuid, uuid, text) to service_role;
grant execute on function public.update_golf_trip_details(uuid, uuid, text, text, double precision, double precision, text, text) to service_role;

commit;

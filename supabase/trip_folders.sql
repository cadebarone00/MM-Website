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

-- Row trigger for content tables: finds the row's trip (golf_trip_id, else golf_trip_round_id, else a scoring group's
-- group_id) and refuses the write when the trip is retired. Writes made by another trigger or a foreign-key cascade
-- (pg_trigger_depth() > 1, e.g. a deleted profile nulling profile_id) are allowed.
create or replace function public.refuse_retired_trip_write()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_row jsonb := to_jsonb(case when tg_op = 'DELETE' then old else new end);
  v_trip uuid;
begin
  if pg_trigger_depth() > 1 then return case when tg_op = 'DELETE' then old else new end; end if;
  if v_row ? 'golf_trip_id' then
    v_trip := (v_row->>'golf_trip_id')::uuid;
  elsif v_row ? 'golf_trip_round_id' then
    select r.golf_trip_id into v_trip from golf_trip_rounds r where r.id = (v_row->>'golf_trip_round_id')::uuid;
  elsif v_row ? 'group_id' then
    select coalesce(g.golf_trip_id, r.golf_trip_id) into v_trip
    from scoring_groups g left join golf_trip_rounds r on r.id = g.golf_trip_round_id where g.id = (v_row->>'group_id')::uuid;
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
  if old.retired_at is null or pg_trigger_depth() > 1 then return case when tg_op = 'DELETE' then old else new end; end if;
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
        or (c.column_name = 'group_id' and c.table_name in ('hole_score_entries', 'scoring_group_players')))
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

-- My Trips list, now with retiredAt (every existing field kept).
create or replace function public.list_my_golf_trips(p_profile uuid)
returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object(
      'id', t.id, 'name', t.name, 'destination', t.destination, 'startDate', t.start_date, 'endDate', t.end_date,
      'status', t.status, 'expectedTravelerCount', t.expected_traveler_count,
      'memberCount', (select count(*) from golf_trip_members x where x.golf_trip_id = t.id and x.profile_id is not null and x.invitation_status = 'accepted'),
      'role', m.role,
      'retiredAt', t.retired_at
    ) order by t.start_date, t.created_at), '[]'::jsonb)
  from golf_trip_members m join golf_trips t on t.id = m.golf_trip_id
  where m.profile_id = p_profile;
$$;

revoke all on function public.retired_trip_unfrozen_tables() from public, anon, authenticated;
revoke all on function public.golf_trip_is_retired(uuid) from public, anon, authenticated;
revoke all on function public.refuse_retired_trip_write() from public, anon, authenticated;
revoke all on function public.refuse_retired_trip_change() from public, anon, authenticated;
revoke all on function public.delete_golf_trip(uuid, uuid) from public, anon, authenticated;
revoke all on function public.list_my_golf_trips(uuid) from public, anon, authenticated;
grant execute on function public.delete_golf_trip(uuid, uuid) to service_role;
grant execute on function public.list_my_golf_trips(uuid) to service_role;

commit;

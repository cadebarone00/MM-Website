-- supabase/course_map_features.sql
-- The Balata Course Library's own map data (spec: docs/superpowers/specs/2026-12-17-golf-gps-design.md).
-- Sits beside the course-data library (supabase/golf_course_data.sql) and never changes its rows.
--
-- What each table is for, in plain words:
--   course_map_features           shapes WE drew on a course (tee boxes, greens, tree areas, bush areas, …) over USGS photos.
--                                 100% Balata's. Never mixed into the OpenStreetMap rows (those are share-alike).
--   course_map_feature_revisions  every saved version of every shape, so nothing drawn is ever lost and any old
--                                 version can be brought back.
--   course_map_layers             per course and kind of shape: show OpenStreetMap's shapes ('osm') or ours ('balata').
--                                 Never a mix inside one kind. No row = OpenStreetMap's.
--   course_map_state              one counter per course that goes up on every change, so a phone knows when its
--                                 saved copy of the course is out of date. Also where the course is on the map
--                                 (our own pin), for courses whose imported record has no location.
--   course_scorecard_overrides    our fixes to a hole's par / stroke index / tee yardage, kept BESIDE the imported
--                                 scorecard (the imported numbers are never edited).
--
-- Access: no browser access at all. RLS is on with no policies; everything goes through the functions below, which
-- only the server's service-role key may call (lib/platform/golfGps/courseMap/courseMapStore.ts), behind the HQ admin check.
--
-- Prerequisites: supabase/golf_course_data.sql and supabase/player_rounds.sql already run.
-- Safe to run more than once. Undo: see the bottom of this file.

begin;

create table if not exists public.course_map_features (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.golf_courses(id) on delete cascade,
  kind text not null check (kind in ('tee', 'green', 'hole_line', 'fairway', 'bunker', 'water', 'penalty_area', 'trees', 'tree', 'bushes', 'cart_path', 'course_boundary', 'out_of_bounds')),
  -- GeoJSON-style geometry, positions as [lng, lat], full precision, exactly as drawn.
  geometry jsonb not null check (jsonb_typeof(geometry) = 'object'),
  -- Hole numbers this shape belongs to. Empty = the whole course. One shape can belong to several holes.
  holes integer[] not null default '{}',
  tee_set_keys text[],
  penalty_color text check (penalty_color in ('red', 'yellow')),
  -- Which photo it was drawn on, e.g. {"product":"USGSImageryOnly"}.
  imagery jsonb not null check (jsonb_typeof(imagery) = 'object'),
  revision integer not null default 1 check (revision >= 1),
  drawn_by uuid not null,
  drawn_at timestamptz not null default now(),
  updated_by uuid,
  updated_at timestamptz,
  deleted_at timestamptz,
  license text not null default 'balata'
);
create index if not exists course_map_features_course_idx on public.course_map_features (course_id) where deleted_at is null;

create table if not exists public.course_map_feature_revisions (
  feature_id uuid not null references public.course_map_features(id) on delete cascade,
  revision integer not null,
  snapshot jsonb not null,
  deleted boolean not null default false,
  saved_by uuid not null,
  saved_at timestamptz not null default now(),
  primary key (feature_id, revision)
);

create table if not exists public.course_map_layers (
  course_id uuid not null references public.golf_courses(id) on delete cascade,
  kind text not null check (kind in ('tee', 'green', 'hole_line', 'fairway', 'bunker', 'water', 'penalty_area', 'trees', 'tree', 'bushes', 'cart_path', 'course_boundary', 'out_of_bounds')),
  source text not null check (source in ('osm', 'balata')),
  set_by uuid not null,
  set_at timestamptz not null default now(),
  primary key (course_id, kind)
);

create table if not exists public.course_map_state (
  course_id uuid primary key references public.golf_courses(id) on delete cascade,
  version integer not null default 0
);
-- Where the course is: {"lat":..,"lng":..}, set in HQ. Null = use the imported course's own location, if it has one.
alter table public.course_map_state add column if not exists location jsonb
  check (location is null or (jsonb_typeof(location->'lat') = 'number' and jsonb_typeof(location->'lng') = 'number'));

create table if not exists public.course_scorecard_overrides (
  course_id uuid not null references public.golf_courses(id) on delete cascade,
  hole_number integer not null check (hole_number between 1 and 72),
  -- '' = the hole itself (par, stroke index). A tee set's key = that tee's yardage.
  tee_set_key text not null default '' check (length(tee_set_key) <= 80),
  par integer check (par between 2 and 7),
  stroke_index integer check (stroke_index between 1 and 72),
  yardage integer check (yardage between 1 and 999),
  updated_by uuid not null,
  updated_at timestamptz not null default now(),
  primary key (course_id, hole_number, tee_set_key)
);

-- Kinds added after the tables were first created ('bushes', 2026-12-17): bring the allowed list up to date on a
-- database that already has the tables. Safe to run again.
alter table public.course_map_features drop constraint if exists course_map_features_kind_check;
alter table public.course_map_features add constraint course_map_features_kind_check
  check (kind in ('tee', 'green', 'hole_line', 'fairway', 'bunker', 'water', 'penalty_area', 'trees', 'tree', 'bushes', 'cart_path', 'course_boundary', 'out_of_bounds''trees', 'tree', 'bushes', 'cart_path', 'course_boundary', 'out_of_bounds'));
alter table public.course_map_layers drop constraint if exists course_map_layers_kind_check;
alter table public.course_map_layers add constraint course_map_layers_kind_check
  check (kind in ('tee', 'green', 'hole_line', 'fairway', 'bunker', 'water', 'penalty_area', 'trees', 'tree', 'bushes', 'cart_path', 'course_boundary', 'out_of_bounds'));

-- The board counts player rounds per course by course_ref.
create index if not exists player_rounds_course_ref_idx on public.player_rounds (course_ref);

alter table public.course_map_features enable row level security;
alter table public.course_map_feature_revisions enable row level security;
alter table public.course_map_layers enable row level security;
alter table public.course_map_state enable row level security;
alter table public.course_scorecard_overrides enable row level security;
revoke all on public.course_map_features, public.course_map_feature_revisions, public.course_map_layers, public.course_map_state,
  public.course_scorecard_overrides from anon, authenticated;

-- One shape the way the server reads it.
create or replace function public.course_map_feature_json(f public.course_map_features)
returns jsonb
language sql stable set search_path = public, pg_temp as $$
  select jsonb_strip_nulls(jsonb_build_object(
    'id', f.id, 'kind', f.kind, 'source', 'balata', 'geometry', f.geometry, 'holes', to_jsonb(f.holes),
    'teeSetKeys', to_jsonb(f.tee_set_keys), 'penaltyColor', f.penalty_color, 'revision', f.revision,
    'drawnBy', f.drawn_by, 'drawnAt', f.drawn_at, 'imagery', f.imagery));
$$;

-- Counts a change to a course's map data.
create or replace function public.course_map_bump(p_course uuid)
returns void
language sql security definer set search_path = public, pg_temp as $$
  insert into course_map_state (course_id, version) values (p_course, 1)
  on conflict (course_id) do update set version = course_map_state.version + 1;
$$;

-- Keeps a copy of a shape's current version.
create or replace function public.course_map_snapshot(p_feature uuid, p_user uuid)
returns void
language sql security definer set search_path = public, pg_temp as $$
  insert into course_map_feature_revisions (feature_id, revision, snapshot, deleted, saved_by)
  select f.id, f.revision, course_map_feature_json(f), f.deleted_at is not null, p_user from course_map_features f where f.id = p_feature;
$$;

-- Everything we hold for one course: our shapes, the layer choices, the change counter, the scorecard fixes and the
-- "GPS scoring ready" switch. The switch's column is added by supabase/course_gps_scoring_ready.sql; it is read by name
-- from the row (to_jsonb), so this file still runs before that one, and running it again keeps the switch.
-- WARNING: get_course_map is defined in TWO files, here and in supabase/course_gps_scoring_ready.sql. The two bodies
-- must stay identical: change both or neither (courseMapStore.test.ts fails if they differ).
create or replace function public.get_course_map(p_course uuid)
returns jsonb
language sql stable security definer set search_path = public, pg_temp as $$
  select jsonb_build_object(
    'features', coalesce((select jsonb_agg(course_map_feature_json(f) order by f.drawn_at, f.id)
      from course_map_features f where f.course_id = p_course and f.deleted_at is null), '[]'::jsonb),
    'layers', coalesce((select jsonb_object_agg(l.kind, l.source) from course_map_layers l where l.course_id = p_course), '{}'::jsonb),
    'version', coalesce((select s.version from course_map_state s where s.course_id = p_course), 0),
    'scorecardOverrides', coalesce((select jsonb_agg(jsonb_strip_nulls(jsonb_build_object(
        'holeNumber', o.hole_number, 'teeSetKey', o.tee_set_key, 'par', o.par, 'strokeIndex', o.stroke_index, 'yardage', o.yardage))
        order by o.hole_number, o.tee_set_key)
      from course_scorecard_overrides o where o.course_id = p_course), '[]'::jsonb),
    'gpsScoringReady', coalesce((select (to_jsonb(s)->>'gps_scoring_ready')::boolean from course_map_state s where s.course_id = p_course), false))
    || coalesce((select jsonb_build_object('location', s.location) from course_map_state s where s.course_id = p_course and s.location is not null), '{}'::jsonb);
$$;

-- Saves a new shape, or a new version of one (p_feature has "id"). Refuses when that kind is still OpenStreetMap's
-- on this course (course_map_layer_is_osm), when the shape doesn't exist (course_map_not_found), or when someone
-- else saved it first (course_map_stale_revision: "expectedRevision" no longer matches).
create or replace function public.save_course_map_feature(p_course uuid, p_feature jsonb, p_user uuid)
returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_kind text := p_feature->>'kind';
  v_holes integer[] := array(select value::integer from jsonb_array_elements_text(coalesce(p_feature->'holes', '[]'::jsonb)));
  v_tees text[] := case when jsonb_typeof(p_feature->'teeSetKeys') = 'array' then array(select jsonb_array_elements_text(p_feature->'teeSetKeys')) end;
  v_row course_map_features;
begin
  if not exists (select 1 from course_map_layers where course_id = p_course and kind = v_kind and source = 'balata') then
    raise exception 'course_map_layer_is_osm';
  end if;
  if p_feature ? 'id' then
    select * into v_row from course_map_features where id = (p_feature->>'id')::uuid and course_id = p_course and deleted_at is null for update;
    if not found then raise exception 'course_map_not_found'; end if;
    if p_feature ? 'expectedRevision' and (p_feature->>'expectedRevision')::integer <> v_row.revision then
      raise exception 'course_map_stale_revision';
    end if;
    update course_map_features set kind = v_kind, geometry = p_feature->'geometry', holes = v_holes, tee_set_keys = v_tees,
      penalty_color = p_feature->>'penaltyColor', imagery = p_feature->'imagery', revision = revision + 1, updated_by = p_user, updated_at = now()
      where id = v_row.id returning * into v_row;
  else
    insert into course_map_features (course_id, kind, geometry, holes, tee_set_keys, penalty_color, imagery, drawn_by)
      values (p_course, v_kind, p_feature->'geometry', v_holes, v_tees, p_feature->>'penaltyColor', p_feature->'imagery', p_user)
      returning * into v_row;
  end if;
  perform course_map_snapshot(v_row.id, p_user);
  perform course_map_bump(p_course);
  return course_map_feature_json(v_row);
end;
$$;

-- Removes a shape from the map. Its history stays, so it can be restored.
create or replace function public.delete_course_map_feature(p_feature uuid, p_user uuid)
returns void
language plpgsql security definer set search_path = public, pg_temp as $$
declare v_course uuid;
begin
  update course_map_features set deleted_at = now(), revision = revision + 1, updated_by = p_user, updated_at = now()
    where id = p_feature and deleted_at is null returning course_id into v_course;
  if v_course is null then raise exception 'course_map_not_found'; end if;
  perform course_map_snapshot(p_feature, p_user);
  perform course_map_bump(v_course);
end;
$$;

-- A shape's saved versions, oldest first.
create or replace function public.get_course_map_feature_revisions(p_feature uuid)
returns jsonb
language sql stable security definer set search_path = public, pg_temp as $$
  select coalesce(jsonb_agg(jsonb_build_object('revision', r.revision, 'savedAt', r.saved_at, 'savedBy', r.saved_by, 'deleted', r.deleted) order by r.revision), '[]'::jsonb)
  from course_map_feature_revisions r where r.feature_id = p_feature;
$$;

-- Brings an old version of a shape back as its newest version (also un-deletes it).
create or replace function public.restore_course_map_feature(p_feature uuid, p_revision integer, p_user uuid)
returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_old jsonb;
  v_row course_map_features;
begin
  select snapshot into v_old from course_map_feature_revisions where feature_id = p_feature and revision = p_revision;
  if v_old is null then raise exception 'course_map_not_found'; end if;
  update course_map_features set geometry = v_old->'geometry',
    holes = array(select value::integer from jsonb_array_elements_text(coalesce(v_old->'holes', '[]'::jsonb))),
    tee_set_keys = case when jsonb_typeof(v_old->'teeSetKeys') = 'array' then array(select jsonb_array_elements_text(v_old->'teeSetKeys')) end,
    penalty_color = v_old->>'penaltyColor', imagery = v_old->'imagery', deleted_at = null,
    revision = revision + 1, updated_by = p_user, updated_at = now()
    where id = p_feature returning * into v_row;
  if not found then raise exception 'course_map_not_found'; end if;
  perform course_map_snapshot(p_feature, p_user);
  perform course_map_bump(v_row.course_id);
  return course_map_feature_json(v_row);
end;
$$;

-- Chooses whose shapes a course shows for one kind: OpenStreetMap's or ours. Our stored shapes are never deleted by this.
create or replace function public.set_course_map_layer(p_course uuid, p_kind text, p_source text, p_user uuid)
returns void
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  insert into course_map_layers (course_id, kind, source, set_by) values (p_course, p_kind, p_source, p_user)
  on conflict (course_id, kind) do update set source = excluded.source, set_by = excluded.set_by, set_at = now();
  perform course_map_bump(p_course);
end;
$$;

-- Sets where the course is on the map (our own pin; the imported course row is not touched).
create or replace function public.set_course_map_location(p_course uuid, p_lat double precision, p_lng double precision, p_user uuid)
returns void
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if p_lat is null or p_lng is null or p_lat not between -90 and 90 or p_lng not between -180 and 180 then
    raise exception 'course_map_bad_location';
  end if;
  perform course_map_bump(p_course);
  update course_map_state set location = jsonb_build_object('lat', p_lat, 'lng', p_lng) where course_id = p_course;
end;
$$;

-- Saves our fix for a hole (tee_set_key '') or for one tee's yardage. Sending no numbers removes the fix.
create or replace function public.save_course_scorecard_override(p_course uuid, p_override jsonb, p_user uuid)
returns void
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_hole integer := (p_override->>'holeNumber')::integer;
  v_tee text := coalesce(p_override->>'teeSetKey', '');
  v_par integer := (p_override->>'par')::integer;
  v_index integer := (p_override->>'strokeIndex')::integer;
  v_yardage integer := (p_override->>'yardage')::integer;
begin
  if v_par is null and v_index is null and v_yardage is null then
    delete from course_scorecard_overrides where course_id = p_course and hole_number = v_hole and tee_set_key = v_tee;
  else
    insert into course_scorecard_overrides (course_id, hole_number, tee_set_key, par, stroke_index, yardage, updated_by)
      values (p_course, v_hole, v_tee, v_par, v_index, v_yardage, p_user)
    on conflict (course_id, hole_number, tee_set_key) do update
      set par = excluded.par, stroke_index = excluded.stroke_index, yardage = excluded.yardage, updated_by = excluded.updated_by, updated_at = now();
  end if;
  perform course_map_bump(p_course);
end;
$$;

-- The coverage board, in one call: every library course with how many player rounds were played there (by library
-- ref or GolfCourseAPI id), what each hole has (a scorecard yardage, a mapped tee, a mapped green, counting our
-- yardage fixes), the layer choices, and which holes our own shapes cover.
create or replace function public.list_course_library_coverage()
returns jsonb
language sql stable security definer set search_path = public, pg_temp as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', c.id, 'name', c.name, 'city', c.address->>'city', 'state', c.address->>'state', 'holeCount', c.hole_count,
    'playerRounds', (select count(*) from player_rounds r where r.course_ref = 'maroon:' || c.id::text
      or r.course_ref in (select e.external_id from golf_course_external_ids e where e.course_id = c.id and e.provider = 'golf_course_api')),
    'holes', coalesce((select jsonb_agg(jsonb_build_object(
        'number', h.number,
        'yards', exists (select 1 from golf_hole_tees t where t.hole_id = h.id and t.yardage is not null)
          or exists (select 1 from course_scorecard_overrides o where o.course_id = c.id and o.hole_number = h.number and o.yardage is not null),
        'tee', exists (select 1 from golf_hole_tees t where t.hole_id = h.id and t.location is not null),
        'green', exists (select 1 from golf_hole_features f where f.hole_id = h.id and f.kind = 'green')
      ) order by h.number) from golf_holes h where h.course_id = c.id), '[]'::jsonb),
    'layers', coalesce((select jsonb_object_agg(l.kind, l.source) from course_map_layers l where l.course_id = c.id), '{}'::jsonb),
    'balata', coalesce((select jsonb_agg(jsonb_build_object('kind', f.kind, 'holes', to_jsonb(f.holes)) order by f.drawn_at, f.id)
      from course_map_features f where f.course_id = c.id and f.deleted_at is null), '[]'::jsonb)
  ) order by c.name, c.id), '[]'::jsonb)
  from golf_courses c;
$$;

revoke all on function public.course_map_feature_json(public.course_map_features) from public, anon, authenticated;
revoke all on function public.course_map_bump(uuid) from public, anon, authenticated;
revoke all on function public.course_map_snapshot(uuid, uuid) from public, anon, authenticated;
revoke all on function public.get_course_map(uuid) from public, anon, authenticated;
grant execute on function public.get_course_map(uuid) to service_role;
revoke all on function public.save_course_map_feature(uuid, jsonb, uuid) from public, anon, authenticated;
grant execute on function public.save_course_map_feature(uuid, jsonb, uuid) to service_role;
revoke all on function public.delete_course_map_feature(uuid, uuid) from public, anon, authenticated;
grant execute on function public.delete_course_map_feature(uuid, uuid) to service_role;
revoke all on function public.get_course_map_feature_revisions(uuid) from public, anon, authenticated;
grant execute on function public.get_course_map_feature_revisions(uuid) to service_role;
revoke all on function public.restore_course_map_feature(uuid, integer, uuid) from public, anon, authenticated;
grant execute on function public.restore_course_map_feature(uuid, integer, uuid) to service_role;
revoke all on function public.set_course_map_layer(uuid, text, text, uuid) from public, anon, authenticated;
grant execute on function public.set_course_map_layer(uuid, text, text, uuid) to service_role;
revoke all on function public.set_course_map_location(uuid, double precision, double precision, uuid) from public, anon, authenticated;
grant execute on function public.set_course_map_location(uuid, double precision, double precision, uuid) to service_role;
revoke all on function public.save_course_scorecard_override(uuid, jsonb, uuid) from public, anon, authenticated;
grant execute on function public.save_course_scorecard_override(uuid, jsonb, uuid) to service_role;
revoke all on function public.list_course_library_coverage() from public, anon, authenticated;
grant execute on function public.list_course_library_coverage() to service_role;

commit;

notify pgrst, 'reload schema';

-- Undo (deletes every shape we drew and every scorecard fix):
--   drop function if exists public.list_course_library_coverage();
--   drop function if exists public.save_course_scorecard_override(uuid, jsonb, uuid);
--   drop function if exists public.set_course_map_location(uuid, double precision, double precision, uuid);
--   drop function if exists public.set_course_map_layer(uuid, text, text, uuid);
--   drop function if exists public.restore_course_map_feature(uuid, integer, uuid);
--   drop function if exists public.get_course_map_feature_revisions(uuid);
--   drop function if exists public.delete_course_map_feature(uuid, uuid);
--   drop function if exists public.save_course_map_feature(uuid, jsonb, uuid);
--   drop function if exists public.get_course_map(uuid);
--   drop function if exists public.course_map_snapshot(uuid, uuid);
--   drop function if exists public.course_map_bump(uuid);
--   drop function if exists public.course_map_feature_json(public.course_map_features);
--   drop table if exists public.course_scorecard_overrides, public.course_map_state, public.course_map_layers,
--     public.course_map_feature_revisions, public.course_map_features;
--   drop index if exists public.player_rounds_course_ref_idx;

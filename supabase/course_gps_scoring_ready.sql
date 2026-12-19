-- supabase/course_gps_scoring_ready.sql
-- The per-course "GPS scoring ready" switch in HQ → Courses (spec: docs/superpowers/specs/2026-12-18-gps-scoring-design.md).
-- Off by default. An admin turns it on once a course is fully drawn (the website checks that before saving "on");
-- tees and pins on a round, and GPS scoring in the app, work only on a course with the switch on.
--
-- What it adds, in plain words:
--   course_map_state.gps_scoring_ready   the saved switch, one per course.
--   set_course_gps_scoring_ready         turns it on or off (and counts the change, so phones reload the course).
--   get_course_map                       now also hands back "gpsScoringReady".
--
-- Access: same as supabase/course_map_features.sql. No browser access; only the server's service-role key may call
-- the functions, behind the HQ admin check (lib/platform/golfGps/courseMap/courseMapStore.ts).
--
-- Prerequisites: supabase/course_map_features.sql already run.
-- Safe to run more than once. Undo: see the bottom of this file.

begin;

alter table public.course_map_state add column if not exists gps_scoring_ready boolean not null default false;

-- Everything we hold for one course (same as in course_map_features.sql, which reads the switch the same way, so
-- running that file again keeps it).
-- WARNING: get_course_map is defined in TWO files, here and in supabase/course_map_features.sql. The two bodies must
-- stay identical: change both or neither (courseMapStore.test.ts fails if they differ).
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

-- Turns the switch on or off. The website checks the course is fully drawn before it asks for "on".
create or replace function public.set_course_gps_scoring_ready(p_course_id uuid, p_ready boolean)
returns void
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if p_course_id is null or p_ready is null then
    raise exception 'course_map_bad_gps_scoring' using errcode = '22023';
  end if;
  if not exists (select 1 from golf_courses where id = p_course_id) then
    raise exception 'course_map_not_found' using errcode = 'P0002';
  end if;
  perform course_map_bump(p_course_id);
  update course_map_state set gps_scoring_ready = p_ready where course_id = p_course_id;
end;
$$;

revoke all on function public.get_course_map(uuid) from public, anon, authenticated;
grant execute on function public.get_course_map(uuid) to service_role;
revoke all on function public.set_course_gps_scoring_ready(uuid, boolean) from public, anon, authenticated;
grant execute on function public.set_course_gps_scoring_ready(uuid, boolean) to service_role;

commit;

notify pgrst, 'reload schema';

-- Undo (every course goes back to "not ready"; run supabase/course_map_features.sql again afterwards):
--   drop function if exists public.set_course_gps_scoring_ready(uuid, boolean);
--   alter table public.course_map_state drop column if exists gps_scoring_ready;

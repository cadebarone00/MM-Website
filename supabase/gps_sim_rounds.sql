-- supabase/gps_sim_rounds.sql
-- Phone simulator -> Play a Round (project_specs.md, "Phone simulator -> Play a Round", owner 2026-12-20).
-- What it adds:
-- * gps_sim_rounds: ONE pretend round per account, sent from the app's GPS Scoring simulator (Building blocks ->
--   Simulators) so it can be watched in the 3D course in HQ. It is kept completely apart from real rounds: nothing
--   here is ever a score, a stat or part of a trip. Each hole holds the same thing a real GPS-scored hole holds
--   (its tee, its pin and its shots).
-- * save_gps_sim_hole: saves one hole into my simulator round (the same hole again replaces it; a different course
--   starts the round over). The server calls it with the signed-in person's id (service-role key only).
-- Reading and clearing are plain reads and deletes of my own row, done by the server with the service-role key.
--
-- How to run: the owner pastes this whole file into Supabase -> SQL Editor and presses Run.
-- Prerequisites: none. Adds only; changes and deletes nothing that is already there. Safe to run more than once.

begin;

create table if not exists public.gps_sim_rounds (
  profile_id uuid primary key,
  course_ref text not null check (char_length(course_ref) between 1 and 120),
  -- Hole number (as text) -> that hole's shots, exactly as the server checked them (lib/platform/golfGps/shots/parse.ts).
  holes jsonb not null default '{}'::jsonb check (jsonb_typeof(holes) = 'object'),
  updated_at timestamptz not null default now()
);
alter table public.gps_sim_rounds enable row level security;
revoke all on public.gps_sim_rounds from public, anon, authenticated;
grant select, insert, update, delete on public.gps_sim_rounds to service_role;

-- 42501 no profile, 22023 bad hole or course.
create or replace function public.save_gps_sim_hole(p_profile uuid, p_course text, p_hole integer, p_shots jsonb)
returns void
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if p_profile is null then raise exception 'Sign in first.' using errcode = '42501'; end if;
  if p_hole is null or p_hole < 1 or p_hole > 18 or p_shots is null then raise exception 'That hole isn''t valid.' using errcode = '22023'; end if;
  if p_course is null or char_length(p_course) < 1 or char_length(p_course) > 120 then raise exception 'That course isn''t valid.' using errcode = '22023'; end if;
  insert into gps_sim_rounds (profile_id, course_ref, holes)
  values (p_profile, p_course, jsonb_build_object(p_hole::text, p_shots))
  on conflict (profile_id) do update set
    -- The same course: this hole is added (or replaces itself). Another course: the round starts over with this hole.
    holes = case when gps_sim_rounds.course_ref = excluded.course_ref then gps_sim_rounds.holes || excluded.holes else excluded.holes end,
    course_ref = excluded.course_ref,
    updated_at = now();
end;
$$;
revoke all on function public.save_gps_sim_hole(uuid, text, integer, jsonb) from public, anon, authenticated;
grant execute on function public.save_gps_sim_hole(uuid, text, integer, jsonb) to service_role;

commit;

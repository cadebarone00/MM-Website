-- supabase/course_tournament_setups.sql
-- A course's saved tournament layout: the grandstands, tents, leaderboards and other pieces placed by hand in the
-- HQ 3D tab's Build panel (spec: docs/superpowers/specs/2026-12-19-tournament-builder-design.md).
--
-- What the table is for, in plain words:
--   course_tournament_setups   one row per course: the layout's name ("Maroon Masters"), its look, whether it is the
--                              course's official setup, whether it is shown by default, and the list of placed pieces
--                              (where each one is, which way it faces, how far it is raised or sunk, and a
--                              grandstand's own size and logos). "version" goes up on every save, so a page that
--                              was opened before someone else saved can't overwrite their work.
--
-- Access: no browser access at all. RLS is on with no policies; everything goes through the two functions below, which
-- only the server's service-role key may call (lib/platform/golfGps/courseMap/courseMapStore.ts), behind the HQ admin check.
--
-- Prerequisites: supabase/golf_course_data.sql already run.
-- Safe to run more than once. Undo: see the bottom of this file.

begin;

create table if not exists public.course_tournament_setups (
  course_id uuid primary key references public.golf_courses(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 60),
  theme text not null check (theme in ('maroonMasters', 'balata')),
  official boolean not null default true,
  show_by_default boolean not null default true,
  -- The placed pieces, exactly as the server checked them (lib/courseKit/tournamentSetup.ts).
  pieces jsonb not null default '[]'::jsonb check (jsonb_typeof(pieces) = 'array' and jsonb_array_length(pieces) <= 200),
  version integer not null default 1 check (version >= 1),
  updated_by uuid not null,
  updated_at timestamptz not null default now()
);

alter table public.course_tournament_setups enable row level security;
revoke all on public.course_tournament_setups from anon, authenticated;

-- The course's layout, or null when it has none.
create or replace function public.get_course_tournament_setup(p_course uuid)
returns jsonb
language sql stable security definer set search_path = public, pg_temp as $$
  select jsonb_build_object('name', s.name, 'theme', s.theme, 'official', s.official, 'show', s.show_by_default, 'pieces', s.pieces, 'version', s.version)
  from course_tournament_setups s where s.course_id = p_course;
$$;

-- Saves the whole layout. "expectedVersion" is the version the page loaded (0 = it saw no layout). When it no longer
-- matches, someone else saved in between and this save is refused (course_tournament_stale) instead of overwriting.
create or replace function public.save_course_tournament_setup(p_course uuid, p_setup jsonb, p_user uuid)
returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_expected integer := (p_setup->>'expectedVersion')::integer;
  v_current integer;
begin
  select s.version into v_current from course_tournament_setups s where s.course_id = p_course for update;
  if coalesce(v_current, 0) <> coalesce(v_expected, -1) then
    raise exception 'course_tournament_stale';
  end if;
  if v_current is null then
    insert into course_tournament_setups (course_id, name, theme, official, show_by_default, pieces, version, updated_by)
    values (p_course, p_setup->>'name', p_setup->>'theme', (p_setup->>'official')::boolean, (p_setup->>'show')::boolean, p_setup->'pieces', 1, p_user)
    on conflict (course_id) do nothing;
    if not found then
      raise exception 'course_tournament_stale';
    end if;
  else
    update course_tournament_setups set
      name = p_setup->>'name', theme = p_setup->>'theme', official = (p_setup->>'official')::boolean, show_by_default = (p_setup->>'show')::boolean,
      pieces = p_setup->'pieces', version = v_current + 1, updated_by = p_user, updated_at = now()
    where course_id = p_course;
  end if;
  return get_course_tournament_setup(p_course);
end;
$$;

revoke all on function public.get_course_tournament_setup(uuid) from public, anon, authenticated;
grant execute on function public.get_course_tournament_setup(uuid) to service_role;
revoke all on function public.save_course_tournament_setup(uuid, jsonb, uuid) from public, anon, authenticated;
grant execute on function public.save_course_tournament_setup(uuid, jsonb, uuid) to service_role;

commit;

notify pgrst, 'reload schema';

-- Undo (deletes every saved tournament layout):
--   drop function if exists public.save_course_tournament_setup(uuid, jsonb, uuid);
--   drop function if exists public.get_course_tournament_setup(uuid);
--   drop table if exists public.course_tournament_setups;

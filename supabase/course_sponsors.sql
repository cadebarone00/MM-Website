-- supabase/course_sponsors.sql
-- The sponsor list for the 3D course kit's sponsor spots: the names and artwork that can go on grandstand walls, tent
-- banners, leaderboards, TV towers and tee backdrops in the HQ 3D tab's Build panel
-- (spec: docs/superpowers/specs/2026-12-20-kit-sponsor-spots-design.md).
--
-- What this file makes, in plain words:
--   course_sponsors   one row per sponsor: its name, which picture file is its artwork, how wide and tall that picture
--                     is, and the panel color the artwork sits on. A course layout's pieces point at a sponsor by its id,
--                     so changing a sponsor's artwork here changes it on every course at once.
--   sponsor-art       a storage folder (bucket) for the artwork pictures. Anyone can LOOK at a picture in it (the 3D
--                     view has to load them), but only the server can add, replace or delete one: there are no upload
--                     rules for browsers. Pictures only: PNG, JPEG or WebP, up to 4 MB each.
--
-- Access: no browser access to the table at all. RLS is on with no policies; everything goes through the three
-- functions below, which only the server's service-role key may call
-- (lib/platform/golfGps/courseMap/courseMapStore.ts), behind the HQ admin check.
--
-- Prerequisites: supabase/golf_course_data.sql and supabase/course_tournament_setups.sql already run (the sponsor list
-- counts how many saved course layouts use each sponsor).
-- Safe to run more than once: nothing already saved is changed. Undo: see the bottom of this file.

begin;

create table if not exists public.course_sponsors (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 60),
  -- Where the artwork is inside the sponsor-art bucket, e.g. "<sponsor id>/<file id>.png".
  art_path text not null check (char_length(art_path) between 1 and 300),
  art_width integer not null check (art_width between 1 and 8192),
  art_height integer not null check (art_height between 1 and 8192),
  panel_color text not null default '#ffffff' check (panel_color ~ '^#[0-9a-f]{6}$'),
  updated_by uuid not null,
  updated_at timestamptz not null default now()
);

alter table public.course_sponsors enable row level security;
revoke all on public.course_sponsors from anon, authenticated;

-- The whole list, A to Z, each with how many saved course layouts have a piece showing it.
create or replace function public.list_course_sponsors()
returns jsonb
language sql stable security definer set search_path = public, pg_temp as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', s.id, 'name', s.name, 'artPath', s.art_path, 'artWidth', s.art_width, 'artHeight', s.art_height,
    'panelColor', s.panel_color, 'updatedAt', s.updated_at,
    'courses', (select count(*) from course_tournament_setups t
                where exists (select 1 from jsonb_array_elements(t.pieces) p where p->>'sponsor' = s.id::text))
  ) order by lower(s.name), s.id), '[]'::jsonb)
  from course_sponsors s;
$$;

-- Adds a sponsor (p_create true) or changes one. The server checks every field first. On a change, artwork fields left
-- out keep the current artwork; new artwork hands back the old file's path ("oldArtPath") so the server can delete it.
create or replace function public.save_course_sponsor(p_sponsor jsonb, p_user uuid, p_create boolean)
returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_id uuid := (p_sponsor->>'id')::uuid;
  v_old text;
  v_new_art boolean := p_sponsor ? 'artPath';
begin
  if p_create then
    insert into course_sponsors (id, name, art_path, art_width, art_height, panel_color, updated_by)
    values (v_id, p_sponsor->>'name', p_sponsor->>'artPath', (p_sponsor->>'artWidth')::integer, (p_sponsor->>'artHeight')::integer,
            p_sponsor->>'panelColor', p_user);
  else
    select s.art_path into v_old from course_sponsors s where s.id = v_id for update;
    if not found then
      raise exception 'course_sponsor_not_found';
    end if;
    update course_sponsors set
      name = p_sponsor->>'name', panel_color = p_sponsor->>'panelColor',
      art_path = case when v_new_art then p_sponsor->>'artPath' else art_path end,
      art_width = case when v_new_art then (p_sponsor->>'artWidth')::integer else art_width end,
      art_height = case when v_new_art then (p_sponsor->>'artHeight')::integer else art_height end,
      updated_by = p_user, updated_at = now()
    where id = v_id;
  end if;
  return jsonb_build_object(
    'sponsor', (select e from jsonb_array_elements(list_course_sponsors()) e where e->>'id' = v_id::text),
    'oldArtPath', case when v_new_art and v_old is distinct from p_sponsor->>'artPath' then v_old end);
end;
$$;

-- Removes a sponsor and hands back its artwork's path (null when there was no such sponsor). Pieces that showed it go
-- plain by themselves: the 3D view draws a sponsor it can't find as an empty panel.
create or replace function public.remove_course_sponsor(p_id uuid)
returns text
language sql volatile security definer set search_path = public, pg_temp as $$
  delete from course_sponsors where id = p_id returning art_path;
$$;

revoke all on function public.list_course_sponsors() from public, anon, authenticated;
grant execute on function public.list_course_sponsors() to service_role;
revoke all on function public.save_course_sponsor(jsonb, uuid, boolean) from public, anon, authenticated;
grant execute on function public.save_course_sponsor(jsonb, uuid, boolean) to service_role;
revoke all on function public.remove_course_sponsor(uuid) from public, anon, authenticated;
grant execute on function public.remove_course_sponsor(uuid) to service_role;

-- The artwork folder: public to look at, written only by the server (it has no browser upload rules).
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('sponsor-art', 'sponsor-art', true, 4194304, array['image/png', 'image/jpeg', 'image/webp'])
on conflict (id) do update set public = true, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

commit;

notify pgrst, 'reload schema';

-- Undo (deletes every sponsor; pieces that showed one go plain):
--   drop function if exists public.remove_course_sponsor(uuid);
--   drop function if exists public.save_course_sponsor(jsonb, uuid, boolean);
--   drop function if exists public.list_course_sponsors();
--   drop table if exists public.course_sponsors;
--   then in Supabase: Storage, the sponsor-art bucket, empty it and delete it.

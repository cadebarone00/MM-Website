-- supabase/golf_trip_import_round_edits.sql
-- Edit an imported trip's rounds (owner 2026-12-24, docs/superpowers/specs/2026-12-24-imported-trip-round-settings-design.md):
-- the change request may now carry `rounds` (a round's format, points per match, Nassau on/off and its split). Only the
-- trip's organizer may send those, like match winners and hole pars. Everything else is as golf_trip_import_edits.sql.
-- Prerequisites: golf_trip_import.sql, golf_trip_import_edits.sql. Safe to run more than once.
-- Undo: run golf_trip_import_edits.sql again.

begin;

-- p_changes: { scores: [...], matches: [{index, winner, nassau?}], pars?: [...], rounds?: [{round, format?, pointsPerMatch?, nassau?, nassauPoints?}] }
create or replace function public.update_imported_trip_results(p_profile uuid, p_trip uuid, p_revision integer, p_changes jsonb, p_results jsonb)
returns integer
language plpgsql security definer set search_path = public as $$
declare
  v_member golf_trip_members;
  v_saved golf_trip_imported_results;
begin
  select * into v_member from golf_trip_members
    where golf_trip_id = p_trip and profile_id = p_profile and invitation_status = 'accepted';
  select * into v_saved from golf_trip_imported_results where golf_trip_id = p_trip for update;
  if v_member.id is null or v_saved.golf_trip_id is null then
    raise exception 'Trip not found.' using errcode = '42501';
  end if;
  if jsonb_typeof(p_changes->'scores') <> 'array' or jsonb_typeof(p_changes->'matches') <> 'array' or jsonb_typeof(p_results) <> 'object'
      or (p_changes ? 'rounds' and jsonb_typeof(p_changes->'rounds') <> 'array') then
    raise exception 'Invalid change.' using errcode = '22023';
  end if;
  if v_member.role <> 'organizer' and (jsonb_array_length(p_changes->'matches') > 0
      or jsonb_array_length(coalesce(p_changes->'pars', '[]'::jsonb)) > 0
      or jsonb_array_length(coalesce(p_changes->'rounds', '[]'::jsonb)) > 0
      or exists (select 1 from jsonb_array_elements(p_changes->'scores') s where s->>'player' is distinct from v_member.id::text)) then
    raise exception 'You can only change your own scores.' using errcode = '42501';
  end if;
  if v_saved.revision <> p_revision then
    raise exception 'Someone else just changed these results. Reload and try again.' using errcode = '40001';
  end if;
  insert into golf_trip_imported_edits (golf_trip_id, member_id, changes, before, after)
    values (p_trip, v_member.id, p_changes, v_saved.results, p_results);
  update golf_trip_imported_results set results = p_results, revision = revision + 1 where golf_trip_id = p_trip;
  return v_saved.revision + 1;
end;
$$;
revoke all on function public.update_imported_trip_results(uuid, uuid, integer, jsonb, jsonb) from public, anon, authenticated;
grant execute on function public.update_imported_trip_results(uuid, uuid, integer, jsonb, jsonb) to service_role;

commit;

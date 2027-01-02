-- Co-organizers can do everything the organizer can (owner 2026-12-17, project_specs.md).
-- Only the organizer can still: delete the trip, hand the trip off, and add / remove the co-organizer.
--
-- Rewrites the live trip functions in place: every "is this the organizer?" check becomes
-- "is this the organizer OR the co-organizer?". Owner-only functions are not in the list.
-- Safe to run again: functions already changed are skipped. Run in Supabase -> SQL Editor.
--
-- 2027-01-02 (owner: "co-organizers can do anything organizers can, given and taken away by the assignment"):
-- RUN THIS FILE LAST, and again after running any other supabase/*.sql file. A later file that re-creates one of these
-- functions puts its organizer-only check back (trip_folders.sql did that to update_golf_trip_details, the Balata Live
-- files to set_live_visibility, golf_trip_match_selection_reopen.sql to the Match Selection reset).
-- Added: set_trip_edition_name, update_imported_trip_results, and an imported trip's lobby, claim code and player
-- links (those were the importer's only; now also the organizer and co-organizers).
-- Still the organizer's only: delete the trip, hand it off, add / remove co-organizers. Score appeals on an imported
-- trip still go to the person who imported it (they arrive as a message to that person).

do $do$
declare
  v_fn record;
  v_def text;
  v_new text;
  v_mark constant text := 'co.member_id from public.golf_trip_co_organizers co';
  v_names constant text[] := array[
    'apply_trip_regroup', 'can_decide_scorecard_correction', 'can_view_scorecard_corrections',
    'complete_golf_trip_team_draft', 'confirm_trip_round_pars', 'event_is_organizer', 'get_scorecard_corrections',
    'golf_override_stamp_actor', 'golf_trip_runs_rounds', 'invite_email_target', 'invite_golf_trip_member',
    'list_trip_corrections', 'make_golf_trip_team_draft_pick', 'organizer_set_trip_hole', 'regenerate_golf_trip_invite',
    'remove_golf_trip_member', 'reset_golf_trip_invite_code', 'reset_golf_trip_join_code', 'reset_golf_trip_team_draft',
    'save_golf_trip_match_selection', 'save_golf_trip_match_selection_box', 'save_golf_trip_setup',
    'set_golf_trip_co_captain', 'set_live_visibility', 'set_trip_attestation_required', 'set_trip_group_attesters',
    'set_trip_group_start_hole', 'set_trip_momentum_pars', 'set_trip_round_tee_rating', 'start_golf_trip_team_draft',
    'start_trip_group', 'start_trip_round_all', 'trip_organizer_edits_for', 'update_golf_trip_details',
    'set_trip_edition_name', 'update_imported_trip_results'
  ];
  -- Imported trips: the importer (golf_trips.created_by) OR anyone who runs the trip (organizer or co-organizer).
  v_imported constant text[] := array['imported_trip_claim_code', 'imported_trip_lobby', 'link_imported_trip_player'];
  v_runs constant text := 'golf_trip_runs_rounds(p_profile, p_trip)';
begin
  for v_fn in
    select p.oid, p.proname from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.proname = any(v_names)
  loop
    v_def := pg_get_functiondef(v_fn.oid);
    if position(v_mark in v_def) > 0 then continue; end if;
    -- m.role = 'organizer'  ->  (m.role = 'organizer' or m.id in (co-organizers))   (same for alias o.)
    v_new := regexp_replace(v_def, '(m|o)\.role\s*=\s*''organizer''',
      '(\1.role = ''organizer'' or \1.id in (select ' || v_mark || '))', 'g');
    -- role = 'organizer' on an unaliased golf_trip_members row
    v_new := regexp_replace(v_new, '([^a-z_.])role\s*=\s*''organizer''',
      '\1(golf_trip_members.role = ''organizer'' or golf_trip_members.id in (select ' || v_mark || '))', 'g');
    -- v_member.role <> 'organizer'  ->  not the organizer AND not a co-organizer
    v_new := regexp_replace(v_new, 'v_member\.role\s*<>\s*''organizer''',
      '(v_member.role <> ''organizer'' and v_member.id not in (select ' || v_mark || '))', 'g');
    if v_new <> v_def then
      begin
        execute v_new;
        raise notice 'co-organizer powers: updated %', v_fn.proname;
      exception when others then
        raise warning 'co-organizer powers: left % unchanged (%)', v_fn.proname, sqlerrm;
      end;
    end if;
  end loop;

  for v_fn in
    select p.oid, p.proname from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.proname = any(v_imported)
  loop
    v_def := pg_get_functiondef(v_fn.oid);
    if position(v_runs in v_def) > 0 then continue; end if;
    v_new := regexp_replace(v_def, '([^a-z_.])created_by\s*=\s*p_profile', '\1(created_by = p_profile or ' || v_runs || ')', 'g');
    if v_new <> v_def then
      begin
        execute v_new;
        raise notice 'co-organizer powers: updated %', v_fn.proname;
      exception when others then
        raise warning 'co-organizer powers: left % unchanged (%)', v_fn.proname, sqlerrm;
      end;
    end if;
  end loop;
end
$do$;

-- Foundation only: apply after tournament_field_lock.sql. The application must not expose the setting
-- until submission and attestation writes enforce its value in the same locked transaction.
begin;
alter table public.code_tournament_rounds add column if not exists attestation_required boolean not null default true;

create or replace function public.lock_code_tournament_attestation_setting() returns trigger
language plpgsql security definer set search_path=public as $$
begin
  if new.attestation_required is distinct from old.attestation_required and old.scoring_started_at is not null then
    raise exception 'Attestation cannot change after scoring starts.' using errcode='22023';
  end if;
  return new;
end $$;
drop trigger if exists tournament_attestation_setting_lock on public.code_tournament_rounds;
create trigger tournament_attestation_setting_lock before update of attestation_required on public.code_tournament_rounds
for each row execute function public.lock_code_tournament_attestation_setting();

create or replace function public.set_code_tournament_attestation_setting(p_organizer uuid, p_tournament uuid, p_round integer, p_required boolean)
returns void language plpgsql security definer set search_path=public as $$
declare v_organizer uuid; v_status text;
begin
  select organizer,status into v_organizer,v_status from code_tournaments where id=p_tournament for update;
  if not found or v_organizer is distinct from p_organizer then
    raise exception 'Only the organizer can change attestation.' using errcode='42501';
  end if;
  if v_status <> 'live' then raise exception 'This tournament has ended.' using errcode='22023'; end if;
  if p_required is null then raise exception 'Choose whether attestation is required.' using errcode='22023'; end if;
  perform 1 from code_tournament_rounds where tournament_id=p_tournament order by number for update;
  update code_tournament_rounds set attestation_required=p_required where tournament_id=p_tournament and number=p_round;
  if not found then raise exception 'Round not found.' using errcode='22023'; end if;
end $$;
revoke all on function public.lock_code_tournament_attestation_setting() from public,anon,authenticated;
revoke all on function public.set_code_tournament_attestation_setting(uuid,uuid,integer,boolean) from public,anon,authenticated;
grant execute on function public.set_code_tournament_attestation_setting(uuid,uuid,integer,boolean) to service_role;
create or replace function public.get_code_tournament(p_profile uuid, p_tournament uuid)
returns jsonb language sql stable security definer set search_path = public as $$
  select case when not code_tournament_is_member(p_profile, t.id) then null else jsonb_build_object(
    'id', t.id, 'code', t.code, 'name', t.name, 'organizer', t.organizer, 'organizerPlays', t.organizer_plays, 'scoring', t.scoring,
    'status', t.status, 'createdAt', t.created_at, 'cut', t.cut, 'isPublic', t.is_public, 'infoPdf', t.info_pdf,
    'rounds', (select coalesce(jsonb_agg(jsonb_build_object('number', r.number, 'setup', r.setup, 'date', r.round_date, 'scoringStartedAt', r.scoring_started_at, 'attestationRequired', r.attestation_required, 'teeSheet', r.tee_sheet, 'pinSheetPdf', r.pin_sheet_pdf) order by r.number), '[]'::jsonb)
               from code_tournament_rounds r where r.tournament_id = t.id),
    'players', (select coalesce(jsonb_agg(jsonb_build_object('profileId', p.profile_id, 'name', pr.display_name, 'username', pr.username, 'handicap', p.handicap) order by p.joined_at), '[]'::jsonb)
                from code_tournament_players p join profiles pr on pr.id = p.profile_id where p.tournament_id = t.id),
    'holes', (select coalesce(jsonb_agg(jsonb_build_object('profileId', h.profile_id, 'round', h.round, 'hole', h.hole, 'strokes', h.strokes)), '[]'::jsonb)
              from code_tournament_holes h where h.tournament_id = t.id),
    'attests', (select coalesce(jsonb_agg(jsonb_build_object('attester', a.attester_id, 'player', a.player_id, 'round', a.round, 'hole', a.hole, 'strokes', a.strokes)), '[]'::jsonb)
                from code_tournament_attests a where a.tournament_id = t.id),
    'cards', (select coalesce(jsonb_agg(jsonb_build_object('profileId', c.profile_id, 'round', c.round, 'submittedAt', c.submitted_at)), '[]'::jsonb)
              from code_tournament_cards c where c.tournament_id = t.id))
  end
  from code_tournaments t where t.id = p_tournament;
$$;

create or replace function public.submit_code_tournament_card_checked(p_profile uuid, p_tournament uuid, p_round integer, p_attester uuid, p_snapshot jsonb)
returns void language plpgsql security definer set search_path=public as $$
declare current_state jsonb; hole_count integer; required boolean;
begin
  perform 1 from code_tournaments where id=p_tournament for update;
  if not found then raise exception 'Tournament not found.' using errcode='P0002'; end if;
  -- Prior-round scores and the cut can affect assignments, so freeze all tournament rounds in a stable order.
  perform 1 from code_tournament_rounds where tournament_id=p_tournament order by number for update;
  select get_code_tournament(p_profile,p_tournament) into current_state;
  if current_state is null then raise exception 'You are not in this tournament.' using errcode='42501'; end if;
  if p_snapshot is null or current_state is distinct from p_snapshot then
    raise exception 'The tournament changed. Refresh your card and submit again.' using errcode='22023'; end if;
  select attestation_required into required from code_tournament_rounds where tournament_id=p_tournament and number=p_round;
  if required is null then raise exception 'Round not found.' using errcode='22023'; end if;
  if not required and p_attester is not null then raise exception 'Attestation is off for this round.' using errcode='22023'; end if;
  if required and p_attester is null then raise exception 'An assigned attester is required before submitting this card.' using errcode='22023'; end if;
  if p_attester=p_profile then raise exception 'You cannot attest your own card.' using errcode='22023'; end if;
  if p_attester is not null and not exists(select 1 from code_tournament_players where tournament_id=p_tournament and profile_id=p_attester) then
    raise exception 'The attester is no longer playing. Refresh your card.' using errcode='22023'; end if;
  select jsonb_array_length(setup #> '{course,par}') into hole_count from code_tournament_rounds where tournament_id=p_tournament and number=p_round;
  if hole_count is null then raise exception 'Round not found.' using errcode='22023'; end if;
  if (select count(*) from code_tournament_holes where tournament_id=p_tournament and round=p_round and profile_id=p_profile) <> hole_count then
    raise exception 'Enter a score on every hole first.' using errcode='22023'; end if;
  if p_attester is not null and exists(select 1 from generate_series(1,hole_count) h
    where (select strokes from code_tournament_holes where tournament_id=p_tournament and round=p_round and profile_id=p_profile and hole=h)
       is distinct from (select strokes from code_tournament_attests where tournament_id=p_tournament and round=p_round and player_id=p_profile and attester_id=p_attester and hole=h)) then
    raise exception 'Your attester scores do not match your card.' using errcode='22023'; end if;
  perform submit_code_tournament_card(p_profile,p_tournament,p_round);
end $$;

create or replace function public.set_code_tournament_attest_checked(p_attester uuid,p_tournament uuid,p_round integer,p_player uuid,p_hole integer,p_strokes integer,p_snapshot jsonb)
returns void language plpgsql security definer set search_path=public as $$
declare current_state jsonb;
begin
  perform 1 from code_tournaments where id=p_tournament for update;
  if not found then raise exception 'Tournament not found.' using errcode='P0002'; end if;
  perform 1 from code_tournament_rounds where tournament_id=p_tournament order by number for update;
  select get_code_tournament(p_attester,p_tournament) into current_state;
  if current_state is null then raise exception 'You are not in this tournament.' using errcode='42501'; end if;
  if p_snapshot is null or current_state is distinct from p_snapshot then
    raise exception 'The tournament changed. Refresh your card and try again.' using errcode='22023'; end if;
  if not exists(select 1 from code_tournament_rounds where tournament_id=p_tournament and number=p_round and attestation_required) then
    raise exception 'Attestation is off for this round.' using errcode='22023'; end if;
  perform set_code_tournament_attest(p_attester,p_tournament,p_round,p_player,p_hole,p_strokes);
end $$;

commit;

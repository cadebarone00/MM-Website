-- Apply after tournament_score_locks.sql and tournament_cuts.sql. Fix the playing field once a tournament starts;
-- allow account/tournament deletion cascades, which remain governed by the existing deletion rules.
begin;
alter table public.code_tournament_rounds add column if not exists scoring_started_at timestamptz;
update public.code_tournament_rounds r set scoring_started_at=now()
where scoring_started_at is null and (
  exists(select 1 from code_tournament_holes h where h.tournament_id=r.tournament_id and h.round=r.number)
  or exists(select 1 from code_tournament_attests a where a.tournament_id=r.tournament_id and a.round=r.number)
  or exists(select 1 from code_tournament_cards c where c.tournament_id=r.tournament_id and c.round=r.number));

create or replace function public.lock_code_tournament_scoring() returns trigger
language plpgsql security definer set search_path=public as $$
declare v_tournament uuid; v_round integer; v_player uuid; v_cut_after integer;
begin
  if tg_op='DELETE' and pg_trigger_depth()>1 then return old; end if;
  if tg_op='DELETE' then v_tournament:=old.tournament_id; v_round:=old.round;
    if tg_table_name='code_tournament_attests' then v_player:=old.player_id; else v_player:=old.profile_id; end if;
  else v_tournament:=new.tournament_id; v_round:=new.round;
    if tg_table_name='code_tournament_attests' then v_player:=new.player_id; else v_player:=new.profile_id; end if;
  end if;
  select (cut->>'after')::integer into v_cut_after from code_tournaments where id=v_tournament for update;
  perform 1 from code_tournament_rounds where tournament_id=v_tournament order by number for update;
  if tg_table_name <> 'code_tournament_cards' and exists(select 1 from code_tournament_cards where tournament_id=v_tournament and round=v_round and profile_id=v_player) then
    raise exception 'That card has already been submitted.' using errcode='22023';
  end if;
  if tg_table_name='code_tournament_holes' and v_cut_after is not null and v_round<=v_cut_after and
    exists(select 1 from code_tournament_rounds where tournament_id=v_tournament and number>v_cut_after and scoring_started_at is not null) then
    raise exception 'Scores used for the cut cannot change after an affected round starts.' using errcode='22023';
  end if;
  if tg_op<>'DELETE' and v_cut_after is not null and v_round>v_cut_after
    and not exists(select 1 from code_tournament_rounds where tournament_id=v_tournament and number=v_round and scoring_started_at is not null)
    and exists(select 1 from code_tournament_players p where p.tournament_id=v_tournament and not exists
      (select 1 from code_tournament_cards c where c.tournament_id=v_tournament and c.round=v_cut_after and c.profile_id=p.profile_id)) then
    raise exception 'All players must submit their cut-round cards before a later round starts.' using errcode='22023';
  end if;
  if tg_op<>'DELETE' then
    update code_tournament_rounds set scoring_started_at=now() where tournament_id=v_tournament and number=v_round and scoring_started_at is null;
    return new;
  end if;
  return old;
end $$;
create or replace function public.lock_code_tournament_tee_sheet() returns trigger
language plpgsql security definer set search_path=public as $$
begin
  if new.tee_sheet is distinct from old.tee_sheet and old.scoring_started_at is not null then
    raise exception 'Tee groups cannot change after scoring begins.' using errcode='22023';
  end if;
  return new;
end $$;
create or replace function public.lock_code_tournament_field() returns trigger language plpgsql security definer set search_path=public as $$
declare v_tournament uuid; started boolean;
begin
  if tg_op='DELETE' and pg_trigger_depth()>1 then return old; end if;
  if tg_op='DELETE' then v_tournament:=old.tournament_id; else v_tournament:=new.tournament_id; end if;
  perform 1 from code_tournaments where id=v_tournament for update;
  perform 1 from code_tournament_rounds where tournament_id=v_tournament order by number for update;
  select exists(select 1 from code_tournament_rounds where tournament_id=v_tournament and scoring_started_at is not null) into started;
  if started then
    if tg_op='DELETE' then raise exception 'Players cannot leave the field after scoring starts.' using errcode='22023'; end if;
    if tg_op='INSERT' and not exists(select 1 from code_tournament_players where tournament_id=v_tournament and profile_id=new.profile_id) then
      raise exception 'Players cannot join after scoring starts.' using errcode='22023'; end if;
    if tg_op='UPDATE' and (old.tournament_id,old.profile_id,old.handicap) is distinct from (new.tournament_id,new.profile_id,new.handicap) then
      raise exception 'The playing field and handicaps cannot change after scoring starts.' using errcode='22023'; end if;
  end if;
  if tg_op='DELETE' then return old; end if;
  return new;
end $$;
drop trigger if exists tournament_field_lock on public.code_tournament_players;
create trigger tournament_field_lock before insert or update or delete on public.code_tournament_players for each row execute function public.lock_code_tournament_field();

-- A cut can be set after earlier rounds, but cannot change after any affected later round starts.
create or replace function public.lock_code_tournament_cut() returns trigger language plpgsql security definer set search_path=public as $$
declare first_affected integer;
begin
  if new.cut is not distinct from old.cut then return new; end if;
  first_affected := least(coalesce((old.cut->>'after')::integer,2147483647),coalesce((new.cut->>'after')::integer,2147483647));
  perform 1 from code_tournament_rounds where tournament_id=old.id order by number for update;
  if exists(select 1 from code_tournament_rounds where tournament_id=old.id and number>first_affected and scoring_started_at is not null) then
    raise exception 'The cut cannot change after an affected round starts.' using errcode='22023'; end if;
  return new;
end $$;
drop trigger if exists tournament_cut_lock on public.code_tournaments;
create trigger tournament_cut_lock before update of cut on public.code_tournaments for each row execute function public.lock_code_tournament_cut();
create or replace function public.get_code_tournament(p_profile uuid, p_tournament uuid)
returns jsonb language sql stable security definer set search_path = public as $$
  select case when not code_tournament_is_member(p_profile, t.id) then null else jsonb_build_object(
    'id', t.id, 'code', t.code, 'name', t.name, 'organizer', t.organizer, 'organizerPlays', t.organizer_plays, 'scoring', t.scoring,
    'status', t.status, 'createdAt', t.created_at, 'cut', t.cut, 'isPublic', t.is_public, 'infoPdf', t.info_pdf,
    'rounds', (select coalesce(jsonb_agg(jsonb_build_object('number', r.number, 'setup', r.setup, 'date', r.round_date, 'scoringStartedAt', r.scoring_started_at, 'teeSheet', r.tee_sheet, 'pinSheetPdf', r.pin_sheet_pdf) order by r.number), '[]'::jsonb)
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

revoke all on function public.lock_code_tournament_field() from public,anon,authenticated;
revoke all on function public.lock_code_tournament_cut() from public,anon,authenticated;
commit;

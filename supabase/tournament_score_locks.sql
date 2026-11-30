-- Tournament score lock foundation. Apply after tournament_codes.sql, tournament_tee_sheets.sql,
-- and tournament_attests.sql. Does not replace the outside-transaction attestation comparison.
begin;
create or replace function public.lock_code_tournament_scoring() returns trigger
language plpgsql security definer set search_path = public as $$
declare v_tournament uuid; v_round integer; v_player uuid;
begin
  if tg_op='DELETE' and pg_trigger_depth()>1 then return old; end if;
  if tg_op='DELETE' then v_tournament:=old.tournament_id; v_round:=old.round;
    if tg_table_name='code_tournament_attests' then v_player:=old.player_id; else v_player:=old.profile_id; end if;
  else v_tournament:=new.tournament_id; v_round:=new.round;
    if tg_table_name='code_tournament_attests' then v_player:=new.player_id; else v_player:=new.profile_id; end if;
  end if;
  perform 1 from code_tournament_rounds where tournament_id=v_tournament and number=v_round for update;
  if tg_table_name <> 'code_tournament_cards' and exists(select 1 from code_tournament_cards where tournament_id=v_tournament and round=v_round and profile_id=v_player) then
    raise exception 'That card has already been submitted.' using errcode='22023';
  end if;
  if tg_op='DELETE' then return old; end if;
  return new;
end $$;
drop trigger if exists tournament_score_lock on public.code_tournament_holes;
create trigger tournament_score_lock before insert or update or delete on public.code_tournament_holes for each row execute function public.lock_code_tournament_scoring();
drop trigger if exists tournament_attest_lock on public.code_tournament_attests;
create trigger tournament_attest_lock before insert or update or delete on public.code_tournament_attests for each row execute function public.lock_code_tournament_scoring();
drop trigger if exists tournament_card_lock on public.code_tournament_cards;
create trigger tournament_card_lock before insert on public.code_tournament_cards for each row execute function public.lock_code_tournament_scoring();

create or replace function public.lock_code_tournament_tee_sheet() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.tee_sheet is distinct from old.tee_sheet and (
    exists(select 1 from code_tournament_holes h where h.tournament_id=old.tournament_id and h.round=old.number)
    or exists(select 1 from code_tournament_attests a where a.tournament_id=old.tournament_id and a.round=old.number)
    or exists(select 1 from code_tournament_cards c where c.tournament_id=old.tournament_id and c.round=old.number)
  ) then raise exception 'Tee groups cannot change after scoring begins.' using errcode='22023'; end if;
  return new;
end $$;
drop trigger if exists tournament_tee_sheet_lock on public.code_tournament_rounds;
create trigger tournament_tee_sheet_lock before update of tee_sheet on public.code_tournament_rounds for each row execute function public.lock_code_tournament_tee_sheet();
revoke all on function public.lock_code_tournament_scoring() from public,anon,authenticated;
revoke all on function public.lock_code_tournament_tee_sheet() from public,anon,authenticated;
commit;

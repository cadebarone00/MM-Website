-- Apply after tournament_score_locks.sql and tournament_attests.sql. The app server determines the player assigned
-- to the attester from p_snapshot; the snapshot and saved card are checked after locking the tournament and rounds.
begin;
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
  perform set_code_tournament_attest(p_attester,p_tournament,p_round,p_player,p_hole,p_strokes);
end $$;
revoke all on function public.set_code_tournament_attest_checked(uuid,uuid,integer,uuid,integer,integer,jsonb) from public,anon,authenticated;
grant execute on function public.set_code_tournament_attest_checked(uuid,uuid,integer,uuid,integer,integer,jsonb) to service_role;
commit;

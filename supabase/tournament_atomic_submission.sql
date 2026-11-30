-- Apply after tournament_score_locks.sql and tournament_attests.sql, and after any migration replacing submit_code_tournament_card.
-- The server computes the assigned attester from this exact tournament snapshot. All affected data is locked before
-- comparing the snapshot and saved scores. Never fall back to the unverified submission RPC.
begin;
create or replace function public.submit_code_tournament_card_checked(p_profile uuid, p_tournament uuid, p_round integer, p_attester uuid, p_snapshot jsonb)
returns void language plpgsql security definer set search_path=public as $$
declare current_state jsonb; hole_count integer;
begin
  perform 1 from code_tournaments where id=p_tournament for update;
  if not found then raise exception 'Tournament not found.' using errcode='P0002'; end if;
  -- Prior-round scores and the cut can affect assignments, so freeze all tournament rounds in a stable order.
  perform 1 from code_tournament_rounds where tournament_id=p_tournament order by number for update;
  select get_code_tournament(p_profile,p_tournament) into current_state;
  if current_state is null then raise exception 'You are not in this tournament.' using errcode='42501'; end if;
  if p_snapshot is null or current_state is distinct from p_snapshot then
    raise exception 'The tournament changed. Refresh your card and submit again.' using errcode='22023'; end if;
  if p_attester is null then raise exception 'An assigned attester is required before submitting this card.' using errcode='22023'; end if;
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
revoke all on function public.submit_code_tournament_card_checked(uuid,uuid,integer,uuid,jsonb) from public,anon,authenticated;
grant execute on function public.submit_code_tournament_card_checked(uuid,uuid,integer,uuid,jsonb) to service_role;
commit;

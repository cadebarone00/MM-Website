-- Trip attestation configuration foundation. Apply after golf_trip_group_initialization.sql,
-- golf_trip_start_round.sql and golf_trip_scoring_submission.sql. No app control uses this yet.
-- Keep the existing behavior for all existing rounds until optional-attestation submission is installed.
begin;
alter table public.golf_trip_rounds add column if not exists attestation_required boolean not null default true;

create or replace function public.set_trip_attestation_required(p_actor uuid, p_trip uuid, p_round integer, p_required boolean)
returns boolean language plpgsql security definer set search_path = public as $$
declare v_round golf_trip_rounds;
begin
  if p_required is null then raise exception 'Choose whether attestation is required.' using errcode='22023'; end if;
  if not exists(select 1 from golf_trip_members where golf_trip_id=p_trip and profile_id=p_actor and role='organizer' and invitation_status='accepted') then
    raise exception 'Only the organizer can change attestation.' using errcode='42501'; end if;
  select * into v_round from golf_trip_rounds where golf_trip_id=p_trip and round_number=p_round for update;
  if v_round.id is null then raise exception 'Round not found.' using errcode='P0002'; end if;
  -- Start and score writes hold their group row; wait before checking the whole round.
  perform 1 from scoring_groups where golf_trip_round_id=v_round.id order by id for update;
  if exists(select 1 from scoring_groups where golf_trip_round_id=v_round.id and (started_at is not null or assignments_locked_at is not null))
    or exists(select 1 from hole_score_entries e join scoring_groups g on g.id=e.group_id where g.golf_trip_round_id=v_round.id)
    or exists(select 1 from scoring_group_players p join scoring_groups g on g.id=p.group_id where g.golf_trip_round_id=v_round.id and p.submitted_at is not null)
    or exists(select 1 from scorecard_submissions s join scoring_groups g on g.id=s.group_id where g.golf_trip_round_id=v_round.id) then
    raise exception 'Attestation cannot change after the round starts.' using errcode='22023'; end if;
  update golf_trip_rounds set attestation_required=p_required where id=v_round.id;
  return p_required;
end $$;
revoke all on function public.set_trip_attestation_required(uuid,uuid,integer,boolean) from public,anon,authenticated;
grant execute on function public.set_trip_attestation_required(uuid,uuid,integer,boolean) to service_role;
commit;

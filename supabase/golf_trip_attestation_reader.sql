-- Apply after golf_trip_attestation_setting.sql and golf_trip_round_pars.sql; reapply if the reader is replaced.
begin;
create or replace function public.get_trip_round_scoring(p_profile uuid, p_trip uuid, p_round_number integer)
returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  v_round golf_trip_rounds;
begin
  if golf_trip_member_id(p_profile, p_trip) is null then return null; end if;
  select * into v_round from golf_trip_rounds where golf_trip_id = p_trip and round_number = p_round_number;
  if v_round.id is null then return null; end if;
  return jsonb_build_object(
    'roundId', v_round.id, 'roundNumber', v_round.round_number, 'attestationRequired', v_round.attestation_required,
    'pars', trip_round_pars_view(v_round),
    'groups', coalesce((select jsonb_agg(jsonb_build_object(
        'id', g.id, 'groupNumber', g.group_number, 'lockedAt', g.assignments_locked_at, 'startHole', g.start_hole,
        'players', (select jsonb_agg(jsonb_build_object(
            'profileId', p.profile_id, 'playOrder', p.play_order, 'side', p.side, 'attesterProfileId', p.attester_profile_id,
            'submittedAt', p.submitted_at,
            'displayName', coalesce((select m.display_name from golf_trip_members m where m.golf_trip_id = p_trip and m.profile_id = p.profile_id), 'Player'))
          order by p.play_order) from scoring_group_players p where p.group_id = g.id))
      order by g.group_number) from scoring_groups g where g.golf_trip_round_id = v_round.id), '[]'::jsonb),
    'entries', coalesce((select jsonb_agg(jsonb_build_object(
        'scoredProfileId', e.scored_profile_id, 'enteredByProfileId', e.entered_by_profile_id, 'hole', e.hole, 'strokes', e.strokes,
        'putts', e.putts, 'fairway', e.fairway, 'green', e.green, 'penaltyFairway', e.penalty_fairway, 'penaltyGreen', e.penalty_green,
        'clientUpdatedAt', e.client_updated_at, 'version', e.version) order by e.scored_profile_id, e.entered_by_profile_id, e.hole)
      from hole_score_entries e join scoring_groups g on g.id = e.group_id where g.golf_trip_round_id = v_round.id), '[]'::jsonb));
end;
$$;
revoke all on function public.get_trip_round_scoring(uuid,uuid,integer) from public, anon, authenticated;
grant execute on function public.get_trip_round_scoring(uuid,uuid,integer) to service_role;
commit;

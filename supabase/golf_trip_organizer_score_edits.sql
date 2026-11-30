-- supabase/golf_trip_organizer_score_edits.sql
-- Trip Settings → Scorecards (project_specs.md "Trip Settings — General · Competition · Scorecards, and organizer score
-- edits", 2026-11-30, owner answers: saved right away + logged; any round, any time).
-- * organizer_set_trip_hole: ONLY the trip's organizer changes one hole of any player's card (strokes, putts, fairway,
--   green, penalties). It writes the golfer's own entry and, when the round uses attestation, the attester's entry with the
--   same strokes, so the hole counts as checked. A group that hadn't started counts as started by the organizer. A card
--   that was already submitted gets a new official revision (same shape as a resubmission), published to the player's
--   round history in the same transaction.
-- * trip_score_organizer_edits: every change, with who, when, before and after (the player sees "Changed by the organizer").
-- * trip_organizer_edits_for: the round's changes, for the organizer (all) or a player (their own card).
-- Run after golf_trip_scoring.sql, golf_trip_scoring_submission.sql, player_rounds.sql and golf_trip_scoring_corrections.sql.
-- Safe to run more than once.

begin;

do $$
begin
  if to_regclass('public.scorecard_submission_revisions') is null or to_regprocedure('public.publish_trip_submission(public.scorecard_submissions)') is null then
    raise exception 'Run supabase/golf_trip_scoring_corrections.sql first (submitted cards keep revisions there).';
  end if;
end $$;

create table if not exists public.trip_score_organizer_edits (
  id uuid primary key default gen_random_uuid(),
  golf_trip_id uuid not null references public.golf_trips(id) on delete cascade,
  group_id uuid not null references public.scoring_groups(id) on delete cascade,
  golfer_profile_id uuid not null,
  hole integer not null check (hole between 1 and 18),
  edited_by uuid references public.profiles(id) on delete set null,
  before jsonb,
  after jsonb not null,
  edited_at timestamptz not null default now()
);
create index if not exists trip_score_organizer_edits_group_idx on public.trip_score_organizer_edits (group_id, golfer_profile_id);
alter table public.trip_score_organizer_edits enable row level security;
revoke all on public.trip_score_organizer_edits from public, anon, authenticated;
grant select, insert on public.trip_score_organizer_edits to service_role;

create or replace function public.organizer_set_trip_hole(p_profile uuid, p_trip uuid, p_group uuid, p_golfer uuid, p_hole integer,
  p_strokes integer, p_putts integer, p_fairway text, p_green text, p_penalty_fairway boolean, p_penalty_green boolean)
returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_group scoring_groups;
  v_player scoring_group_players;
  v_round_number integer;
  v_before jsonb;
  v_after jsonb;
  v_attest boolean := true;
  v_has_attest_col boolean;
  v_existing scorecard_submissions;
  v_card jsonb;
  v_version integer;
begin
  if not exists (select 1 from golf_trip_members where golf_trip_id = p_trip and profile_id = p_profile and role = 'organizer' and invitation_status = 'accepted') then
    raise exception 'Only the organizer can change a player''s card.' using errcode = '42501';
  end if;
  select * into v_group from scoring_groups where id = p_group and golf_trip_id = p_trip for update;
  if v_group.id is null then raise exception 'Round not found.' using errcode = 'P0002'; end if;
  select * into v_player from scoring_group_players where group_id = p_group and profile_id = p_golfer;
  if v_player.profile_id is null then raise exception 'That player isn''t in this group.' using errcode = 'P0002'; end if;
  if p_hole is null or p_hole not between 1 and 18
     or (p_strokes is not null and p_strokes not between 1 and 20) or (p_putts is not null and p_putts not between 0 and 10)
     or (p_fairway is not null and p_fairway not in ('up', 'left', 'center', 'right', 'down'))
     or (p_green is not null and p_green not in ('up', 'left', 'center', 'right', 'down')) then
    raise exception 'Check the hole''s numbers.' using errcode = '22023';
  end if;
  select round_number into v_round_number from golf_trip_rounds where id = v_group.golf_trip_round_id;

  -- A group that hadn't started (Start round) counts as started by the organizer's change.
  if exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'scoring_groups' and column_name = 'started_at') then
    execute 'update scoring_groups set started_at = coalesce(started_at, now()), started_by = coalesce(started_by, $2) where id = $1' using p_group, p_profile;
  end if;
  -- Rounds that don't use attestation (golf_trip_optional_attestation_submission.sql) get no attester entry.
  select exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'golf_trip_rounds' and column_name = 'attestation_required') into v_has_attest_col;
  if v_has_attest_col then
    execute 'select coalesce(attestation_required, true) from golf_trip_rounds where id = $1' into v_attest using v_group.golf_trip_round_id;
  end if;

  select jsonb_build_object('strokes', e.strokes, 'putts', e.putts, 'fairway', e.fairway, 'green', e.green, 'penaltyFairway', e.penalty_fairway, 'penaltyGreen', e.penalty_green)
    into v_before from hole_score_entries e where e.group_id = p_group and e.scored_profile_id = p_golfer and e.entered_by_profile_id = p_golfer and e.hole = p_hole;
  v_after := jsonb_build_object('strokes', p_strokes, 'putts', p_putts, 'fairway', p_fairway, 'green', p_green,
    'penaltyFairway', coalesce(p_penalty_fairway, false), 'penaltyGreen', coalesce(p_penalty_green, false));

  insert into hole_score_entries (group_id, scored_profile_id, entered_by_profile_id, hole, strokes, putts, fairway, green, penalty_fairway, penalty_green, client_updated_at)
    values (p_group, p_golfer, p_golfer, p_hole, p_strokes, p_putts, p_fairway, p_green, coalesce(p_penalty_fairway, false), coalesce(p_penalty_green, false), now())
    on conflict (group_id, scored_profile_id, entered_by_profile_id, hole) do update set strokes = excluded.strokes, putts = excluded.putts,
      fairway = excluded.fairway, green = excluded.green, penalty_fairway = excluded.penalty_fairway, penalty_green = excluded.penalty_green,
      client_updated_at = now(), updated_at = now(), version = hole_score_entries.version + 1;
  if v_attest and v_player.attester_profile_id is not null then
    insert into hole_score_entries (group_id, scored_profile_id, entered_by_profile_id, hole, strokes, client_updated_at)
      values (p_group, p_golfer, v_player.attester_profile_id, p_hole, p_strokes, now())
      on conflict (group_id, scored_profile_id, entered_by_profile_id, hole) do update set strokes = excluded.strokes,
        client_updated_at = now(), updated_at = now(), version = hole_score_entries.version + 1;
  end if;

  insert into trip_score_organizer_edits (golf_trip_id, group_id, golfer_profile_id, hole, edited_by, before, after)
    values (p_trip, p_group, p_golfer, p_hole, p_profile, v_before, v_after);

  -- Already submitted: the card's next official revision, published to the player's round history (as a resubmission is).
  select * into v_existing from scorecard_submissions where group_id = p_group and golfer_profile_id = p_golfer;
  if v_existing.id is not null and v_existing.reopened_at is null then
    select jsonb_agg(jsonb_build_object('hole', h, 'strokes', e.strokes, 'putts', e.putts, 'fairway', e.fairway, 'green', e.green,
        'penaltyFairway', coalesce(e.penalty_fairway, false), 'penaltyGreen', coalesce(e.penalty_green, false),
        'attestStrokes', (select a.strokes from hole_score_entries a where a.group_id = p_group and a.scored_profile_id = p_golfer
          and a.entered_by_profile_id = v_player.attester_profile_id and a.hole = h)) order by h)
      into v_card from generate_series(1, 18) h
      left join hole_score_entries e on e.group_id = p_group and e.scored_profile_id = p_golfer and e.entered_by_profile_id = p_golfer and e.hole = h;
    select coalesce(sum(e.version), 0) into v_version from hole_score_entries e
      where e.group_id = p_group and e.scored_profile_id = p_golfer and e.entered_by_profile_id in (p_golfer, coalesce(v_player.attester_profile_id, p_golfer));
    update scorecard_submissions set revision = revision + 1, submitted_by = p_profile, card_version = v_version, card = v_card
      where id = v_existing.id returning * into v_existing;
    insert into scorecard_submission_revisions (group_id, golfer_profile_id, revision, submitted_at, submitted_by, card_version, card, correction_request_id)
      values (p_group, p_golfer, v_existing.revision, now(), p_profile, v_version, v_card, null);
    perform publish_trip_submission(v_existing);
  end if;

  return get_trip_round_scoring(p_profile, p_trip, v_round_number);
end;
$$;
revoke all on function public.organizer_set_trip_hole(uuid, uuid, uuid, uuid, integer, integer, integer, text, text, boolean, boolean) from public, anon, authenticated;
grant execute on function public.organizer_set_trip_hole(uuid, uuid, uuid, uuid, integer, integer, integer, text, text, boolean, boolean) to service_role;

-- The round's organizer changes: all of them for the organizer, only their own card's for a player. Null = not a member.
create or replace function public.trip_organizer_edits_for(p_profile uuid, p_trip uuid, p_round_number integer)
returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare v_organizer boolean;
begin
  if golf_trip_member_id(p_profile, p_trip) is null then return null; end if;
  v_organizer := exists (select 1 from golf_trip_members where golf_trip_id = p_trip and profile_id = p_profile and role = 'organizer' and invitation_status = 'accepted');
  return coalesce((select jsonb_agg(jsonb_build_object('golferProfileId', x.golfer_profile_id, 'hole', x.hole, 'editedAt', x.edited_at,
      'editedBy', coalesce((select m.display_name from golf_trip_members m where m.golf_trip_id = p_trip and m.profile_id = x.edited_by), 'The organizer'),
      'before', x.before, 'after', x.after) order by x.edited_at desc)
    from trip_score_organizer_edits x join scoring_groups g on g.id = x.group_id join golf_trip_rounds r on r.id = g.golf_trip_round_id
    where x.golf_trip_id = p_trip and r.round_number = p_round_number and (v_organizer or x.golfer_profile_id = p_profile)), '[]'::jsonb);
end;
$$;
revoke all on function public.trip_organizer_edits_for(uuid, uuid, integer) from public, anon, authenticated;
grant execute on function public.trip_organizer_edits_for(uuid, uuid, integer) to service_role;

commit;

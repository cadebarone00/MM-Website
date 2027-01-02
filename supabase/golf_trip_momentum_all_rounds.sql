-- supabase/golf_trip_momentum_all_rounds.sql
-- Big Moments in every kind of round (owner 2027-01-02, docs/superpowers/specs/2027-01-02-six-fixes-design.md part 4).
--
-- What it does, in one sentence: the trip feed's hole-in-one and birdie-run lines now also come from rounds without
-- attesting (Scorekeeper, Individual: the score counts as soon as it goes in) and from shared-ball rounds (Alternate
-- Shot, Scramble, Chapman: confirmed by the copy the other side keeps).
--
-- Replaces queue_trip_confirmed_moments only (golf_trip_momentum.sql), the same function with one change: where the
-- "second perspective" comes from.
--   Attesting, own ball:    the player's attester (as before).
--   Attesting, shared ball: any entry for the player by someone else (the other side's copy).
--   Not attesting:          the player's own entry is enough.
-- A shared ball is saved for every partner, so the feed gets one line per partner; the website's feed reader merges
-- them into one line named for the pair (app/api/golf-trips/[tripId]/momentum).
-- Run AFTER golf_trip_momentum.sql and golf_trip_attestation_setting.sql (golf_trip_shared_ball.sql too, if it is used). Safe to run more
-- than once. If golf_trip_momentum.sql is ever run again, run this one again after it.
begin;

create or replace function public.trip_moment_confirm(p_group uuid, p_scored uuid, p_hole integer, p_attester uuid, p_mode text) returns integer
language sql stable security definer set search_path = public as $$
  -- The confirmed strokes for one hole, or null. p_mode: 'own' (not attesting), 'copy' (shared ball), 'attester'.
  select case
    when p_mode = 'own' then o.strokes
    when p_mode = 'copy' and exists (select 1 from hole_score_entries c where c.group_id = p_group and c.scored_profile_id = p_scored
      and c.entered_by_profile_id <> p_scored and c.hole = p_hole and c.strokes = o.strokes) then o.strokes
    when p_mode = 'attester' and exists (select 1 from hole_score_entries c where c.group_id = p_group and c.scored_profile_id = p_scored
      and c.entered_by_profile_id = p_attester and c.hole = p_hole and c.strokes = o.strokes) then o.strokes
  end
  from hole_score_entries o
  where o.group_id = p_group and o.scored_profile_id = p_scored and o.entered_by_profile_id = p_scored and o.hole = p_hole;
$$;
revoke all on function public.trip_moment_confirm(uuid, uuid, integer, uuid, text) from public, anon, authenticated;

create or replace function public.queue_trip_confirmed_moments() returns trigger
language plpgsql security definer set search_path=public as $$
declare g scoring_groups; n integer; pars integer[]; player_name text; attester uuid; end_hole integer; run integer; h integer; score integer; moment_cause text; event_id uuid; source text; valid_sources text[]:=array[]::text[];
 v_required boolean; v_ball boolean; v_mode text;
begin
 select * into g from scoring_groups where id=new.group_id;
 if g.golf_trip_id is null then return new; end if;
 -- ball_format comes with golf_trip_shared_ball.sql; read through jsonb so this works before that file is run.
 select r.round_number,r.momentum_pars,coalesce(r.attestation_required,true),(to_jsonb(r)->>'ball_format') is not null into n,pars,v_required,v_ball from golf_trip_rounds r where r.id=g.golf_trip_round_id;
 select attester_profile_id into attester from scoring_group_players where group_id=new.group_id and profile_id=new.scored_profile_id;
 v_mode := case when not v_required then 'own' when v_ball then 'copy' else 'attester' end;
 if v_mode='attester' and attester is null then return new; end if;
 select display_name into player_name from golf_trip_members where golf_trip_id=g.golf_trip_id and profile_id=new.scored_profile_id;
 score := trip_moment_confirm(new.group_id,new.scored_profile_id,new.hole,attester,v_mode);
 if score=1 then
  moment_cause:='hole_in_one';source:='ace:'||new.group_id||':'||new.scored_profile_id||':'||new.hole;
  update trip_momentum_events set withdrawn_at=null where source_key=source;
  insert into trip_momentum_events(golf_trip_id,round_number,actor_id,kind,title,detail,cause,subject_name,source_key)
  values(g.golf_trip_id,n,new.scored_profile_id,'milestone','','',moment_cause,coalesce(player_name,'A golfer'),source)
  on conflict(source_key) do nothing returning id into event_id;
  if event_id is not null then
   insert into trip_push_deliveries(event_id,subscription_id) select event_id,s.id from trip_push_subscriptions s
   where s.golf_trip_id=g.golf_trip_id and s.milestones and is_golf_trip_member(g.golf_trip_id,s.profile_id);
  end if;
 end if;
 update trip_momentum_events set withdrawn_at=now() where cause='hole_in_one' and source_key='ace:'||new.group_id||':'||new.scored_profile_id||':'||new.hole and not(coalesce(score=1,false));
 if pars is null then return new; end if;
 -- Recalculate in hole order: out-of-order attestations can complete a run; gaps, eagles and bogeys break it.
 run:=0;
 for h in 1..18 loop
  score := trip_moment_confirm(new.group_id,new.scored_profile_id,h,attester,v_mode);
  if score=pars[h]-1 then run:=run+1;else run:=0;end if;
  if run between 2 and 4 then
   moment_cause:='birdie_'||run;source:='birdie:'||new.group_id||':'||new.scored_profile_id||':'||h||':'||run;
   valid_sources:=array_append(valid_sources,source);
   update trip_momentum_events set withdrawn_at=null where source_key=source;
   event_id:=null;
   insert into trip_momentum_events(golf_trip_id,round_number,actor_id,kind,title,detail,cause,subject_name,source_key)
   values(g.golf_trip_id,n,new.scored_profile_id,'milestone','','',moment_cause,coalesce(player_name,'A golfer'),source)
   on conflict(source_key) do nothing returning id into event_id;
   if event_id is not null then
    insert into trip_push_deliveries(event_id,subscription_id) select event_id,s.id from trip_push_subscriptions s
    where s.golf_trip_id=g.golf_trip_id and s.milestones and is_golf_trip_member(g.golf_trip_id,s.profile_id);
   end if;
  end if;
 end loop;
 update trip_momentum_events set withdrawn_at=now() where golf_trip_id=g.golf_trip_id and actor_id=new.scored_profile_id and round_number=n and cause like 'birdie_%' and not(source_key=any(valid_sources)) and withdrawn_at is null;
 return new;
end; $$;
revoke all on function public.queue_trip_confirmed_moments() from public,anon,authenticated;

commit;

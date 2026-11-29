-- Atomic League and Tourney profile publication.
-- Run after rounds_everywhere.sql; reapply this file if rounds_everywhere.sql is rerun.
-- A profile publication failure aborts the enclosing card submission transaction.
begin;

do $$
begin
  if to_regprocedure('public.publish_player_round(uuid,jsonb)') is null
     or to_regprocedure('public.publish_round_quietly(uuid,jsonb)') is null then
    raise exception 'Run player_rounds.sql and rounds_everywhere.sql first';
  end if;
  if not exists (select 1 from pg_trigger where tgname = 'code_tournament_cards_to_profile' and tgrelid = 'public.code_tournament_cards'::regclass and not tgisinternal)
     or not exists (select 1 from pg_trigger where tgname = 'league_groups_to_profile' and tgrelid = 'public.league_groups'::regclass and not tgisinternal) then
    raise exception 'Install the League and Tourney profile publication triggers first';
  end if;
end $$;

create or replace function public.publish_round_quietly(p_profile uuid, p_round jsonb)
returns void language plpgsql security definer set search_path = public as $$
begin
  if p_round is null or p_round->>'total' is null then
    raise exception 'The scorecard could not be prepared for the player profile';
  end if;
  perform publish_player_round(p_profile, p_round);
end $$;

commit;

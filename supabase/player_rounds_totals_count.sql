-- supabase/player_rounds_totals_count.sql
-- Import Round → Totals (owner 2026-11-30): an 18-hole round entered as front + back totals counts for handicap
-- (lib/platform/playerRounds.ts handicapEligibility). player_rounds.sql's table check still demanded 18 hole scores
-- for a counted round, so those imports failed with "Couldn't save the round" (owner report 2026-12-02).
-- This swaps that one check: a counted round has either all 18 holes or none (a totals round). Everything else is the same.
--
-- Prerequisite: player_rounds.sql. Safe to run more than once.
-- Undo: drop constraint player_rounds_counted_check and re-add the old check (jsonb_array_length(holes) = 18).

begin;

-- The original check had no name; find it by what it says and drop it.
do $$
declare v_name text;
begin
  for v_name in
    select conname from pg_constraint
    where conrelid = 'public.player_rounds'::regclass and contype = 'c'
      and pg_get_constraintdef(oid) like '%counts_for_handicap%' and pg_get_constraintdef(oid) like '%not_counted_reason%'
  loop
    execute format('alter table public.player_rounds drop constraint %I', v_name);
  end loop;
end $$;

alter table public.player_rounds add constraint player_rounds_counted_check check (case when counts_for_handicap
  then entered_by = 'player' and holes_played = 18 and jsonb_array_length(holes) in (0, 18) and tee_rating is not null and tee_slope is not null
    and differential is not null and not_counted_reason is null
  else differential is null and not_counted_reason is not null end);

commit;

-- Check: should show player_rounds_counted_check with "in (0, 18)".
select conname, pg_get_constraintdef(oid) from pg_constraint where conrelid = 'public.player_rounds'::regclass and conname = 'player_rounds_counted_check';

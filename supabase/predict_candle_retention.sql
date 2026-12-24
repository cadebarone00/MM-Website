-- supabase/predict_candle_retention.sql
-- Supabase growth clean-up (owner approved 2026-12-24, docs/supabase-cleanup-plan-2026-12-24.md "Growth rules").
--
-- What it does, in plain words: the Predict price history (golf_trip_predict_candles) is the fastest-growing table.
-- This removes only rows the app never shows. A row is removed only when ALL of these are true:
--   * volume = 0: it is a phone's chart tick, not a bet and not the server's own odds (those are always kept),
--   * it is NOT among the newest 10,000 rows of its bet (the bet page chart only ever reads the newest 10,000),
--   * it is older than 14 days (Biggest Movers and alerts only look back about a day).
-- Nothing a player can see changes.
--
-- The file:
--   1. adds the function public.prune_predict_candles (removes at most 50,000 rows per call),
--   2. runs it until nothing is left to remove (the one-time trim),
--   3. if pg_cron is on, sets a daily timer 'balata-prune-predict-candles' at 10:10 UTC (4:10 am Central).
--
-- Who runs it: the owner, in the Supabase SQL editor, after a fresh backup. Requires supabase/golf_trip_predict_candles.sql.
-- Safe to run more than once (the timer is replaced, not doubled).
-- Undo the timer: select cron.unschedule('balata-prune-predict-candles');

begin;

create or replace function public.prune_predict_candles(p_limit integer default 50000)
returns integer
language plpgsql security definer set search_path = public as $$
declare n integer;
begin
  with ranked as (
    select golf_trip_id, bet_key, outcome, bucket, volume,
           row_number() over (partition by golf_trip_id, bet_key order by bucket desc) as newest_rank
    from public.golf_trip_predict_candles
  ), doomed as (
    select golf_trip_id, bet_key, outcome, bucket from ranked
    where volume = 0 and newest_rank > 10000 and bucket < now() - interval '14 days'
    limit greatest(1, p_limit)
  )
  delete from public.golf_trip_predict_candles c using doomed d
  where c.golf_trip_id = d.golf_trip_id and c.bet_key = d.bet_key and c.outcome = d.outcome and c.bucket = d.bucket;
  get diagnostics n = row_count;
  return n;
end;
$$;

revoke all on function public.prune_predict_candles(integer) from public, anon, authenticated;
grant execute on function public.prune_predict_candles(integer) to service_role;

-- The one-time trim: 50,000 rows a go until there is nothing left (at most 40 goes, 2 million rows).
do $$
declare removed integer; total integer := 0;
begin
  for i in 1..40 loop
    removed := public.prune_predict_candles(50000);
    total := total + removed;
    exit when removed = 0;
  end loop;
  raise notice 'Predict price history: removed % unseen rows', total;
end $$;

-- The daily timer, only if pg_cron is on (Supabase: Database, then Extensions, then pg_cron).
do $$
begin
  if to_regclass('cron.job') is not null then
    perform cron.unschedule(jobid) from cron.job where jobname = 'balata-prune-predict-candles';
    perform cron.schedule('balata-prune-predict-candles', '10 10 * * *', 'select public.prune_predict_candles()');
  else
    raise notice 'pg_cron is not on: the daily timer was not set. Turn on pg_cron and run this file again.';
  end if;
end $$;

commit;

-- Check: the function exists, and (with pg_cron on) one timer named balata-prune-predict-candles.
select proname from pg_proc where proname = 'prune_predict_candles';
select count(*) as candles_left from public.golf_trip_predict_candles;

-- supabase/predict_latest_real_prices.sql
-- Supabase speed clean-up (owner approved 2026-12-24, docs/supabase-cleanup-plan-2026-12-24.md "Speed fixes" item 2).
--
-- What it does, in plain words: every time Predict refreshes a trip's odds, the server needs "the last real price of
-- every bet outcome". Until now it downloaded up to 20,000 price rows to Vercel and picked the newest of each there.
-- This file adds:
--   1. a small shortcut (index) that holds only the real-price rows (bets and the server's own odds, volume above 0),
--   2. a database function, predict_last_real_prices, that hands back ONE row per bet outcome: its newest real price.
-- The website code (lib/platform/predictBookServer.ts lastRealPrices) uses the function as soon as it exists, and keeps
-- the old way until then, so the prices players see do not change.
--
-- Who runs it: the owner, once, in the Supabase SQL editor. Requires supabase/golf_trip_predict_candles.sql.
-- Safe to run more than once. Adds things only; deletes nothing.
-- Undo: drop function public.predict_last_real_prices(uuid); drop index public.golf_trip_predict_candles_real_idx;

begin;

-- The table is small (about 80 MB), so a normal index build takes a few seconds.
create index if not exists golf_trip_predict_candles_real_idx
  on public.golf_trip_predict_candles (golf_trip_id, bucket desc)
  where volume > 0;

create or replace function public.predict_last_real_prices(p_trip uuid)
returns table (bet_key text, outcome smallint, close double precision)
language sql stable security definer set search_path = public as $$
  select distinct on (c.bet_key, c.outcome) c.bet_key, c.outcome, c.close
  from public.golf_trip_predict_candles c
  where c.golf_trip_id = p_trip and c.volume > 0
  order by c.bet_key, c.outcome, c.bucket desc;
$$;

revoke all on function public.predict_last_real_prices(uuid) from public, anon, authenticated;
grant execute on function public.predict_last_real_prices(uuid) to service_role;

commit;

-- Check: should list the new index and the function (one row each).
select indexname from pg_indexes where schemaname = 'public' and indexname = 'golf_trip_predict_candles_real_idx';
select proname from pg_proc where proname = 'predict_last_real_prices';

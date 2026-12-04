-- supabase/golf_trip_predict_candles.sql
-- Golf Trip → Predict price history (owner 2026-12-04, project_specs.md "Predict: a Kalshi-style market"): one candle per
-- bet outcome per 10 minutes — open / high / low / close of its market price and the coins traded in those 10 minutes —
-- for the bet page's candlestick chart. Filled by every trade and by members' phones as Predict refreshes.
-- Requires golf_trips.sql. Safe to run more than once. Only the server reads and writes it (after checking you're on the trip).
--   bet_key   the pool's key (e.g. "individualWinner", "lowRound:71.5")
--   outcome   which outcome of the pool (0 = the first / "Yes")
--   bucket    the start of the 10-minute window (UTC)
--   open / high / low / close   prices between 0 and 1
--   volume    coins bet or cashed out in the window

create table if not exists public.golf_trip_predict_candles (
  golf_trip_id uuid not null references public.golf_trips(id) on delete cascade,
  bet_key text not null check (length(bet_key) between 1 and 200),
  outcome smallint not null check (outcome between 0 and 50),
  bucket timestamptz not null,
  open double precision not null check (open between 0 and 1),
  high double precision not null check (high between 0 and 1),
  low double precision not null check (low between 0 and 1),
  close double precision not null check (close between 0 and 1),
  volume double precision not null default 0 check (volume >= 0),
  updated_at timestamptz not null default now(),
  primary key (golf_trip_id, bet_key, outcome, bucket)
);

alter table public.golf_trip_predict_candles enable row level security;
revoke all on public.golf_trip_predict_candles from public, anon, authenticated;
grant all on public.golf_trip_predict_candles to service_role;

-- Adds prices to the current candles in one call: p_rows = [{ "key": text, "outcome": int, "price": 0..1, "volume": coins }].
-- A new candle opens at its first price; later prices raise the high, lower the low and become the close; volume adds up.
create or replace function public.record_predict_candles(p_trip uuid, p_bucket timestamptz, p_rows jsonb)
returns void
language sql
security definer
set search_path = public
as $$
  insert into public.golf_trip_predict_candles as c (golf_trip_id, bet_key, outcome, bucket, open, high, low, close, volume, updated_at)
  select p_trip, r->>'key', (r->>'outcome')::smallint, p_bucket,
         least(1, greatest(0, (r->>'price')::double precision)), least(1, greatest(0, (r->>'price')::double precision)),
         least(1, greatest(0, (r->>'price')::double precision)), least(1, greatest(0, (r->>'price')::double precision)),
         greatest(0, coalesce((r->>'volume')::double precision, 0)), now()
  from jsonb_array_elements(p_rows) r
  where jsonb_typeof(p_rows) = 'array' and length(r->>'key') between 1 and 200 and (r->>'outcome')::int between 0 and 50
  on conflict (golf_trip_id, bet_key, outcome, bucket) do update set
    high = greatest(c.high, excluded.close),
    low = least(c.low, excluded.close),
    close = excluded.close,
    volume = c.volume + excluded.volume,
    updated_at = now();
$$;

revoke all on function public.record_predict_candles(uuid, timestamptz, jsonb) from public, anon, authenticated;
grant execute on function public.record_predict_candles(uuid, timestamptz, jsonb) to service_role;

-- Check: should list the table (no rows until someone opens Predict or places a bet).
select count(*) as candles from public.golf_trip_predict_candles;

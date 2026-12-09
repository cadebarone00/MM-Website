-- Golf Trip → Predict: the server's odds snapshot (owner 2026-12-08: "fastest, most reliable during a trip, most accurate").
-- One row per trip: the odds the server worked out after the latest score / round (lib/platform/predictOddsServer.ts),
-- which every phone downloads instead of working them out itself. Written and read by the server only (service role);
-- no one reads it directly, so row level security is on with no policies. Safe to run twice.
create table if not exists public.golf_trip_predict_odds (
  golf_trip_id uuid primary key references public.golf_trips(id) on delete cascade,
  stamp text not null,                 -- what the odds were worked out from (predictStamp)
  model_version integer not null,      -- the odds model's version (a new model = worked out again)
  sims integer not null,               -- simulated trips behind them
  markets jsonb not null,              -- every bet's odds
  computed_at timestamptz not null default now()
);
alter table public.golf_trip_predict_odds enable row level security;
-- Team Winner's model odds on their own (owner 2026-12-08: the My Trips card and the trip board show Predict's team
-- odds): small, so the trip list and the trip page read them without the whole snapshot.
alter table public.golf_trip_predict_odds add column if not exists team jsonb;
revoke all on public.golf_trip_predict_odds from anon, authenticated;

-- To undo: drop table public.golf_trip_predict_odds;

-- supabase/golf_trip_card_odds.sql
-- My Trips cards → live Predict odds (project_specs.md "My Trips cards, Sleeper style, with Predict odds", approved 2026-11-28).
-- Requires golf_trips.sql (golf_trips). Safe to run more than once.
--
-- One saved card per Golf Trip: the team-win chances and each set match's chances, worked out once on the server
-- (lib/platform/tripCardOdds.ts, exact math) whenever the trip's scores / teams / matches change, then read by every
-- member's My Trips list. Just for fun (Predict is play-only, no money).
--   fingerprint  a short hash of everything the odds were worked out from; unchanged = nothing is re-worked
--   card         { v, teamNames, team, teams, names, matches } (lib/platform/tripCard.ts SavedTripCard)
-- Only the server reads and writes it (after checking you're on the trip). Deleting a trip deletes its card.

create table if not exists public.golf_trip_card_odds (
  golf_trip_id uuid primary key references public.golf_trips(id) on delete cascade,
  fingerprint text not null check (char_length(fingerprint) between 8 and 128),
  card jsonb not null check (jsonb_typeof(card) = 'object'),
  updated_at timestamptz not null default now()
);

alter table public.golf_trip_card_odds enable row level security;
revoke all on public.golf_trip_card_odds from public, anon, authenticated;
grant all on public.golf_trip_card_odds to service_role;

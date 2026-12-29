-- supabase/course_library_updates/predict-reset-maroon-masters-2027.sql
-- DO NOT RUN YET (2026-12-29): wait until the "every bet keeps its pick" fix is live (project_specs.md). Before it, a bet can switch players.
-- Owner 2026-12-29: reset the Predict bets on The Maroon Masters 2027 (Trip ID 6538AE5A) only. Its bets were bought while a
-- big bet pushed its own price up. Every player there goes back to 1,000 Maroon Coins (plus 500 per round already started,
-- added by the app) with no bets, open or closed. Play-only coins: no money involved.
-- Run it AFTER the "prices come only from the model" website update is live, or new bets get the old pricing again.
-- It saves a copy of the wallets first (see UNDO at the bottom). If anything looks wrong it stops and changes nothing.

-- STEP 1. Look first (changes nothing): the trip, and what each player has now.
select t.name as trip, p.display_name as player, round(b.balance) as coins, jsonb_array_length(b.positions) as bets
from public.golf_trip_predict_books b
join public.golf_trips t on t.id = b.golf_trip_id
join public.profiles p on p.id = b.profile_id
where t.trip_code = '6538AE5A'
order by p.display_name;

-- STEP 2. Reset. Copy only this block (down to the line above STEP 3) and run it.
do $$
declare
  v_trip uuid;
  v_name text;
begin
  select id, name into strict v_trip, v_name from public.golf_trips where trip_code = '6538AE5A';
  if v_name not ilike '%maroon masters%' then
    raise exception 'Stopped: trip 6538AE5A is called "%", not The Maroon Masters. Nothing was changed.', v_name;
  end if;
  -- The copy. Only the first run makes it, so running this twice can't overwrite the real wallets with empty ones.
  if to_regclass('public.predict_books_backup_mm2027') is not null then
    raise exception 'Stopped: this reset was already run (the copy exists). Nothing was changed.';
  end if;
  lock table public.golf_trip_predict_books in share row exclusive mode;
  create table public.predict_books_backup_mm2027 as
    select * from public.golf_trip_predict_books where golf_trip_id = v_trip;
  alter table public.predict_books_backup_mm2027 enable row level security;
  revoke all on public.predict_books_backup_mm2027 from public, anon, authenticated;
  -- version + 1: a phone still showing the old wallet reloads instead of betting from it.
  update public.golf_trip_predict_books
  set balance = 1000, positions = '[]'::jsonb, bonus_rounds = 0, version = version + 1, updated_at = now()
  where golf_trip_id = v_trip;
end $$;

-- STEP 3. Run STEP 1 again: every player should show 1000 coins and 0 bets.

-- OPTIONAL. Clear this trip's price charts too (removes the old spikes and all chart history; this part can't be undone):
-- delete from public.golf_trip_predict_candles where golf_trip_id = (select id from public.golf_trips where trip_code = '6538AE5A');

-- UNDO. Puts the old wallets back (anything bet since the reset is lost):
-- update public.golf_trip_predict_books b
-- set balance = k.balance, positions = k.positions, bonus_rounds = k.bonus_rounds, version = b.version + 1, updated_at = now()
-- from public.predict_books_backup_mm2027 k
-- where b.golf_trip_id = k.golf_trip_id and b.profile_id = k.profile_id;

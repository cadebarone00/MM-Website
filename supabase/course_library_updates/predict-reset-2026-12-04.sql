-- supabase/course_library_updates/predict-reset-2026-12-04.sql
-- Owner 2026-12-04 ("reset coins"): bets placed while the live server and the app priced bets differently got wrong share
-- counts (e.g. 100 coins at 29% filled at about 3¢ → a 3,156-coin value). This puts every player on every trip that has
-- used Predict back to a fresh 1,000 Maroon Coins with no bets, and clears the price charts (their history came from the
-- broken pricing). Play-only coins: no money involved. Run it AFTER the push has gone live, so new bets use the fixed pricing.
-- Safe to run more than once. Can't be undone.

-- 1. See what will be reset (each trip with Predict wallets, how many players, coins in play).
select t.name as trip, count(*) as players, round(sum(b.balance)) as coins_left, sum(jsonb_array_length(b.positions)) as open_bets
from public.golf_trip_predict_books b join public.golf_trips t on t.id = b.golf_trip_id
group by t.name order by t.name;

-- 2. Reset: no wallet = a fresh 1,000-coin wallet the next time the player opens Predict.
delete from public.golf_trip_predict_books;

-- 3. Clear the price charts so they start fresh on the fixed pricing.
delete from public.golf_trip_predict_candles;

-- Check: both should be 0.
select (select count(*) from public.golf_trip_predict_books) as wallets, (select count(*) from public.golf_trip_predict_candles) as candles;

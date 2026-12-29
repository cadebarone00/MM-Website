-- supabase/course_library_updates/predict-bet-garrett-spriggs-mm2027.sql
-- Only works once the "every bet keeps its pick" fix is live and Predict has been opened once since (odds model version 10):
-- before that it stops by itself and changes nothing.
-- Owner 2026-12-29: place one Predict bet for Thomas Garrett on The Maroon Masters 2027 (Trip ID 6538AE5A): 1,000 Maroon
-- Coins on Dalton Spriggs to be the trip's Highest Point Earner ("Points Earned" in the app), at the odds model's price
-- right now. Play-only coins: no money involved.
-- Run it AFTER the pricing update is live and AFTER predict-reset-maroon-masters-2027.sql (the reset would wipe this bet).
-- Run it ONCE. If a name, the bet or the coins don't check out, it stops and changes nothing.

-- STEP 1. Look first (changes nothing): the price, and what 1,000 coins would pay.
select o.value->>'label' as pick, round((least(0.99, greatest(0.01, (o.value->>'chance')::numeric)) * 100), 1) as price_percent,
       round(1000 / least(0.99, greatest(0.01, (o.value->>'chance')::numeric))) as pays_if_right, s.computed_at as odds_from
from public.golf_trips t
join public.golf_trip_predict_odds s on s.golf_trip_id = t.id
cross join lateral jsonb_array_elements(s.markets) m
cross join lateral jsonb_array_elements(m.value->'outcomes') o
where t.trip_code = '6538AE5A' and m.value->>'bet' = 'topPointEarner' and m.value->'span' is null
order by 2 desc;

-- STEP 2. Place the bet. Copy only this block (down to the line above STEP 3) and run it.
do $$
declare
  v_trip uuid; v_thomas uuid; v_markets jsonb; v_market jsonb; v_outcome integer; v_pick text; v_price double precision; v_model integer;
  v_balance double precision; v_positions jsonb;
begin
  select id into strict v_trip from public.golf_trips where trip_code = '6538AE5A';
  begin
    select profile_id into strict v_thomas from public.golf_trip_members
    where golf_trip_id = v_trip and profile_id is not null and lower(trim(display_name)) = 'thomas garrett';
  exception when no_data_found or too_many_rows then
    raise exception 'Stopped: could not find exactly one "Thomas Garrett" with an account on this trip. Nothing was changed.';
  end;
  select markets, model_version into v_markets, v_model from public.golf_trip_predict_odds where golf_trip_id = v_trip;
  if coalesce(v_model, 0) < 10 then
    raise exception 'Stopped: the new Predict pricing is not live for this trip yet. Put the website live, open Predict once, then try again. Nothing was changed.';
  end if;
  select m.value into v_market from jsonb_array_elements(v_markets) m
  where m.value->>'bet' = 'topPointEarner' and m.value->'span' is null limit 1;
  if v_market is null then raise exception 'Stopped: this trip has no Highest Point Earner bet right now. Nothing was changed.'; end if;
  if coalesce((v_market->>'done')::boolean, false) then raise exception 'Stopped: that bet is already decided. Nothing was changed.'; end if;
  begin
    select (o.ordinality - 1)::integer, o.value->>'id', least(0.99, greatest(0.01, (o.value->>'chance')::double precision)) into strict v_outcome, v_pick, v_price
    from jsonb_array_elements(v_market->'outcomes') with ordinality o where lower(trim(o.value->>'label')) = 'dalton spriggs';
  exception when no_data_found or too_many_rows then
    raise exception 'Stopped: could not find exactly one "Dalton Spriggs" in that bet. Nothing was changed.';
  end;
  -- A player who hasn't opened Predict yet has no wallet: start one with the usual 1,000 coins.
  insert into public.golf_trip_predict_books (golf_trip_id, profile_id) values (v_trip, v_thomas) on conflict do nothing;
  select balance, positions into v_balance, v_positions from public.golf_trip_predict_books
  where golf_trip_id = v_trip and profile_id = v_thomas for update;
  if v_balance < 1000 then raise exception 'Stopped: Thomas only has % coins. Nothing was changed.', floor(v_balance); end if;
  if exists (select 1 from jsonb_array_elements(v_positions) p where p.value->>'key' = 'topPointEarner'
             and coalesce(p.value->>'pick', '') = v_pick and p.value->'settled' is null) then
    raise exception 'Stopped: Thomas already has an open bet on Dalton for this. Nothing was changed.';
  end if;
  -- version + 1: Thomas's phone reloads instead of betting from the old wallet.
  update public.golf_trip_predict_books
  set balance = balance - 1000, version = version + 1, updated_at = now(),
      positions = positions || jsonb_build_array(jsonb_build_object('key', 'topPointEarner', 'outcome', v_outcome, 'pick', v_pick,
        'shares', 1000 / v_price, 'paid', 1000, 'at', floor(extract(epoch from now()) * 1000)))
  where golf_trip_id = v_trip and profile_id = v_thomas;
end $$;

-- STEP 3. Check: Thomas's coins and bets.
select m.display_name as player, round(b.balance) as coins, p.value->>'key' as bet, round((p.value->>'paid')::numeric) as paid, round((p.value->>'shares')::numeric) as pays_if_right
from public.golf_trip_predict_books b
join public.golf_trips t on t.id = b.golf_trip_id
join public.golf_trip_members m on m.golf_trip_id = b.golf_trip_id and m.profile_id = b.profile_id
left join lateral jsonb_array_elements(b.positions) p on true
where t.trip_code = '6538AE5A' and lower(trim(m.display_name)) = 'thomas garrett';

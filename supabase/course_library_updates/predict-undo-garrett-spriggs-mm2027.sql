-- supabase/course_library_updates/predict-undo-garrett-spriggs-mm2027.sql
-- Owner 2026-12-29: take back the 1,000-coin bet placed by hand for Thomas Garrett on Dalton Spriggs (Highest Point Earner)
-- on The Maroon Masters 2027 (Trip ID 6538AE5A) and give the 1,000 coins back. It was placed while the live site still had
-- the old pricing, which showed it far too high. Nothing else in the wallet changes. Safe to run twice: it stops if the bet isn't there.

-- STEP 1. Look first (changes nothing): Thomas's coins and every bet.
select m.display_name as player, round(b.balance) as coins, p.value->>'key' as bet, p.value->>'outcome' as place_in_list,
       round((p.value->>'paid')::numeric) as paid, round((p.value->>'shares')::numeric) as contracts,
       to_timestamp((p.value->>'at')::double precision / 1000) as placed, p.value->'settled' as closed
from public.golf_trip_predict_books b
join public.golf_trips t on t.id = b.golf_trip_id
join public.golf_trip_members m on m.golf_trip_id = b.golf_trip_id and m.profile_id = b.profile_id
left join lateral jsonb_array_elements(b.positions) p on true
where t.trip_code = '6538AE5A' and lower(trim(m.display_name)) = 'thomas garrett';

-- STEP 2. Take the bet back. Copy only this block and run it.
do $$
declare
  v_trip uuid; v_thomas uuid; v_positions jsonb; v_count integer; v_place integer;
begin
  select id into strict v_trip from public.golf_trips where trip_code = '6538AE5A';
  select profile_id into strict v_thomas from public.golf_trip_members
  where golf_trip_id = v_trip and profile_id is not null and lower(trim(display_name)) = 'thomas garrett';
  select positions into v_positions from public.golf_trip_predict_books where golf_trip_id = v_trip and profile_id = v_thomas for update;
  -- The bet placed by hand: open, exactly 1,000 coins, on this bet.
  select count(*), min(p.ordinality)::integer - 1 into v_count, v_place
  from jsonb_array_elements(coalesce(v_positions, '[]'::jsonb)) with ordinality p
  where p.value->>'key' = 'topPointEarner' and (p.value->>'paid')::numeric = 1000 and p.value->'settled' is null;
  if v_count <> 1 then raise exception 'Stopped: found % open 1,000-coin bets like that (expected 1). Nothing was changed.', v_count; end if;
  update public.golf_trip_predict_books
  set positions = positions - v_place, balance = balance + 1000, version = version + 1, updated_at = now()
  where golf_trip_id = v_trip and profile_id = v_thomas;
end $$;

-- STEP 3. Run STEP 1 again: the bet is gone and Thomas has 1,000 more coins.

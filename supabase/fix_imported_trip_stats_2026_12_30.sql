-- One-time data fixes to two imported trips (owner 2026-12-30). Found by scripts/stats-replay.ts (read-only).
-- It changes only stats (putts, fairway marks) inside golf_trip_imported_results. No score, total or result changes.
--
--   1. The Maroon Masters 2024, Round 3 (The Cradle), Dalton Spriggs, hole 5: score 2 with putts 2 is not possible.
--      Owner's number: putts 1.
--   2. The Maroon Masters 2026, Round 3 (Indian Wells Classic): four cards have no fairway mark on par 4s where the
--      rest of the card has one. Owner: count them as a miss. Cam Latto 11 + 17, Drew Weisser 11 + 17,
--      Hugo Moebel 11 + 17, Luke Sherrell 17. Saved as "right", the way every other miss on this trip is saved.
--   3. The Maroon Masters 2026, Round 3, Jacques Currier: his putts were never imported; the app has been filling
--      them from a list typed into the code (lib/platform/tripRecords/fromImported.ts WEBSITE_PUTTS). They move
--      into his card, so the imported trip is the one truth.
--
-- Safe to run more than once: each step acts only while the old value is still there, and says what it did.
-- Undo: the old values are in the lines above (putts 2; no fairway mark = null; putts = null).

do $$
declare
  t2024 constant uuid := '6ffd3f8b-f262-4688-8423-d4fdb7682f1e';
  t2026 constant uuid := 'be59f397-d0a8-4075-9ffd-cab1b0335843';
  v_index int; v_score jsonb; v_fix record; v_hole int; v_ok boolean;
  v_putts constant jsonb := '[3,1,2,3,1,1,2,2,2,2,2,2,1,2,2,2,1,2]';
begin
  -- 1. Dalton Spriggs, 2024 Round 3, hole 5: putts 2 -> 1.
  select ord - 1, s into v_index, v_score from golf_trip_imported_results r, jsonb_array_elements(r.results->'scores') with ordinality as t(s, ord)
   where r.golf_trip_id = t2024 and (s->>'round')::int = 3 and s->>'player' = 'fc22925f-48aa-4b4a-a5d8-7c012fd15ca3';
  if v_index is null then raise notice '1. Card not found: nothing changed.';
  elsif (v_score->'holes'->>4)::int is distinct from 2 or (v_score->'putts'->>4)::int is distinct from 2 then
    raise notice '1. Hole 5 is no longer score 2 / putts 2 (score %, putts %): nothing changed.', v_score->'holes'->>4, v_score->'putts'->>4;
  else
    update golf_trip_imported_results set results = jsonb_set(results, array['scores', v_index::text, 'putts', '4'], '1'::jsonb) where golf_trip_id = t2024;
    raise notice '1. Fixed: Dalton Spriggs, 2024 Round 3, hole 5 putts 2 -> 1.';
  end if;

  -- 2. 2026 Round 3: a par 4 with a score and no fairway mark becomes a miss ("right").
  for v_fix in select * from (values
      ('Cam Latto', 'd80c06e6-d0ef-446e-bf01-edd0bdd21063', array[11, 17]), ('Drew Weisser', '3cf21c52-9119-48a0-96b1-0c3f8bb9ad22', array[11, 17]),
      ('Hugo Moebel', '168d768a-34b8-4692-922f-315d228f0d28', array[11, 17]), ('Luke Sherrell', '548d2849-5a8c-4661-b4fe-a4ab16fe5f02', array[17])
    ) as f(who, player, holes) loop
    foreach v_hole in array v_fix.holes loop
      select ord - 1, s into v_index, v_score from golf_trip_imported_results r, jsonb_array_elements(r.results->'scores') with ordinality as t(s, ord)
       where r.golf_trip_id = t2026 and (s->>'round')::int = 3 and s->>'player' = v_fix.player;
      if v_index is null then raise notice '2. % card not found: nothing changed.', v_fix.who;
      elsif jsonb_typeof(v_score->'fairway'->(v_hole - 1)) is distinct from 'null' then raise notice '2. % hole % already has a fairway mark: nothing changed.', v_fix.who, v_hole;
      else
        update golf_trip_imported_results set results = jsonb_set(results, array['scores', v_index::text, 'fairway', (v_hole - 1)::text], '"right"'::jsonb) where golf_trip_id = t2026;
        raise notice '2. Fixed: % hole % fairway = miss.', v_fix.who, v_hole;
      end if;
    end loop;
  end loop;

  -- 3. Jacques Currier, 2026 Round 3: putts into his card (only if he has none, and only if every one fits his score).
  select ord - 1, s into v_index, v_score from golf_trip_imported_results r, jsonb_array_elements(r.results->'scores') with ordinality as t(s, ord)
   where r.golf_trip_id = t2026 and (s->>'round')::int = 3 and s->>'player' = '2ee2d341-97ad-43af-b654-dfb48839ef9c';
  if v_index is null then raise notice '3. Card not found: nothing changed.';
  elsif jsonb_typeof(v_score->'putts') = 'array' then raise notice '3. Jacques Currier already has putts on this card: nothing changed.';
  else
    select bool_and((v_score->'holes'->>(i))::int is not null and (v_putts->>(i))::int < (v_score->'holes'->>(i))::int) into v_ok from generate_series(0, 17) as i;
    if not coalesce(v_ok, false) then raise notice '3. A putts number does not fit his score on some hole: nothing changed. Tell Claude.';
    else
      update golf_trip_imported_results set results = jsonb_set(results, array['scores', v_index::text, 'putts'], v_putts) where golf_trip_id = t2026;
      raise notice '3. Fixed: Jacques Currier, 2026 Round 3, putts added to his card.';
    end if;
  end if;
end $$;

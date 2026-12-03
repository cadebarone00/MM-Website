-- supabase/course_library_updates/eagle-pointe-2026-12-02.sql
-- Eagle Pointe Golf Club (Mont Belvieu, TX), owner 2026-12-02: the owner's new card (CSV + ratings screenshot) replaces
-- the one on file. New: every hole's par (back nine now 4 4 3 4 4 4 4 3 5, still 71), hole handicaps (first time on file),
-- Black (6,894) and Blue (6,361) yardages, ratings Black 75.1 / 133 and Blue 70.2 / 126 (the screenshot's "702.1" = 70.2,
-- owner confirmed). The new card has no Green or Red tees, so those are removed (their old yardages were for the old layout).
-- Updates the course in place, so its id (and every saved round's / trip's link to it) stays the same. Safe to run more
-- than once. Saved rounds keep the scores and pars they were saved with.

with card(number, par, stroke_index) as (values
    (1, 5, 15),
    (2, 4, 5),
    (3, 3, 17),
    (4, 4, 7),
    (5, 4, 9),
    (6, 4, 1),
    (7, 4, 13),
    (8, 3, 11),
    (9, 5, 3),
    (10, 4, 4),
    (11, 4, 12),
    (12, 3, 16),
    (13, 4, 2),
    (14, 4, 14),
    (15, 4, 10),
    (16, 4, 6),
    (17, 3, 18),
    (18, 5, 8)
)
update public.golf_holes h set par = card.par, stroke_index = card.stroke_index, updated_at = now()
from card where h.course_id = (select course_id from public.golf_course_external_ids where provider = 'maroon' and external_id = 'eagle-pointe-mont-belvieu-tx') and h.number = card.number;

with card(number, par, black, blue) as (values
    (1, 5, 536, 496),
    (2, 4, 392, 355),
    (3, 3, 209, 178),
    (4, 4, 420, 395),
    (5, 4, 430, 383),
    (6, 4, 450, 423),
    (7, 4, 380, 347),
    (8, 3, 220, 190),
    (9, 5, 601, 505),
    (10, 4, 421, 421),
    (11, 4, 430, 391),
    (12, 3, 198, 163),
    (13, 4, 415, 405),
    (14, 4, 370, 351),
    (15, 4, 332, 303),
    (16, 4, 398, 383),
    (17, 3, 143, 135),
    (18, 5, 549, 537)
)
update public.golf_hole_tees t set par = card.par, yardage = case t.tee_set_key when 'black' then card.black else card.blue end
from public.golf_holes h, card
where t.hole_id = h.id and h.course_id = (select course_id from public.golf_course_external_ids where provider = 'maroon' and external_id = 'eagle-pointe-mont-belvieu-tx') and h.number = card.number and t.tee_set_key in ('black', 'blue');

update public.golf_tee_sets set total_yards = 6894, par = 71, ratings = '[{"gender":"unspecified","courseRating":75.1,"slopeRating":133}]'::jsonb
where course_id = (select course_id from public.golf_course_external_ids where provider = 'maroon' and external_id = 'eagle-pointe-mont-belvieu-tx') and key = 'black';
update public.golf_tee_sets set total_yards = 6361, par = 71, ratings = '[{"gender":"unspecified","courseRating":70.2,"slopeRating":126}]'::jsonb
where course_id = (select course_id from public.golf_course_external_ids where provider = 'maroon' and external_id = 'eagle-pointe-mont-belvieu-tx') and key = 'blue';

-- Green and Red: not on the new card.
delete from public.golf_hole_tees t using public.golf_holes h
where t.hole_id = h.id and h.course_id = (select course_id from public.golf_course_external_ids where provider = 'maroon' and external_id = 'eagle-pointe-mont-belvieu-tx') and t.tee_set_key in ('green', 'red');
delete from public.golf_tee_sets where course_id = (select course_id from public.golf_course_external_ids where provider = 'maroon' and external_id = 'eagle-pointe-mont-belvieu-tx') and key in ('green', 'red');

-- Check: should say par 71, black_yards 6894, blue_yards 6361, handicaps 18, tees Black + Blue.
select
  (select sum(par) from public.golf_holes where course_id = (select course_id from public.golf_course_external_ids where provider = 'maroon' and external_id = 'eagle-pointe-mont-belvieu-tx')) as par,
  (select count(distinct stroke_index) from public.golf_holes where course_id = (select course_id from public.golf_course_external_ids where provider = 'maroon' and external_id = 'eagle-pointe-mont-belvieu-tx')) as handicaps,
  (select sum(t.yardage) from public.golf_hole_tees t join public.golf_holes h on h.id = t.hole_id where h.course_id = (select course_id from public.golf_course_external_ids where provider = 'maroon' and external_id = 'eagle-pointe-mont-belvieu-tx') and t.tee_set_key = 'black') as black_yards,
  (select sum(t.yardage) from public.golf_hole_tees t join public.golf_holes h on h.id = t.hole_id where h.course_id = (select course_id from public.golf_course_external_ids where provider = 'maroon' and external_id = 'eagle-pointe-mont-belvieu-tx') and t.tee_set_key = 'blue') as blue_yards,
  (select string_agg(name, ' + ' order by position) from public.golf_tee_sets where course_id = (select course_id from public.golf_course_external_ids where provider = 'maroon' and external_id = 'eagle-pointe-mont-belvieu-tx')) as tees;

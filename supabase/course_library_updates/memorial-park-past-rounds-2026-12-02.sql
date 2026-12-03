-- supabase/course_library_updates/memorial-park-past-rounds-2026-12-02.sql
-- Owner 2026-12-02: rounds already saved at Memorial Park (Houston) didn't count for handicap because the tees had no
-- rating. This gives those rounds their tee's rating / slope (men's, from memorial-park-2026-12-02.sql) and works out the
-- differential the app's way ((total − rating) × 113 / slope, 1 decimal), so they count.
--
-- Only touches rounds whose ONLY reason for not counting was "No course rating for this tee" (so 9-hole, team-format,
-- organizer-entered or missing-hole rounds stay as they are), on a tee we can name. Library rounds (course_ref
-- "maroon:…") use our tee names; a round from the outside course list only gets a rating when its tee name is clear
-- (its "Red" could be either short tee, so it's left alone). The handicap index is worked out from rounds each time,
-- so it updates on its own. Future rounds pick the rating up from the library once memorial-park-2026-12-02.sql has run.
--
-- Safe to run more than once. Undo: set counts_for_handicap = false, differential = null, tee_rating = null,
-- tee_slope = null, not_counted_reason = 'No course rating for this tee' on the rows listed by the check below.

begin;

with rated as (
  select r.id, t.rating, t.slope
  from public.player_rounds r
  cross join lateral (
    select * from (values
      ('blue', 74.2, 128), ('white', 71.1, 121), ('gold', 68.0, 115), ('green', 65.7, 102), ('pink', 63.1, 98)
    ) as v(tee, rating, slope)
    where v.tee = lower(trim(r.tee_name))
    union all
    select 'red', 63.1, 98 where lower(trim(r.tee_name)) = 'red' and r.course_ref like 'maroon:%'
  ) t
  where r.course_name ilike '%memorial park%'
    and (r.course_place ilike '%houston%' or r.course_name ilike '%houston%')
    and r.counts_for_handicap = false
    and r.not_counted_reason = 'No course rating for this tee'
)
update public.player_rounds p
set tee_rating = rated.rating, tee_slope = rated.slope,
  differential = round((p.total - rated.rating) * 113 / rated.slope, 1),
  counts_for_handicap = true, not_counted_reason = null, updated_at = now()
from rated
where p.id = rated.id;

commit;

-- Check: every saved Memorial Park round, and whether it counts now.
select date_played, course_name, tee_name, tee_rating, tee_slope, total, counts_for_handicap, differential, not_counted_reason
from public.player_rounds
where course_name ilike '%memorial park%' and (course_place ilike '%houston%' or course_name ilike '%houston%')
order by date_played desc;

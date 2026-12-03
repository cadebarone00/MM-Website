-- supabase/course_library_updates/memorial-park-round-names-2026-12-02.sql
-- Owner 2026-12-02: saved rounds keep the course name they were saved with, so rounds played before the rename still say
-- "Memorial Park Golf Course (Houston)". This renames them to "Memorial Park Golf Course". Only the name changes.
-- Safe to run more than once. Undo: same update with the old name.

update public.player_rounds set course_name = 'Memorial Park Golf Course', updated_at = now()
where course_name = 'Memorial Park Golf Course (Houston)';

-- Check: your Memorial Park rounds with the new name.
select date_played, course_name, course_place, counts_for_handicap
from public.player_rounds
where course_name ilike '%memorial park%'
order by date_played desc;

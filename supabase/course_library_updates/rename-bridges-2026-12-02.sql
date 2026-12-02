-- supabase/course_library_updates/rename-bridges-2026-12-02.sql
-- Renames the library course "The Bridges at Preston Crossing" to "The Bridges Golf Club" (owner 2026-12-02).
-- Only the name changes; holes, tees and ratings stay. Safe to run more than once.
-- Undo: same update with name = 'The Bridges at Preston Crossing'.

update public.golf_courses
set name = 'The Bridges Golf Club'
where id = (select course_id from public.golf_course_external_ids
            where provider = 'maroon' and external_id = 'bridges-preston-crossing-gunter-tx');

-- Check: should show one row named The Bridges Golf Club.
select c.name, c.address->>'city' as city, c.address->>'state' as state
from public.golf_courses c
join public.golf_course_external_ids e on e.course_id = c.id
where e.provider = 'maroon' and e.external_id = 'bridges-preston-crossing-gunter-tx';

-- supabase/course_library_updates/memorial-park-2026-12-02.sql
-- Memorial Park (Houston), owner 2026-12-02: renames "Memorial Park Golf Course (Houston)" to "Memorial Park Golf Course"
-- and adds each tee's rating / slope (from the owner's screenshot). Holes and yardages stay. Safe to run more than once.
-- The screenshot's "Red" (5,399 yds) is our Green tee and its "Pink" (4,827 yds) is our Red tee, matched by length.

update public.golf_courses set name = 'Memorial Park Golf Course'
where id = (select course_id from public.golf_course_external_ids where provider = 'maroon' and external_id = 'memorial-park-golf-course-houston-tx');

update public.golf_tee_sets set ratings = '[{"gender":"men","courseRating":74.2,"slopeRating":128}]'::jsonb where key = 'blue' and course_id = (select course_id from public.golf_course_external_ids where provider = 'maroon' and external_id = 'memorial-park-golf-course-houston-tx');
update public.golf_tee_sets set ratings = '[{"gender":"men","courseRating":71.1,"slopeRating":121},{"gender":"women","courseRating":76.6,"slopeRating":127}]'::jsonb where key = 'white' and course_id = (select course_id from public.golf_course_external_ids where provider = 'maroon' and external_id = 'memorial-park-golf-course-houston-tx');
update public.golf_tee_sets set ratings = '[{"gender":"men","courseRating":68,"slopeRating":115},{"gender":"women","courseRating":72.9,"slopeRating":120}]'::jsonb where key = 'gold' and course_id = (select course_id from public.golf_course_external_ids where provider = 'maroon' and external_id = 'memorial-park-golf-course-houston-tx');
update public.golf_tee_sets set ratings = '[{"gender":"men","courseRating":65.7,"slopeRating":102},{"gender":"women","courseRating":70.6,"slopeRating":117}]'::jsonb where key = 'green' and course_id = (select course_id from public.golf_course_external_ids where provider = 'maroon' and external_id = 'memorial-park-golf-course-houston-tx');
update public.golf_tee_sets set ratings = '[{"gender":"men","courseRating":63.1,"slopeRating":98},{"gender":"women","courseRating":67.3,"slopeRating":111}]'::jsonb where key = 'red' and course_id = (select course_id from public.golf_course_external_ids where provider = 'maroon' and external_id = 'memorial-park-golf-course-houston-tx');

-- Check: one course name, then 5 tees, each with a rating.
select c.name, t.key, t.ratings
from public.golf_courses c
join public.golf_course_external_ids e on e.course_id = c.id
join public.golf_tee_sets t on t.course_id = c.id
where e.provider = 'maroon' and e.external_id = 'memorial-park-golf-course-houston-tx'
order by t.total_yards desc;

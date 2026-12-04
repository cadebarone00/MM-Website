-- supabase/course_library_updates/el-paso-older-ratings-2026-12-03.sql
-- Owner 2026-12-03 ("use old ratings for red hawk, nmsu, sonoma ranch and horizon"): adds GolfPass's ratings (for slightly older
-- lengths) to those 4 courses' tees. Only needed if the el-paso-las-cruces part files were run before the ratings were added
-- (those files skip courses already in the library). Only the ratings change. Safe to run more than once.

update public.golf_tee_sets set ratings = '[{"gender":"men","courseRating":74.9,"slopeRating":133}]'::jsonb where key = 'black' and course_id = (select course_id from public.golf_course_external_ids where provider = 'maroon' and external_id = 'red-hawk-golf-club-las-cruces-nm');
update public.golf_tee_sets set ratings = '[{"gender":"men","courseRating":70.9,"slopeRating":126}]'::jsonb where key = 'red' and course_id = (select course_id from public.golf_course_external_ids where provider = 'maroon' and external_id = 'red-hawk-golf-club-las-cruces-nm');
update public.golf_tee_sets set ratings = '[{"gender":"men","courseRating":68.2,"slopeRating":124},{"gender":"women","courseRating":73.4,"slopeRating":133}]'::jsonb where key = 'blue' and course_id = (select course_id from public.golf_course_external_ids where provider = 'maroon' and external_id = 'red-hawk-golf-club-las-cruces-nm');
update public.golf_tee_sets set ratings = '[{"gender":"women","courseRating":70.0,"slopeRating":122}]'::jsonb where key = 'white' and course_id = (select course_id from public.golf_course_external_ids where provider = 'maroon' and external_id = 'red-hawk-golf-club-las-cruces-nm');

update public.golf_tee_sets set ratings = '[{"gender":"men","courseRating":72.7,"slopeRating":129}]'::jsonb where key = 'championship' and course_id = (select course_id from public.golf_course_external_ids where provider = 'maroon' and external_id = 'nmsu-golf-course-las-cruces-nm');
update public.golf_tee_sets set ratings = '[{"gender":"men","courseRating":71.1,"slopeRating":126}]'::jsonb where key = 'crimson-blue' and course_id = (select course_id from public.golf_course_external_ids where provider = 'maroon' and external_id = 'nmsu-golf-course-las-cruces-nm');
update public.golf_tee_sets set ratings = '[{"gender":"men","courseRating":69.2,"slopeRating":122},{"gender":"women","courseRating":75.3,"slopeRating":135}]'::jsonb where key = 'white' and course_id = (select course_id from public.golf_course_external_ids where provider = 'maroon' and external_id = 'nmsu-golf-course-las-cruces-nm');

update public.golf_tee_sets set ratings = '[{"gender":"men","courseRating":72.1,"slopeRating":120}]'::jsonb where key = 'black' and course_id = (select course_id from public.golf_course_external_ids where provider = 'maroon' and external_id = 'sonoma-ranch-golf-course-las-cruces-nm');
update public.golf_tee_sets set ratings = '[{"gender":"men","courseRating":69.8,"slopeRating":116}]'::jsonb where key = 'blue' and course_id = (select course_id from public.golf_course_external_ids where provider = 'maroon' and external_id = 'sonoma-ranch-golf-course-las-cruces-nm');
update public.golf_tee_sets set ratings = '[{"gender":"men","courseRating":67.6,"slopeRating":113}]'::jsonb where key = 'white' and course_id = (select course_id from public.golf_course_external_ids where provider = 'maroon' and external_id = 'sonoma-ranch-golf-course-las-cruces-nm');
update public.golf_tee_sets set ratings = '[{"gender":"women","courseRating":71.1,"slopeRating":125}]'::jsonb where key = 'gold' and course_id = (select course_id from public.golf_course_external_ids where provider = 'maroon' and external_id = 'sonoma-ranch-golf-course-las-cruces-nm');
update public.golf_tee_sets set ratings = '[{"gender":"women","courseRating":68.3,"slopeRating":119}]'::jsonb where key = 'red' and course_id = (select course_id from public.golf_course_external_ids where provider = 'maroon' and external_id = 'sonoma-ranch-golf-course-las-cruces-nm');

update public.golf_tee_sets set ratings = '[{"gender":"men","courseRating":71.4,"slopeRating":122}]'::jsonb where key = 'black' and course_id = (select course_id from public.golf_course_external_ids where provider = 'maroon' and external_id = 'horizon-golf-club-horizon-city-tx');
update public.golf_tee_sets set ratings = '[{"gender":"men","courseRating":69.6,"slopeRating":118}]'::jsonb where key = 'blue' and course_id = (select course_id from public.golf_course_external_ids where provider = 'maroon' and external_id = 'horizon-golf-club-horizon-city-tx');
update public.golf_tee_sets set ratings = '[{"gender":"men","courseRating":67.7,"slopeRating":115}]'::jsonb where key = 'white' and course_id = (select course_id from public.golf_course_external_ids where provider = 'maroon' and external_id = 'horizon-golf-club-horizon-city-tx');
update public.golf_tee_sets set ratings = '[{"gender":"women","courseRating":67.3,"slopeRating":118}]'::jsonb where key = 'red' and course_id = (select course_id from public.golf_course_external_ids where provider = 'maroon' and external_id = 'horizon-golf-club-horizon-city-tx');

-- Check: each course's tees with their ratings (none listed until the course itself has been added).
select c.name, t.name as tee, t.ratings from public.golf_tee_sets t join public.golf_courses c on c.id = t.course_id
where t.course_id in (select course_id from public.golf_course_external_ids where provider = 'maroon' and external_id in ('red-hawk-golf-club-las-cruces-nm', 'nmsu-golf-course-las-cruces-nm', 'sonoma-ranch-golf-course-las-cruces-nm', 'horizon-golf-club-horizon-city-tx'))
order by c.name, t.total_yards desc;

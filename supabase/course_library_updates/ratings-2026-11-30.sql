-- supabase/course_library_updates/ratings-2026-11-30.sql
-- Adds the newest published ratings to 10 courses already in the library. Changes only each tee's rating
-- (golf_tee_sets.ratings); holes, yardages and course ids stay the same. Safe to run more than once.

-- Pinehurst No. 5
update public.golf_tee_sets set ratings = '[{"gender":"men","courseRating":73.1,"slopeRating":135}]'::jsonb where key = 'gold' and course_id = (select course_id from public.golf_course_external_ids where provider = 'maroon' and external_id = 'pinehurst-no-5-nc');
update public.golf_tee_sets set ratings = '[{"gender":"men","courseRating":72,"slopeRating":132}]'::jsonb where key = 'blue' and course_id = (select course_id from public.golf_course_external_ids where provider = 'maroon' and external_id = 'pinehurst-no-5-nc');
update public.golf_tee_sets set ratings = '[{"gender":"men","courseRating":69.8,"slopeRating":126},{"gender":"women","courseRating":75.9,"slopeRating":136}]'::jsonb where key = 'white' and course_id = (select course_id from public.golf_course_external_ids where provider = 'maroon' and external_id = 'pinehurst-no-5-nc');
update public.golf_tee_sets set ratings = '[{"gender":"men","courseRating":67.4,"slopeRating":119},{"gender":"women","courseRating":73,"slopeRating":129}]'::jsonb where key = 'green' and course_id = (select course_id from public.golf_course_external_ids where provider = 'maroon' and external_id = 'pinehurst-no-5-nc');
update public.golf_tee_sets set ratings = '[{"gender":"men","courseRating":64.9,"slopeRating":112},{"gender":"women","courseRating":70.2,"slopeRating":121}]'::jsonb where key = 'red' and course_id = (select course_id from public.golf_course_external_ids where provider = 'maroon' and external_id = 'pinehurst-no-5-nc');

-- Pinehurst No. 8
update public.golf_tee_sets set ratings = '[{"gender":"men","courseRating":74.1,"slopeRating":137}]'::jsonb where key = 'gold' and course_id = (select course_id from public.golf_course_external_ids where provider = 'maroon' and external_id = 'pinehurst-no-8-nc');
update public.golf_tee_sets set ratings = '[{"gender":"men","courseRating":72.3,"slopeRating":131}]'::jsonb where key = 'blue' and course_id = (select course_id from public.golf_course_external_ids where provider = 'maroon' and external_id = 'pinehurst-no-8-nc');
update public.golf_tee_sets set ratings = '[{"gender":"men","courseRating":70.3,"slopeRating":128}]'::jsonb where key = 'white' and course_id = (select course_id from public.golf_course_external_ids where provider = 'maroon' and external_id = 'pinehurst-no-8-nc');
update public.golf_tee_sets set ratings = '[{"gender":"men","courseRating":68,"slopeRating":121},{"gender":"women","courseRating":73.7,"slopeRating":131}]'::jsonb where key = 'green' and course_id = (select course_id from public.golf_course_external_ids where provider = 'maroon' and external_id = 'pinehurst-no-8-nc');
update public.golf_tee_sets set ratings = '[{"gender":"women","courseRating":70.4,"slopeRating":124}]'::jsonb where key = 'red' and course_id = (select course_id from public.golf_course_external_ids where provider = 'maroon' and external_id = 'pinehurst-no-8-nc');

-- Pinehurst No. 9
update public.golf_tee_sets set ratings = '[{"gender":"men","courseRating":74.2,"slopeRating":135}]'::jsonb where key = 'gold' and course_id = (select course_id from public.golf_course_external_ids where provider = 'maroon' and external_id = 'pinehurst-no-9-nc');
update public.golf_tee_sets set ratings = '[{"gender":"men","courseRating":71.6,"slopeRating":134}]'::jsonb where key = 'blue' and course_id = (select course_id from public.golf_course_external_ids where provider = 'maroon' and external_id = 'pinehurst-no-9-nc');
update public.golf_tee_sets set ratings = '[{"gender":"men","courseRating":69.6,"slopeRating":125}]'::jsonb where key = 'white' and course_id = (select course_id from public.golf_course_external_ids where provider = 'maroon' and external_id = 'pinehurst-no-9-nc');
update public.golf_tee_sets set ratings = '[{"gender":"men","courseRating":59.5,"slopeRating":97},{"gender":"women","courseRating":61.9,"slopeRating":101}]'::jsonb where key = 'yellow' and course_id = (select course_id from public.golf_course_external_ids where provider = 'maroon' and external_id = 'pinehurst-no-9-nc');

-- Pine Needles
update public.golf_tee_sets set ratings = '[{"gender":"men","courseRating":73.5,"slopeRating":135}]'::jsonb where key = 'medal' and course_id = (select course_id from public.golf_course_external_ids where provider = 'maroon' and external_id = 'pine-needles-southern-pines-nc');
update public.golf_tee_sets set ratings = '[{"gender":"men","courseRating":70.6,"slopeRating":126}]'::jsonb where key = 'ross' and course_id = (select course_id from public.golf_course_external_ids where provider = 'maroon' and external_id = 'pine-needles-southern-pines-nc');
update public.golf_tee_sets set ratings = '[{"gender":"men","courseRating":68.5,"slopeRating":120}]'::jsonb where key = 'regular' and course_id = (select course_id from public.golf_course_external_ids where provider = 'maroon' and external_id = 'pine-needles-southern-pines-nc');
update public.golf_tee_sets set ratings = '[{"gender":"men","courseRating":66.8,"slopeRating":115}]'::jsonb where key = 'executive' and course_id = (select course_id from public.golf_course_external_ids where provider = 'maroon' and external_id = 'pine-needles-southern-pines-nc');
update public.golf_tee_sets set ratings = '[{"gender":"women","courseRating":68.6,"slopeRating":119}]'::jsonb where key = 'forward' and course_id = (select course_id from public.golf_course_external_ids where provider = 'maroon' and external_id = 'pine-needles-southern-pines-nc');

-- Essex Fells Country Club
update public.golf_tee_sets set ratings = '[{"gender":"men","courseRating":72.2,"slopeRating":137}]'::jsonb where key = 'blue' and course_id = (select course_id from public.golf_course_external_ids where provider = 'maroon' and external_id = 'essex-fells-country-club-nj');
update public.golf_tee_sets set ratings = '[{"gender":"men","courseRating":70.1,"slopeRating":131}]'::jsonb where key = 'white' and course_id = (select course_id from public.golf_course_external_ids where provider = 'maroon' and external_id = 'essex-fells-country-club-nj');
update public.golf_tee_sets set ratings = '[{"gender":"men","courseRating":67.2,"slopeRating":123}]'::jsonb where key = 'gold' and course_id = (select course_id from public.golf_course_external_ids where provider = 'maroon' and external_id = 'essex-fells-country-club-nj');

-- Mission Hills CC - Dinah Shore Tournament
update public.golf_tee_sets set ratings = '[{"gender":"men","courseRating":75.1,"slopeRating":139}]'::jsonb where key = 'gold' and course_id = (select course_id from public.golf_course_external_ids where provider = 'maroon' and external_id = 'mission-hills-dinah-shore-rancho-mirage-ca');
update public.golf_tee_sets set ratings = '[{"gender":"men","courseRating":70.6,"slopeRating":127},{"gender":"women","courseRating":75.1,"slopeRating":139}]'::jsonb where key = 'white' and course_id = (select course_id from public.golf_course_external_ids where provider = 'maroon' and external_id = 'mission-hills-dinah-shore-rancho-mirage-ca');
update public.golf_tee_sets set ratings = '[{"gender":"women","courseRating":73.5,"slopeRating":134}]'::jsonb where key = 'red' and course_id = (select course_id from public.golf_course_external_ids where provider = 'maroon' and external_id = 'mission-hills-dinah-shore-rancho-mirage-ca');

-- Forest Park Country Club (Martinsville)
update public.golf_tee_sets set ratings = '[{"gender":"men","courseRating":71.9,"slopeRating":121}]'::jsonb where key = 'blue' and course_id = (select course_id from public.golf_course_external_ids where provider = 'maroon' and external_id = 'forest-park-country-club-martinsville-va');
update public.golf_tee_sets set ratings = '[{"gender":"men","courseRating":68.4,"slopeRating":114}]'::jsonb where key = 'gold' and course_id = (select course_id from public.golf_course_external_ids where provider = 'maroon' and external_id = 'forest-park-country-club-martinsville-va');

-- Mid Pines
update public.golf_tee_sets set ratings = '[{"gender":"men","courseRating":71,"slopeRating":126}]'::jsonb where key = 'medal' and course_id = (select course_id from public.golf_course_external_ids where provider = 'maroon' and external_id = 'mid-pines-southern-pines-nc');
update public.golf_tee_sets set ratings = '[{"gender":"men","courseRating":68.7,"slopeRating":122},{"gender":"women","courseRating":74.6,"slopeRating":128}]'::jsonb where key = 'regular' and course_id = (select course_id from public.golf_course_external_ids where provider = 'maroon' and external_id = 'mid-pines-southern-pines-nc');
update public.golf_tee_sets set ratings = '[{"gender":"men","courseRating":65.9,"slopeRating":116},{"gender":"women","courseRating":71.3,"slopeRating":122}]'::jsonb where key = 'executive' and course_id = (select course_id from public.golf_course_external_ids where provider = 'maroon' and external_id = 'mid-pines-southern-pines-nc');
update public.golf_tee_sets set ratings = '[{"gender":"men","courseRating":64.6,"slopeRating":112},{"gender":"women","courseRating":68.8,"slopeRating":119}]'::jsonb where key = 'forward' and course_id = (select course_id from public.golf_course_external_ids where provider = 'maroon' and external_id = 'mid-pines-southern-pines-nc');

-- Jersey Meadow Golf Course
update public.golf_tee_sets set ratings = '[{"gender":"men","courseRating":72.4,"slopeRating":129}]'::jsonb where key = 'blue' and course_id = (select course_id from public.golf_course_external_ids where provider = 'maroon' and external_id = 'jersey-meadow-golf-course-houston-tx');
update public.golf_tee_sets set ratings = '[{"gender":"men","courseRating":70.3,"slopeRating":122},{"gender":"women","courseRating":75.6,"slopeRating":123}]'::jsonb where key = 'white' and course_id = (select course_id from public.golf_course_external_ids where provider = 'maroon' and external_id = 'jersey-meadow-golf-course-houston-tx');
update public.golf_tee_sets set ratings = '[{"gender":"men","courseRating":67.5,"slopeRating":118},{"gender":"women","courseRating":72.2,"slopeRating":118}]'::jsonb where key = 'gold' and course_id = (select course_id from public.golf_course_external_ids where provider = 'maroon' and external_id = 'jersey-meadow-golf-course-houston-tx');

-- BraeBurn Country Club
update public.golf_tee_sets set ratings = '[{"gender":"men","courseRating":72.9,"slopeRating":130}]'::jsonb where key = 'blue' and course_id = (select course_id from public.golf_course_external_ids where provider = 'maroon' and external_id = 'braeburn-country-club-houston-tx');
update public.golf_tee_sets set ratings = '[{"gender":"men","courseRating":71.8,"slopeRating":128}]'::jsonb where key = 'blue-white' and course_id = (select course_id from public.golf_course_external_ids where provider = 'maroon' and external_id = 'braeburn-country-club-houston-tx');
update public.golf_tee_sets set ratings = '[{"gender":"men","courseRating":70.8,"slopeRating":126}]'::jsonb where key = 'white' and course_id = (select course_id from public.golf_course_external_ids where provider = 'maroon' and external_id = 'braeburn-country-club-houston-tx');
update public.golf_tee_sets set ratings = '[{"gender":"men","courseRating":68.9,"slopeRating":121}]'::jsonb where key = 'white-gold' and course_id = (select course_id from public.golf_course_external_ids where provider = 'maroon' and external_id = 'braeburn-country-club-houston-tx');
update public.golf_tee_sets set ratings = '[{"gender":"men","courseRating":67.7,"slopeRating":116},{"gender":"women","courseRating":73.2,"slopeRating":134}]'::jsonb where key = 'gold' and course_id = (select course_id from public.golf_course_external_ids where provider = 'maroon' and external_id = 'braeburn-country-club-houston-tx');
update public.golf_tee_sets set ratings = '[{"gender":"men","courseRating":66.6,"slopeRating":113}]'::jsonb where key = 'gold-green' and course_id = (select course_id from public.golf_course_external_ids where provider = 'maroon' and external_id = 'braeburn-country-club-houston-tx');

-- Check: every row below should show ratings.
select c.name, t.name as tee, t.ratings from public.golf_tee_sets t join public.golf_courses c on c.id = t.course_id
  join public.golf_course_external_ids e on e.course_id = c.id and e.provider = 'maroon'
  where e.external_id in ('pinehurst-no-5-nc', 'pinehurst-no-8-nc', 'pinehurst-no-9-nc', 'pine-needles-southern-pines-nc', 'essex-fells-country-club-nj', 'mission-hills-dinah-shore-rancho-mirage-ca', 'forest-park-country-club-martinsville-va', 'mid-pines-southern-pines-nc', 'jersey-meadow-golf-course-houston-tx', 'braeburn-country-club-houston-tx') and t.ratings <> '[]'::jsonb order by c.name, t.position;

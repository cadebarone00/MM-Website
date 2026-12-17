-- Round Wrapped's sketch-style course card (owner 2026-12-17, project_specs.md "Round Wrapped: sketch-style course card").
-- Each course's shapes from OpenStreetMap (outline, hole lines, fairways, greens, tees, bunkers, water, coastline),
-- simplified and saved once so a course is only looked up the first time anyone needs it. OpenStreetMap data (ODbL):
-- the card shows "© OpenStreetMap contributors".
--   course_key  the round's course ref (e.g. a course library or GolfCourseAPI id), or "name:<course name>"
--   status      ok = shapes saved; none = OpenStreetMap has no usable drawing (checked again after 30 days)
-- Only the server reads and writes it (service role); nobody else can. Safe to run more than once.
create table if not exists public.golf_course_sketches (
  course_key text primary key check (length(course_key) between 1 and 240),
  status text not null check (status in ('ok', 'none')),
  sketch jsonb check (sketch is null or jsonb_typeof(sketch) = 'object'),
  reason text,
  fetched_at timestamptz not null default now(),
  check ((status = 'ok') = (sketch is not null))
);
alter table public.golf_course_sketches enable row level security;
revoke all on public.golf_course_sketches from anon, authenticated;

notify pgrst, 'reload schema';

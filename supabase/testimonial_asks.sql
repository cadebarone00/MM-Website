-- Testimonial asks (project_specs.md "Feature: Testimonial collector", Part 2). Run only after owner approval.
-- Remembers who was asked for a testimonial, for which milestone, and what they did, so nobody is asked twice for the
-- same milestone, nobody is asked more than once per 90 days, and people who said "not now" twice are left alone.
-- Private: only the server (service role) touches it. Safe to run twice.
create table if not exists public.testimonial_asks (
  profile_id uuid not null references public.profiles(id) on delete cascade,
  milestone text not null check (milestone in ('fifthRound', 'firstTrip', 'firstTourney', 'firstLeague', 'thirtyDays')),
  asked_at timestamptz not null default now(),
  outcome text not null default 'shown' check (outcome in ('shown', 'submitted', 'dismissed')),
  primary key (profile_id, milestone)
);
alter table public.testimonial_asks enable row level security;
revoke all on public.testimonial_asks from public, anon, authenticated;
grant select, insert, update on public.testimonial_asks to service_role;

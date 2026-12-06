-- Shared trip plans (owner 2026-12-06, project_specs.md "Itinerary: real Invite + organizer Save & Assign").
-- A plan someone shared with other trip members: Save & Invite (they Accept / Decline) or the organizer's Save & Assign
-- (straight onto their itinerary, locked). One plan = one or more items (a connecting flight = all its legs).
-- Only the server (service role) reads and writes these; the rules live in lib/platform/sharedTripPlans.ts.
-- Safe to run more than once.
begin;

create table if not exists public.golf_trip_shared_plans (
  golf_trip_id uuid not null references public.golf_trips(id) on delete cascade,
  id text not null check (id ~ '^[A-Za-z0-9:_-]{1,100}$'),
  owner_member_id uuid not null references public.golf_trip_members(id) on delete cascade,
  owner_profile_id uuid not null references public.profiles(id) on delete cascade,
  items jsonb not null check (jsonb_typeof(items) = 'array' and jsonb_array_length(items) between 1 and 4 and octet_length(items::text) <= 32768),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (golf_trip_id, id)
);

create table if not exists public.golf_trip_shared_plan_people (
  golf_trip_id uuid not null,
  plan_id text not null,
  member_id uuid not null references public.golf_trip_members(id) on delete cascade,
  profile_id uuid not null references public.profiles(id) on delete cascade,
  status text not null check (status in ('invited', 'going', 'declined')),
  assigned boolean not null default false,
  updated_at timestamptz not null default now(),
  primary key (golf_trip_id, plan_id, member_id),
  foreign key (golf_trip_id, plan_id) references public.golf_trip_shared_plans(golf_trip_id, id) on delete cascade,
  check (not assigned or status = 'going')
);

create index if not exists golf_trip_shared_plan_people_member on public.golf_trip_shared_plan_people (golf_trip_id, member_id);
create index if not exists golf_trip_shared_plans_owner on public.golf_trip_shared_plans (golf_trip_id, owner_member_id);

alter table public.golf_trip_shared_plans enable row level security;
alter table public.golf_trip_shared_plan_people enable row level security;
revoke all on public.golf_trip_shared_plans from public, anon, authenticated;
revoke all on public.golf_trip_shared_plan_people from public, anon, authenticated;
grant all on public.golf_trip_shared_plans to service_role;
grant all on public.golf_trip_shared_plan_people to service_role;

commit;

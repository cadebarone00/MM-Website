-- Testimonials (project_specs.md "Feature: Testimonial collector", Part 1). Run only after owner approval.
-- Private table: no direct client access. The server (service role) reads and writes it:
--   * the admin page /admin/testimonials (list, approve, hide, edit, add one collected by text)
--   * the public website, which only ever gets APPROVED rows (name, role, quote, rating; never profile ids)
-- Safe to run twice.
create table if not exists public.testimonials (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid references public.profiles(id) on delete set null,   -- null for ones the owner adds by hand
  display_name text not null check (char_length(btrim(display_name)) between 1 and 60),
  role text check (role is null or char_length(role) <= 60),
  quote text not null check (char_length(btrim(quote)) between 10 and 600),
  edited_quote text check (edited_quote is null or char_length(btrim(edited_quote)) between 10 and 600), -- typo fixes; the original stays in `quote`
  rating smallint check (rating is null or rating between 1 and 5),
  anonymous boolean not null default false,
  permission boolean not null default false,                            -- "Balata may show this on its website and in marketing"
  status text not null default 'pending' check (status in ('pending', 'approved', 'hidden')),
  source text not null default 'app' check (source in ('app', 'manual')),
  milestone text check (milestone is null or milestone in ('fifthRound', 'firstTrip', 'firstTourney', 'firstLeague', 'thirtyDays')),
  created_at timestamptz not null default now(),
  approved_at timestamptz,
  -- Nothing can be approved without the person's permission (FTC fake-review rule).
  constraint testimonials_approved_needs_permission check (status <> 'approved' or permission)
);
create index if not exists testimonials_status_created_idx on public.testimonials (status, created_at desc);
alter table public.testimonials enable row level security;
revoke all on public.testimonials from public, anon, authenticated;
grant select, insert, update on public.testimonials to service_role;

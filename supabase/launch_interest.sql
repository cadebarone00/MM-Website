-- Public "coming soon" website (project_specs.md, owner 2026-12-12): emails from the "Notify me" box.
-- Safe to run more than once. Only the server (service role) reads or writes this table; nobody else can.
create table if not exists public.launch_interest (
  email text primary key check (length(email) between 6 and 320 and email = lower(email)),
  created_at timestamptz not null default now()
);

alter table public.launch_interest enable row level security;
-- No policies on purpose: visitors and signed-in accounts get no access. The service role skips RLS.
revoke all on public.launch_interest from anon, authenticated;

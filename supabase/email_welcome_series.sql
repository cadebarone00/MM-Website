-- Welcome series for people on the Balata email list (project_specs.md "Welcome series + HQ Email schedule + HQ Social
-- schedule", Phase 1, owner approved 2026-12-19).
-- 1. Each waitlist row gets a private random unsubscribe code (used in the email's unsubscribe link) and an unsubscribed time.
-- 2. A record of which welcome emails each person got, so nobody ever gets the same one twice.
-- Safe to run more than once. Additive only: nothing existing changes.

create extension if not exists pgcrypto;

alter table public.launch_interest
  add column if not exists unsubscribe_token uuid not null default gen_random_uuid(),
  add column if not exists unsubscribed_at timestamptz;

create unique index if not exists launch_interest_unsubscribe_token_idx on public.launch_interest (unsubscribe_token);

create table if not exists public.email_series_sends (
  email text not null references public.launch_interest (email) on delete cascade,
  step text not null check (step in ('day3', 'day7')),
  sent_at timestamptz not null default now(),
  primary key (email, step)
);

alter table public.email_series_sends enable row level security;
-- No policies on purpose: only the server (service role) reads or writes this, like launch_interest.
revoke all on public.email_series_sends from anon, authenticated;

-- Check it: every waitlist row now has a code, and the sends table exists (empty to start).
select count(*) as people, count(unsubscribe_token) as with_code from public.launch_interest;
select count(*) as series_emails_sent from public.email_series_sends;

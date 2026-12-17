-- Email list with topics (project_specs.md "Email list with topics from the website Notify me box", owner 2026-12-17).
-- Adds proof columns to the waitlist table: did they say yes to list emails, when, on which page, and the exact words they saw.
-- Safe to run more than once. Run BEFORE the website deploy that adds the checkbox.

alter table public.launch_interest
  add column if not exists email_list_opt_in boolean not null default false,
  add column if not exists opt_in_at timestamptz,
  add column if not exists opt_in_source text,
  add column if not exists opt_in_wording text,
  add column if not exists email_list_synced_at timestamptz;

-- Owner decision 2026-12-17: everyone who joined the waitlist before the checkbox existed counts as a yes.
-- Only rows with no source yet (= signed up before this change); every new signup gets a source, so a second run changes nothing.
update public.launch_interest
set email_list_opt_in = true,
    opt_in_at = created_at,
    opt_in_source = 'waitlist before checkbox (owner decision 2026-12-17)',
    opt_in_wording = 'Joined the Balata waitlist ("Notify me") before the email list checkbox existed.'
where opt_in_source is null;

-- Finds people still waiting to be added to Resend quickly.
create index if not exists launch_interest_email_list_pending_idx
  on public.launch_interest (created_at)
  where email_list_opt_in and email_list_synced_at is null;

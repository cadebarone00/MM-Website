-- Welcome email on sign-up (owner 2026-12-13, project_specs.md "Welcome email on sign-up").
-- Remembers when each golfer was sent the Balata welcome email, so it's only ever sent once.
-- Safe to run more than once. Existing golfers are marked as already handled, so only NEW sign-ups get it automatically.

alter table public.profiles add column if not exists welcome_email_sent_at timestamptz;

-- People who already finished sign-up before this existed get the email by hand from Gmail, not automatically.
update public.profiles
set welcome_email_sent_at = coalesce(activated_at, created_at, now())
where welcome_email_sent_at is null
  and activated_at is not null
  -- Deleted accounts are locked (guard_profile_rows) and never get emails, so they're left alone.
  and deleted_at is null
  and not exists (select 1 from public.account_deletions d where d.account_id = profiles.id);

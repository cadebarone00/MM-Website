-- Bans + comment report review (owner 2026-12-21; Apple App Review Guideline 1.2: the developer can remove people who
-- post objectionable content and acts on reports within 24 hours).
--
--   account_bans                       one row per ban: until (null = for good), why, who did it, lifted_at when undone
--   live_round_comment_reports         + resolved_at / resolved_by, so HQ can mark comment reports dealt with
--   account_ban_end_sessions(profile)  signs the banned person out everywhere (their phone has to log in again, and
--                                      the login itself is refused by the auth ban the server sets at the same time)
--
-- Safe to run more than once. Service role only (the website server); no one reads these from the app directly.

create table if not exists public.account_bans (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles(id) on delete cascade,
  until timestamptz,
  reason text check (reason is null or length(reason) <= 500),
  banned_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  lifted_at timestamptz,
  lifted_by uuid references public.profiles(id) on delete set null
);
create index if not exists account_bans_profile on public.account_bans (profile_id, created_at desc);

alter table public.account_bans enable row level security;
revoke all on table public.account_bans from public, anon, authenticated;
grant select, insert, update on table public.account_bans to service_role;

alter table public.live_round_comment_reports add column if not exists resolved_at timestamptz;
alter table public.live_round_comment_reports add column if not exists resolved_by uuid references public.profiles(id) on delete set null;

create or replace function public.account_ban_end_sessions(p_profile uuid)
returns void language plpgsql security definer set search_path = public, auth as $$
begin
  delete from auth.sessions where user_id = p_profile;
end $$;
revoke all on function public.account_ban_end_sessions(uuid) from public, anon, authenticated;
grant execute on function public.account_ban_end_sessions(uuid) to service_role;

-- Check: select to_regclass('public.account_bans') is not null as bans,
--   exists (select 1 from information_schema.columns where table_name = 'live_round_comment_reports' and column_name = 'resolved_at') as comment_reports;
-- Undo: drop function public.account_ban_end_sessions(uuid); drop table public.account_bans;
--   alter table public.live_round_comment_reports drop column resolved_by, drop column resolved_at;

-- Published scoreboard creatives. Drafts remain in the admin's browser.
-- Apply through the project's normal migration process; never run automatically from the app.
create table if not exists public.board_ad_schedule (
  day date primary key,
  lineup jsonb not null,
  updated_at timestamptz not null default now()
);
alter table public.board_ad_schedule enable row level security;
revoke all on public.board_ad_schedule from public, anon, authenticated;
grant select, insert, update, delete on public.board_ad_schedule to service_role;

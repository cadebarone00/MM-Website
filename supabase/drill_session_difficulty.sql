-- Apply manually after drill_sessions.sql. Existing sessions remain unchanged.
alter table public.drill_sessions add column if not exists difficulty text check (difficulty in ('Easy', 'Medium', 'Hard'));
alter table public.drill_sessions add column if not exists cancelled_at timestamptz;
create index if not exists drill_sessions_player_difficulty on public.drill_sessions (player, drill_id, difficulty, finished_at desc);

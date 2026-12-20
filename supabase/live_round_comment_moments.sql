-- Round comments: which hole each comment was written on
-- (docs/superpowers/specs/2026-12-20-round-comments-graph-design.md, owner approved 2026-12-20).
--
-- Every comment on a round now remembers the moment it was sent, so the app can show a tag next to the name (PRE, H4,
-- POST) and replay the comments along the round graph. The server stamps it when the comment is sent and it never
-- changes afterwards.
--
--   live_round_comments.phase   'pre'   = before the round started (nothing writes this yet; a later job will)
--                               'round' = during the round, on the hole in `hole`
--                               'post'  = after the last hole was entered
--                               null    = an old comment from before this file was run (no tag, never guessed)
--   live_round_comments.hole    the real hole number; set only when phase = 'round'
--
-- Nothing existing is changed or filled in. Access stays the same as the table (service role only).
-- Prerequisite: supabase/live_round_engagement.sql.
-- Safe to run more than once. NOT run yet.

begin;

alter table public.live_round_comments add column if not exists phase text
  check (phase is null or phase in ('pre', 'round', 'post'));
alter table public.live_round_comments add column if not exists hole smallint
  check (hole is null or hole between 1 and 99);

-- A hole is saved exactly when the comment was made during the round.
alter table public.live_round_comments drop constraint if exists live_round_comments_moment;
alter table public.live_round_comments add constraint live_round_comments_moment
  check ((phase is not distinct from 'round') = (hole is not null));

commit;

-- Tell the API the table has new columns.
notify pgrst, 'reload schema';

-- Undo (development only):
--   alter table public.live_round_comments drop constraint if exists live_round_comments_moment;
--   alter table public.live_round_comments drop column if exists hole, drop column if exists phase;

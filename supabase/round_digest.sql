-- supabase/round_digest.sql
-- The golfer's grouped updates, Part 3 (docs/superpowers/plans/2026-12-24-golfer-round-digest.md): reactions,
-- comments, new followers, likes and in-app sends in one update. After the round's wrap-up, a "later" update at most
-- once a day when new likes / sends / comments come in. This lets live_round_engagement_pushes remember that kind.
-- Prerequisites: live_round_engagement.sql. Safe to run more than once. NOT run yet. Owner runs it in Supabase → SQL Editor.

begin;

alter table public.live_round_engagement_pushes drop constraint if exists live_round_engagement_pushes_kind_check;
alter table public.live_round_engagement_pushes add constraint live_round_engagement_pushes_kind_check check (kind in ('during', 'final', 'later'));

commit;

-- Undo (development only):
--   delete from public.live_round_engagement_pushes where kind = 'later';
--   alter table public.live_round_engagement_pushes drop constraint live_round_engagement_pushes_kind_check;
--   alter table public.live_round_engagement_pushes add constraint live_round_engagement_pushes_kind_check check (kind in ('during', 'final'));

-- Round posts (docs/superpowers/specs/2026-12-07-live-round-reactions-comments-design.md §5b, owner 2026-12-07): every
-- saved round opens the live round page (comments + reactions), and its owner can change two things on it afterwards.
--
--   player_rounds.round_private    true = only the owner sees this round (and its comments); still counts for their
--                                  own stats and handicap. Default false (follows the profile's privacy).
--   player_rounds.engagement_off   true = comments & reactions off on this round (owner's switch on the round page).
--
-- Access: unchanged (service role writes through the app's server, which checks the owner).
-- Prerequisites: player_rounds.sql, live_round_engagement.sql. Safe to run more than once.
-- NOT run yet: Cade runs it in the Supabase SQL Editor.

alter table public.player_rounds add column if not exists round_private boolean not null default false;
alter table public.player_rounds add column if not exists engagement_off boolean not null default false;

-- Undo (development only):
--   alter table public.player_rounds drop column round_private, drop column engagement_off;

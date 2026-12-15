-- supabase/app_feed_sponsored.sql
-- Play home Feed: a post can be marked "Sponsored" (owner 2026-12-14). The app shows a small gold "SPONSORED POST" tag
-- at the bottom right of that post. Run after app_feed_posts.sql and app_feed_builder.sql. Safe to run more than once.
-- Adds one yes/no column (default no, so every existing post stays as it is). Changes no other table.
-- Undo (development only): alter table public.app_feed_posts drop column sponsored;

alter table public.app_feed_posts add column if not exists sponsored boolean not null default false;

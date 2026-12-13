-- Run after app_feed_posts.sql. Drafts and future posts are filtered by the app API.
alter table public.app_feed_posts add column if not exists is_draft boolean not null default false;

-- Artwork URLs are public, including for drafts. Uploads are server/service-role only.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('feed-artwork', 'feed-artwork', true, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update set public = excluded.public, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

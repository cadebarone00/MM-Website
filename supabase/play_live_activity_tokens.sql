-- Play Live Activities: Apple update tokens for the signed-in player's shared Play round.
-- Requires profiles and the existing Live Activity APNs setup. The last delivered display state includes the player?s round score; comments are not stored here.
-- The round id is intentionally not a foreign key: deleting a round must not delete its token before the activity ends.
create table if not exists public.play_live_activity_tokens (
  token text primary key check (token ~ '^[0-9a-f]+$' and length(token) between 16 and 400),
  profile_id uuid not null references public.profiles(id) on delete cascade,
  round_id uuid not null,
  bundle_id text not null check (bundle_id in ('site.themaroon.app', 'site.themaroon.app.dev')),
  last_state jsonb not null,
  ended boolean not null default false,
  last_seen_at timestamptz not null default now()
);
create index if not exists play_live_activity_tokens_round on public.play_live_activity_tokens(round_id) where not ended;
alter table public.play_live_activity_tokens enable row level security;
revoke all on public.play_live_activity_tokens from public, anon, authenticated;
grant select, insert, update, delete on public.play_live_activity_tokens to service_role;
create or replace function public.play_live_activity_tokens_scrub_closed()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.deleted_at is not null and old.deleted_at is null then delete from play_live_activity_tokens where profile_id = new.id; end if;
  return new;
end;
$$;
drop trigger if exists profiles_play_live_activity_tokens_scrub_closed on public.profiles;
create trigger profiles_play_live_activity_tokens_scrub_closed after update of deleted_at on public.profiles
for each row execute function public.play_live_activity_tokens_scrub_closed();
revoke all on function public.play_live_activity_tokens_scrub_closed() from public, anon, authenticated;

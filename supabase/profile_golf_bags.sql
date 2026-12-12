-- Profile golf bags: accessed only through the authenticated app API.
create table if not exists public.profile_golf_bags (
  profile_id uuid primary key references public.profiles(id) on delete cascade,
  clubs jsonb not null check (jsonb_typeof(clubs) = 'array' and jsonb_array_length(clubs) = 14),
  ball text not null default '' check (char_length(ball) <= 100),
  updated_at timestamptz not null default now()
);
alter table public.profile_golf_bags enable row level security;
revoke all on public.profile_golf_bags from anon, authenticated;

-- supabase/shared_round_attest.sql
-- Attesting in Play rounds (project_specs.md "Round Setup flow" Phase 3, owner 2026-12-07).
--   * setup.attestPairs = [[profileA, profileB], …]: two people in the round attest each other (each person in one pair;
--     never a guest; only in an Everyone round, where each player enters their own score). The server checks the pairs.
--   * Each partner also enters the OTHER's score: shared_round_attest_holes (round · attester · player · hole · strokes).
--     Only the paired partner writes their copy, only while the round is live and before their own card is submitted.
--   * get_shared_round also returns "attestHoles" (both partners' copies), so the phones can show mismatches in red.
--   * The website refuses Submit & Save unless every hole matches both ways (lib/platform/playAttest.ts).
--
-- Prerequisites: shared_rounds.sql, shared_round_scorekeeper.sql, shared_round_one_live.sql, shared_round_own_scores.sql.
-- Additive only (one new table, two new functions, get_shared_round gains a field). Safe to run more than once.

begin;

create table if not exists public.shared_round_attest_holes (
  round_id uuid not null references public.shared_rounds(id) on delete cascade,
  attester_id uuid not null references public.profiles(id) on delete cascade,
  player_id uuid not null references public.profiles(id) on delete cascade,
  hole integer not null check (hole between 1 and 18),
  strokes integer check (strokes between 1 and 20),
  updated_at timestamptz not null default now(),
  primary key (round_id, attester_id, player_id, hole),
  check (attester_id <> player_id)
);
alter table public.shared_round_attest_holes enable row level security;
revoke all on public.shared_round_attest_holes from anon, authenticated;

-- The app asks this before showing the Attest switch (missing function = this file hasn't been run yet).
create or replace function public.shared_round_attest_ready()
returns boolean language sql stable set search_path = public as $$ select true $$;

-- Whether p_attester and p_player are a pair in this round's setup.attestPairs.
create or replace function public.shared_round_attest_pair(p_round uuid, p_attester uuid, p_player uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from shared_rounds r, jsonb_array_elements(coalesce(r.setup->'attestPairs', '[]'::jsonb)) pair
    where r.id = p_round and jsonb_typeof(pair) = 'array' and jsonb_array_length(pair) = 2
      and ((pair->>0 = p_attester::text and pair->>1 = p_player::text) or (pair->>0 = p_player::text and pair->>1 = p_attester::text)));
$$;

-- My copy of my partner's score on a hole (null clears it).
create or replace function public.set_shared_round_attest(p_profile uuid, p_round uuid, p_player uuid, p_hole integer, p_strokes integer)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from shared_rounds where id = p_round and status = 'live') then raise exception 'This round has ended.' using errcode = '22023'; end if;
  if not exists (select 1 from shared_rounds where id = p_round and setup->>'scoring' = 'everyone') then
    raise exception 'Attesting needs everyone scoring.' using errcode = '22023';
  end if;
  if not shared_round_attest_pair(p_round, p_profile, p_player) then
    raise exception 'You don''t attest that player in this round.' using errcode = '42501';
  end if;
  if not exists (select 1 from shared_round_players where round_id = p_round and profile_id = p_profile and status = 'joined') then
    raise exception 'You''re not in this round.' using errcode = '42501';
  end if;
  if not exists (select 1 from shared_round_players where round_id = p_round and profile_id = p_player and status in ('invited', 'joined')) then
    raise exception 'That player isn''t in this round.' using errcode = '22023';
  end if;
  if exists (select 1 from shared_round_players where round_id = p_round and profile_id = p_profile and submitted_at is not null) then
    raise exception 'Your card is already submitted.' using errcode = '22023';
  end if;
  insert into shared_round_attest_holes (round_id, attester_id, player_id, hole, strokes) values (p_round, p_profile, p_player, p_hole, p_strokes)
  on conflict (round_id, attester_id, player_id, hole) do update set strokes = excluded.strokes, updated_at = now();
end $$;

-- The whole round (same as shared_round_own_scores.sql) plus attestHoles.
create or replace function public.get_shared_round(p_profile uuid, p_round uuid)
returns jsonb language sql stable security definer set search_path = public as $$
  select case when not exists (select 1 from shared_round_players where round_id = p_round and profile_id = p_profile and status = 'joined') then null else
    jsonb_build_object(
      'id', r.id, 'host', r.host, 'status', r.status, 'setup', r.setup, 'startedAt', r.started_at,
      'players', (select coalesce(jsonb_agg(jsonb_build_object('profileId', p.profile_id, 'name', pr.display_name, 'position', p.position, 'status', p.status,
                    'submittedAt', p.submitted_at) order by p.position), '[]'::jsonb)
                  from shared_round_players p join profiles pr on pr.id = p.profile_id where p.round_id = r.id),
      'holes', (select coalesce(jsonb_agg(jsonb_build_object('profileId', h.profile_id, 'hole', h.hole, 'strokes', h.strokes,
                  'putts', h.putts, 'fairway', h.fairway, 'green', h.green)), '[]'::jsonb)
                from shared_round_holes h where h.round_id = r.id),
      'guestHoles', (select coalesce(jsonb_agg(jsonb_build_object('guestId', g.guest_id, 'hole', g.hole, 'strokes', g.strokes)), '[]'::jsonb)
                from shared_round_guest_holes g where g.round_id = r.id),
      'picks', (select coalesce(jsonb_agg(jsonb_build_object('hole', k.hole, 'pick', k.pick)), '[]'::jsonb)
                from shared_round_picks k where k.round_id = r.id),
      'attestHoles', (select coalesce(jsonb_agg(jsonb_build_object('attesterId', a.attester_id, 'playerId', a.player_id, 'hole', a.hole, 'strokes', a.strokes)), '[]'::jsonb)
                from shared_round_attest_holes a where a.round_id = r.id))
  end
  from shared_rounds r where r.id = p_round;
$$;

-- Only the server (service role) calls these, like the other shared round functions.
revoke all on function public.shared_round_attest_ready() from public, anon, authenticated;
revoke all on function public.shared_round_attest_pair(uuid, uuid, uuid) from public, anon, authenticated;
revoke all on function public.set_shared_round_attest(uuid, uuid, uuid, integer, integer) from public, anon, authenticated;
revoke all on function public.get_shared_round(uuid, uuid) from public, anon, authenticated;
grant execute on function public.shared_round_attest_ready() to service_role;
grant execute on function public.shared_round_attest_pair(uuid, uuid, uuid) to service_role;
grant execute on function public.set_shared_round_attest(uuid, uuid, uuid, integer, integer) to service_role;
grant execute on function public.get_shared_round(uuid, uuid) to service_role;

commit;

-- Check (should return true):
-- select public.shared_round_attest_ready();

-- supabase/scaling_indexes.sql — database shortcuts (indexes) for 50,000 monthly users.
-- project_specs.md "Change: Database shortcuts + photo diet + green checks" Part A; rules in docs/architecture/scaling.md (rule 8).
--
-- What it does: adds a shortcut for each everyday lookup that today reads the whole table (e.g. "which leagues am I in").
-- Safe: it only ADDS indexes (no data changes). For each one it first checks that the table and column exist and that no
-- index already starts with that column; if so it skips it. Running it twice does nothing the second time.
-- Run once in Supabase → SQL Editor. Small tables finish instantly.

do $$
declare
  wanted text[][] := array[
    -- table,                      column,        why
    ['league_players',            'profile_id',  'my leagues (Profile, Leagues tab)'],
    ['code_tournament_players',   'profile_id',  'my tourneys'],
    ['play_round_lobby_players',  'profile_id',  'my round invites (Play home badge)'],
    ['tournament_players',        'profile_id',  'my tournaments'],
    ['play_live_activity_tokens', 'profile_id',  'my lock-screen Live Activities'],
    ['trip_push_subscriptions',   'profile_id',  'sign-out clears my trip pushes'],
    ['app_announcement_views',    'profile_id',  'announcements I already saw (every app open)'],
    ['testimonials',              'profile_id',  'my review'],
    ['golf_course_external_ids',  'external_id', 'course lookup by its outside id (Predict, board)'],
    ['shared_rounds',             'status',      'live Play rounds'],
    ['play_round_lobbies',        'status',      'open round lobbies'],
    ['leagues',                   'status',      'active leagues'],
    ['code_tournament_rounds',    'round_date',  'tourney rounds on a day'],
    ['scoring_groups',            'started_at',  'trip groups that started']
  ];
  i int;
  t text; c text; idx text;
begin
  for i in 1 .. array_length(wanted, 1) loop
    t := wanted[i][1]; c := wanted[i][2];
    if to_regclass('public.' || t) is null then
      raise notice 'skip %: table not in this database', t; continue;
    end if;
    if not exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = t and column_name = c) then
      raise notice 'skip %.%: column not in this database', t, c; continue;
    end if;
    -- An index (or primary key / unique) whose FIRST column is this one already does the job.
    if exists (
      select 1 from pg_index ix
      join pg_attribute a on a.attrelid = ix.indrelid and a.attnum = ix.indkey[0]
      where ix.indrelid = ('public.' || t)::regclass and a.attname = c
    ) then
      raise notice 'skip %.%: already has a shortcut', t, c; continue;
    end if;
    idx := t || '_' || c || '_scale_idx';
    execute format('create index if not exists %I on public.%I (%I)', idx, t, c);
    raise notice 'added % (%)', idx, wanted[i][3];
  end loop;
end $$;

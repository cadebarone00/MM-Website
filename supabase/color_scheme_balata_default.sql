-- supabase/color_scheme_balata_default.sql
-- Balata green becomes the default colour scheme (owner 2026-12-22; lib/theme/colorSchemes.ts DEFAULT_COLOR_SCHEME = 'balata').
--
-- What this does, in plain words:
--   1. Lets 'balata' be saved as a colour scheme (Settings → Appearance), next to the ones that were already allowed.
--   2. Makes 'balata' the default for NEW rows in profile_preferences (it used to be 'maroon').
--   3. Updates set_my_preference (the save function) so the Settings page can save 'balata'.
--
-- What it does NOT do:
--   * It does not change anyone's saved row. A row is only made the first time a golfer saves ANY preference
--     (notifications, yards/meters, tees...), and it was given 'maroon' automatically then. There is no record of
--     whether a golfer picked The Maroon on purpose or just never touched the colour picker, so those rows can't be
--     told apart and are left as they are. Golfers with no row already get Balata from the website code.
--     (If the owner later decides everyone on 'maroon' should move to Balata anyway, that is a separate, deliberate
--     one-line update; it is not in this file.)
--   * It does not touch tournaments, trips or the Maroon Masters. Their colours live in tournaments.branding /
--     the trip's own mod, not in this column, so the Maroon Masters and the founding Maroon tournament stay maroon.
--
-- How to run: Supabase dashboard → SQL Editor → New query → paste this whole file → Run.
-- Prerequisite: profile_preferences.sql (with the color_scheme column). Safe to run more than once.
-- Undo: alter table public.profile_preferences alter column color_scheme set default 'maroon';
--       (keeping 'balata' allowed is harmless; the website falls back to Balata for anything it doesn't know anyway).

begin;

-- 1. The allowed list: drop whichever colour-scheme check is there now (Postgres named the first one itself), add the new one.
do $$
declare v_name text;
begin
  for v_name in
    select c.conname from pg_constraint c
    where c.conrelid = 'public.profile_preferences'::regclass and c.contype = 'c' and pg_get_constraintdef(c.oid) like '%color_scheme%'
  loop
    execute format('alter table public.profile_preferences drop constraint %I', v_name);
  end loop;
end;
$$;
alter table public.profile_preferences add constraint profile_preferences_color_scheme_check
  check (color_scheme in ('balata', 'maroon', 'green', 'navy', 'desert', 'rivalry', 'midnight', 'stone'));

-- 2. New rows start on Balata.
alter table public.profile_preferences alter column color_scheme set default 'balata';

-- 3. Saving: set_my_preference has been rewritten by several files over time (profile_preferences, golf_presets,
--    notification_levels, predict_notifications, live_round_engagement). Rather than paste in a copy that might be
--    missing one of them, this takes the version that is live in the database and only adds 'balata' to its colour list.
do $$
declare v_def text;
begin
  v_def := pg_get_functiondef('public.set_my_preference(uuid, jsonb)'::regprocedure);
  if position('''balata''' in v_def) = 0 then
    if position('not in (''maroon'', ''green''' in v_def) = 0 then
      raise exception 'set_my_preference has no colour list to update; run profile_preferences.sql first.';
    end if;
    execute replace(v_def, 'not in (''maroon'', ''green''', 'not in (''balata'', ''maroon'', ''green''');
  end if;
end;
$$;

commit;

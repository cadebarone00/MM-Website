-- Predict round bonus (owner 2026-12-17, project_specs.md "Predict coins: start + round bonus").
-- Every wallet gets 500 more coins when each trip round starts. bonus_rounds = how many round bonuses this wallet has
-- already been given, so each one is added once. Safe to run more than once; changes no existing coins.
-- Run after golf_trip_predict_books.sql.
alter table public.golf_trip_predict_books
  add column if not exists bonus_rounds integer not null default 0;

do $$ begin
  alter table public.golf_trip_predict_books
    add constraint golf_trip_predict_books_bonus_rounds_check check (bonus_rounds >= 0 and bonus_rounds <= 100);
exception when duplicate_object then null; end $$;

notify pgrst, 'reload schema';

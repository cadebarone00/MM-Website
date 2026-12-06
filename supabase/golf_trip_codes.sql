begin;
-- Stable identifier only: this is not an invitation or authorization token.
alter table public.golf_trips add column if not exists trip_code text;
create unique index if not exists golf_trips_trip_code_unique on public.golf_trips (trip_code);
create or replace function public.new_golf_trip_code() returns text
language plpgsql volatile set search_path = public as $$
declare candidate text;
begin
  loop
    candidate := upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8));
    exit when not exists (select 1 from public.golf_trips where trip_code = candidate);
  end loop;
  return candidate;
end $$;
update public.golf_trips set trip_code = public.new_golf_trip_code() where trip_code is null;
alter table public.golf_trips alter column trip_code set default public.new_golf_trip_code();
alter table public.golf_trips alter column trip_code set not null;
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'golf_trips_trip_code_format' and conrelid = 'public.golf_trips'::regclass) then
    alter table public.golf_trips add constraint golf_trips_trip_code_format check (trip_code ~ '^[A-F0-9]{8}$');
  end if;
end $$;
create or replace function public.keep_golf_trip_code() returns trigger language plpgsql set search_path = public as $$
begin
  if new.trip_code is distinct from old.trip_code then raise exception 'Trip ID cannot be changed'; end if;
  return new;
end $$;
drop trigger if exists golf_trip_code_immutable on public.golf_trips;
create trigger golf_trip_code_immutable before update of trip_code on public.golf_trips for each row execute function public.keep_golf_trip_code();
revoke all on function public.new_golf_trip_code() from public, anon, authenticated;
grant execute on function public.new_golf_trip_code() to service_role;
commit;

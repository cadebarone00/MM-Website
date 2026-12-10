-- Golf Trip → Predict: one odds calculation per trip at a time (owner 2026-12-08: "the most optimal way for heavy amounts of
-- hole inputs during the trip and a lot of rounds finishing at the same time"). Every score save notes that the trip needs
-- new odds (requested_at); one server worker claims the trip (running_until), works the odds out, and goes again when more
-- came in meanwhile. Other saves see it's taken and finish straight away. A crashed worker's claim runs out by itself.
-- Server only (service role); safe to run twice.
create table if not exists public.golf_trip_predict_refresh (
  golf_trip_id uuid primary key references public.golf_trips(id) on delete cascade,
  requested_at timestamptz not null default now(),   -- the newest save that needs new odds
  running_until timestamptz,                          -- a worker has the trip until then (null = free)
  started_at timestamptz                              -- when the current / last run started
);
alter table public.golf_trip_predict_refresh enable row level security;
revoke all on public.golf_trip_predict_refresh from anon, authenticated;

-- A save: note that the trip needs new odds (now).
create or replace function public.request_predict_refresh(p_trip uuid)
returns void language sql security definer set search_path = public as $$
  insert into golf_trip_predict_refresh (golf_trip_id, requested_at) values (p_trip, now())
  on conflict (golf_trip_id) do update set requested_at = now();
$$;

-- Claim the trip for p_seconds when it's free (or its claim ran out). True = this worker has it.
create or replace function public.claim_predict_refresh(p_trip uuid, p_seconds integer)
returns boolean language plpgsql security definer set search_path = public as $$
begin
  update golf_trip_predict_refresh set running_until = now() + make_interval(secs => p_seconds), started_at = now()
  where golf_trip_id = p_trip and (running_until is null or running_until < now());
  return found;
end $$;

-- Let the trip go. True = a save came in after this run started (go again).
create or replace function public.release_predict_refresh(p_trip uuid)
returns boolean language plpgsql security definer set search_path = public as $$
declare v_more boolean;
begin
  update golf_trip_predict_refresh set running_until = null where golf_trip_id = p_trip
  returning requested_at > started_at into v_more;
  return coalesce(v_more, false);
end $$;

revoke all on function public.request_predict_refresh(uuid) from public, anon, authenticated;
revoke all on function public.claim_predict_refresh(uuid, integer) from public, anon, authenticated;
revoke all on function public.release_predict_refresh(uuid) from public, anon, authenticated;
grant execute on function public.request_predict_refresh(uuid) to service_role;
grant execute on function public.claim_predict_refresh(uuid, integer) to service_role;
grant execute on function public.release_predict_refresh(uuid) to service_role;

-- To undo: drop function public.release_predict_refresh(uuid); drop function public.claim_predict_refresh(uuid, integer);
--   drop function public.request_predict_refresh(uuid); drop table public.golf_trip_predict_refresh;

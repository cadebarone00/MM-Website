-- Golf Trip → Predict uses far less server time (owner 2026-12-16; project_specs.md "Predict uses far less server time").
-- Adds to supabase/golf_trip_predict_refresh.sql (run that one first). The "midnight odds" (Biggest Movers' start of the
-- day) used to be remembered in one server's memory, so Vercel's other servers worked them out again and again. Now the
-- database remembers when they were last worked out, for every server. Server only (service role); safe to run twice.
alter table public.golf_trip_predict_refresh add column if not exists morning_at timestamptz;  -- midnight odds last worked out

-- Claim the trip's midnight odds when they weren't worked out in the last p_minutes. True = this server works them out.
-- A trip with no row yet gets one (its requested_at is set far in the past, so it never looks like a new score).
create or replace function public.claim_predict_morning(p_trip uuid, p_minutes integer)
returns boolean language plpgsql security definer set search_path = public as $$
begin
  insert into golf_trip_predict_refresh (golf_trip_id, requested_at, morning_at) values (p_trip, 'epoch', now())
  on conflict (golf_trip_id) do update set morning_at = now()
  where golf_trip_predict_refresh.morning_at is null
     or golf_trip_predict_refresh.morning_at < now() - make_interval(mins => p_minutes);
  return found;
end $$;

revoke all on function public.claim_predict_morning(uuid, integer) from public, anon, authenticated;
grant execute on function public.claim_predict_morning(uuid, integer) to service_role;

-- To undo: drop function public.claim_predict_morning(uuid, integer);
--   alter table public.golf_trip_predict_refresh drop column morning_at;

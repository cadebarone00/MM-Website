-- supabase/shared_round_one_live.sql
-- One open round at a time (project_specs.md, owner 2026-11-29): a player can be in only one live Play round. Starting a
-- round, accepting an invite and joining by code all make the player 'joined', so one trigger on shared_round_players
-- covers all three. The refusal (22023) rolls back the whole start / join, and the app shows its message.
--
-- Prerequisites: shared_rounds.sql. Safe to run more than once.
-- Undo: drop trigger shared_round_players_one_live on public.shared_round_players;
--   drop function public.shared_round_players_one_live();

create or replace function public.shared_round_players_one_live()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.status <> 'joined' or (tg_op = 'UPDATE' and old.status = 'joined') then return new; end if;
  -- Two starts at the same moment wait for each other here, so both can't slip through.
  perform 1 from profiles where id = new.profile_id for update;
  if exists (
    select 1 from shared_round_players p join shared_rounds r on r.id = p.round_id
    where p.profile_id = new.profile_id and p.status = 'joined' and r.status = 'live' and p.round_id <> new.round_id
  ) then
    raise exception 'You''re already in a round. Finish, delete or leave it first.' using errcode = '22023';
  end if;
  return new;
end $$;

drop trigger if exists shared_round_players_one_live on public.shared_round_players;
create trigger shared_round_players_one_live before insert or update of status on public.shared_round_players
  for each row execute function public.shared_round_players_one_live();
revoke all on function public.shared_round_players_one_live() from public, anon, authenticated;

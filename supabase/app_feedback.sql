-- Private app feedback; run only after owner approval. No direct client access.
create table if not exists public.app_feedback (
  id bigint generated always as identity primary key,
  author_id uuid references auth.users(id) on delete set null,
  message text not null check (char_length(btrim(message)) between 1 and 4000),
  created_at timestamptz not null default now()
);
alter table public.app_feedback enable row level security;
revoke all on public.app_feedback from public, anon, authenticated;
grant select, insert on public.app_feedback to service_role;
grant usage, select on sequence public.app_feedback_id_seq to service_role;

create or replace function public.submit_app_feedback(p_author uuid, p_message text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if p_author is null or not exists (select 1 from auth.users where id = p_author) then raise exception 'Invalid account' using errcode = '42501'; end if;
  if char_length(btrim(coalesce(p_message, ''))) not between 1 and 4000 then raise exception 'Invalid feedback' using errcode = '22023'; end if;
  perform pg_advisory_xact_lock(hashtextextended(p_author::text, 0));
  if (select count(*) from app_feedback where author_id = p_author and created_at > now() - interval '1 hour') >= 5 then raise exception 'Too many submissions' using errcode = '54000'; end if;
  insert into app_feedback (author_id, message) values (p_author, btrim(p_message));
end;
$$;
revoke all on function public.submit_app_feedback(uuid, text) from public, anon, authenticated;
grant execute on function public.submit_app_feedback(uuid, text) to service_role;

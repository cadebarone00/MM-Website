-- supabase/signup_gate_apple_google.sql
-- Sign in with Apple + Google in the app (owner 2026-12-21, docs/superpowers/specs/2026-12-21-app-apple-google-sign-in-design.md).
-- The Before User Created hook now lets new accounts come from email, Apple or Google. Everything else is the same as
-- signup_testers_any_email.sql: 'closed' still refuses everyone, anonymous sign-ups and blank emails are still refused,
-- and in 'testers' mode the allowlist check still honors testers_any_email. A Hide My Email relay address is a real
-- email, so it passes. This file does NOT change the registration mode.
--
-- Run once in prod (SQL Editor) BEFORE the Apple / Google TestFlight build. Prerequisites: signup_gate.sql,
-- signup_gate_birthday_after.sql, signup_testers_any_email.sql. Safe to run more than once.
-- Undo: run signup_testers_any_email.sql's function again (but note that file also sets mode = 'testers').

begin;

create or replace function public.before_user_created_gate(event jsonb)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_user jsonb := coalesce(event -> 'user', '{}'::jsonb);
  v_email text := lower(btrim(coalesce(v_user ->> 'email', '')));
  v_provider text := coalesce(v_user -> 'app_metadata' ->> 'provider', 'email');
  v_mode text;
  v_any_email boolean;
begin
  select mode, testers_any_email into v_mode, v_any_email from registration_settings where id;
  if coalesce(v_mode, 'closed') = 'closed' then
    return jsonb_build_object('error', jsonb_build_object('http_code', 403, 'message', 'Registration is closed.'));
  end if;
  -- New accounts by email, Apple or Google (owner 2026-12-21).
  -- Anything but an explicit "false" counts as anonymous (refused): a malformed value can never make the hook raise.
  if coalesce(v_user ->> 'is_anonymous', 'false') <> 'false' or v_provider not in ('email', 'apple', 'google') or v_email = '' then
    return jsonb_build_object('error', jsonb_build_object('http_code', 403, 'message', 'New accounts can only be created with email, Apple or Google.'));
  end if;
  if v_mode = 'testers' and not coalesce(v_any_email, false)
     and not exists (select 1 from signup_allowlist where email_normalized = v_email) then
    return jsonb_build_object('error', jsonb_build_object('http_code', 403, 'message', 'Registration is invite-only right now.'));
  end if;
  return '{}'::jsonb;
end;
$$;
revoke all on function public.before_user_created_gate(jsonb) from public, anon, authenticated, service_role;
grant usage on schema public to supabase_auth_admin;
grant execute on function public.before_user_created_gate(jsonb) to supabase_auth_admin;

commit;

-- Check (should list email, apple, google):
-- select prosrc ~ 'apple' from pg_proc where proname = 'before_user_created_gate';

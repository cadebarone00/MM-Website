-- supabase/signup_testers_any_email.sql
-- Testing with ANY email (owner decision 2026-11-29): while registration mode is 'testers', anyone can sign up with
-- any email and finish as a tester (no Terms / Privacy step yet, a tester_activations row records it so they accept the
-- real documents at launch). The app is only handed out through TestFlight, so the email list isn't needed.
--
-- How: a switch on registration_settings, testers_any_email (on by this file).
--   * Before User Created hook: in 'testers' mode with the switch on, the allowlist check is skipped. Everything else
--     stays: 'closed' still refuses everyone, new accounts are still email-only.
--   * signup_tester_preview: in 'testers' mode with the switch on, every account counts as a tester.
-- signup_allowlist is kept (unused while the switch is on). Public launch = mode 'open' (Terms required), unchanged.
--
-- Prerequisites: signup_gate.sql, signup_gate_birthday_after.sql. Safe to run more than once. Changes one row
-- (registration_settings: switch on).
-- Undo (back to the email list): update public.registration_settings set testers_any_email = false where id;

begin;

alter table public.registration_settings add column if not exists testers_any_email boolean not null default false;

-- Same as signup_gate_birthday_after.sql, except the allowlist check honors testers_any_email.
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
  -- Beta: new accounts only by email (Apple / Google sign-up stays off).
  -- Anything but an explicit "false" counts as anonymous (refused): a malformed value can never make the hook raise.
  if coalesce(v_user ->> 'is_anonymous', 'false') <> 'false' or v_provider <> 'email' or v_email = '' then
    return jsonb_build_object('error', jsonb_build_object('http_code', 403, 'message', 'New accounts can only be created with email.'));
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

-- Same as signup_gate.sql, except testers_any_email makes every account a tester in 'testers' mode.
create or replace function public.signup_tester_preview(p_account uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select coalesce((select mode = 'testers' from registration_settings where id), false)
     and (coalesce((select testers_any_email from registration_settings where id), false)
          or exists (select 1 from signup_allowlist a join auth.users u on lower(u.email) = a.email_normalized where u.id = p_account));
$$;
revoke all on function public.signup_tester_preview(uuid) from public, anon, authenticated;
grant execute on function public.signup_tester_preview(uuid) to service_role;

update public.registration_settings set testers_any_email = true, mode = 'testers', updated_at = now() where id;

commit;

-- Check (should say: testers | true):
-- select mode, testers_any_email from public.registration_settings;

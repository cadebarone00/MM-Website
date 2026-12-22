-- Notification levels (owner 2026-12-08: "All / Important / Big moments / None" instead of a switch per type). Only
-- set_my_preference changes: the same function as supabase/predict_notifications.sql plus saving the level (kept inside
-- the notifications settings as "level"). Safe to run twice.
begin;

create or replace function public.set_my_preference(p_profile uuid, p_change jsonb)
returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_row public.profile_preferences;
begin
  if not exists (select 1 from profiles where id = p_profile and deleted_at is null) then
    raise exception 'No account found.' using errcode = '42501';
  end if;
  insert into profile_preferences (profile_id) values (p_profile) on conflict (profile_id) do nothing;
  select * into v_row from profile_preferences where profile_id = p_profile for update;

  if p_change ? 'notification' then
    if coalesce(p_change->>'notification', '') not in ('friendRequests', 'tripInvites', 'scoresPosted', 'bigMoments', 'travel', 'draftStarting', 'yourPick', 'chat', 'friendRounds', 'liveEngagement', 'predict')
       or coalesce(p_change->>'channel', '') not in ('push', 'email') or jsonb_typeof(p_change->'on') is distinct from 'boolean' then
      raise exception 'That notification setting isn''t one we know.' using errcode = '22023';
    end if;
    v_row.notifications := jsonb_set(
      case when v_row.notifications ? (p_change->>'notification') then v_row.notifications
           else v_row.notifications || jsonb_build_object(p_change->>'notification', '{}'::jsonb) end,
      array[p_change->>'notification', p_change->>'channel'], p_change->'on');
  elsif p_change ? 'notificationLevel' then
    -- One notification setting (owner 2026-12-08): all / important / big / none, kept with the notification settings.
    if coalesce(p_change->>'notificationLevel', '') not in ('all', 'important', 'big', 'none') then raise exception 'Choose All, Important, Big moments or None.' using errcode = '22023'; end if;
    v_row.notifications := v_row.notifications || jsonb_build_object('level', p_change->>'notificationLevel');
  elsif p_change ? 'distance' then
    if coalesce(p_change->>'distance', '') not in ('yards', 'meters') then raise exception 'Choose Yards or Meters.' using errcode = '22023'; end if;
    v_row.distance_unit := p_change->>'distance';
  elsif p_change ? 'usualTees' then
    if coalesce(p_change->>'usualTees', '') not in ('', 'Black', 'Blue', 'White', 'Gold', 'Red', 'Green') then raise exception 'Choose one of the tee colours.' using errcode = '22023'; end if;
    v_row.usual_tees := nullif(p_change->>'usualTees', '');
  elsif p_change ? 'scoreEntry' then
    if coalesce(p_change->>'scoreEntry', '') not in ('simple', 'full') then raise exception 'Choose Simple or Full.' using errcode = '22023'; end if;
    v_row.score_entry := p_change->>'scoreEntry';
  elsif p_change ? 'golf' then
    -- The server checks and fills in every field (lib/profile/preferences.ts golfPresetsFrom); here just a small object.
    if jsonb_typeof(p_change->'golf') is distinct from 'object' or length((p_change->'golf')::text) > 2000 then
      raise exception 'Those golf settings are not valid.' using errcode = '22023';
    end if;
    v_row.golf_presets := p_change->'golf';
  elsif p_change ? 'colorScheme' then
    if coalesce(p_change->>'colorScheme', '') not in ('balata', 'maroon', 'green', 'navy', 'desert', 'rivalry', 'midnight', 'stone') then raise exception 'Choose one of the colour schemes.' using errcode = '22023'; end if;
    v_row.color_scheme := p_change->>'colorScheme';
  else
    raise exception 'Nothing to save.' using errcode = '22023';
  end if;

  update profile_preferences set notifications = v_row.notifications, distance_unit = v_row.distance_unit, usual_tees = v_row.usual_tees,
    score_entry = v_row.score_entry, color_scheme = v_row.color_scheme, golf_presets = v_row.golf_presets, updated_at = now() where profile_id = p_profile;
  return jsonb_build_object('notifications', v_row.notifications, 'distance', v_row.distance_unit, 'usualTees', coalesce(v_row.usual_tees, ''), 'scoreEntry', v_row.score_entry, 'colorScheme', v_row.color_scheme, 'golf', v_row.golf_presets);
end;
$$;

revoke all on function public.set_my_preference(uuid, jsonb) from public, anon, authenticated;
grant execute on function public.set_my_preference(uuid, jsonb) to service_role;

commit;

-- Undo: run supabase/predict_notifications.sql again (the function without the level).

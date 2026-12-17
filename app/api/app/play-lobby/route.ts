import { NextResponse } from "next/server";
import { createSupabaseServerClient, createSupabaseServiceRoleClient } from "@/lib/supabase/server";
import { profilePhotos } from "@/lib/profile/profilePhoto";
import { pushLobbyAccepted, pushRoundInvites } from "@/lib/notifications/roundPushes";
import { pushFriendRoundStarted } from "@/lib/notifications/friendRoundPushes";
import { validAttestPairs } from "@/lib/platform/playAttest";
import { attestReady, scorekeeperReady } from "@/lib/platform/sharedRoundsServer";
import { inboxChannel, notifyInvites } from "@/lib/platform/liveSignalServer";
import { inBackground } from "@/lib/notifications/background";

const fail = (message: string, status = 400) => NextResponse.json({ ok: false, message }, { status });
const db = () => createSupabaseServiceRoleClient();

/** Only the host sees the full setup; participants receive their own invitation and its round destination. */
export async function GET(request: Request) {
  const { data: { user } } = await (await createSupabaseServerClient(request)).auth.getUser();
  if (!user) return fail("Sign in again.", 401);
  const admin = db();
  const requested = new URL(request.url).searchParams.get("id");
  if (requested && !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(requested)) return fail("Invalid setup.");
  const [host, memberships] = await Promise.all([
    admin.from("play_round_lobbies").select("id,setup,status,scheduled_at,time_zone").eq("host", user.id).eq("status", "open").order("updated_at", { ascending: false }),
    admin.from("play_round_lobby_players").select("lobby_id,status").eq("profile_id", user.id).in("status", ["invited", "joined"]),
  ]);
  if (host.error || memberships.error) return fail("Round invitations are unavailable right now.", 503);
  let lobby = null;
  const hostRows = host.data ?? [];
  // Only return group details for lobbies the caller hosts or has joined. Pending
  // invitees see their own invitation but not other players' identities.
  const visibleIds = [...hostRows.filter(row => row.scheduled_at).map(row => row.id), ...(memberships.data ?? []).filter(row => row.status === "joined").map(row => row.lobby_id)];
  const visiblePlayers = visibleIds.length ? await admin.from("play_round_lobby_players").select("lobby_id,profile_id,status").in("lobby_id", visibleIds).in("status", ["invited", "joined"]) : { data: [], error: null };
  if (visiblePlayers.error) return fail("Could not load the groups.", 503);
  const joinedIds = [...new Set((visiblePlayers.data ?? []).filter(row => row.status === "joined").map(row => row.profile_id as string))];
  const joinedProfiles = joinedIds.length ? await admin.from("profiles").select("id,display_name").in("id", joinedIds) : { data: [], error: null };
  if (joinedProfiles.error) return fail("Could not load the groups.", 503);
  const groupFor = (id: string, isHost: boolean) => {
    const players = (visiblePlayers.data ?? []).filter(row => row.lobby_id === id);
    return { joinedNames: players.filter(row => row.status === "joined").map(row => joinedProfiles.data?.find(profile => profile.id === row.profile_id)?.display_name ?? "Player"), ...(isHost ? { invitedCount: players.filter(row => row.status === "invited").length } : {}) };
  };
  const selected = requested ? hostRows.find(row => row.id === requested) : hostRows.find(row => !row.scheduled_at);
  if (requested && !selected) return fail("That setup is no longer available.", 404);
  if (selected) {
    const members = await admin.from("play_round_lobby_players").select("profile_id,status,position").eq("lobby_id", selected.id).order("position");
    if (members.error) return fail("Could not load the group.", 503);
    const rows = members.data ?? [];
    const ids = rows.map((row) => row.profile_id as string);
    const [profiles, photos] = await Promise.all([ids.length ? admin.from("profiles").select("id,display_name").in("id", ids) : Promise.resolve({ data: [] }), profilePhotos(ids)]);
    lobby = { ...selected, players: rows.map(row => ({ profileId: row.profile_id, status: row.status, position: row.position, name: profiles.data?.find(p => p.id === row.profile_id)?.display_name ?? "Player", photo: photos[row.profile_id] ?? null })) };
  }
  const invitations = [];
  for (const member of memberships.data ?? []) {
    const { data: row, error } = await admin.from("play_round_lobbies").select("id,host,status,round_id,scheduled_at,time_zone,setup").eq("id", member.lobby_id).maybeSingle();
    if (error) return fail("Could not load invitations.", 503);
    if (!row || row.status === "cancelled" || (row.status === "started" && member.status !== "joined")) continue;
    if (row.status === "started") {
      const live = await admin.from("shared_rounds").select("status").eq("id", row.round_id).maybeSingle();
      if (live.error) return fail("Could not load the round.", 503);
      if (live.data?.status !== "live") continue;
      const participant = await admin.from("shared_round_players").select("status,submitted_at").eq("round_id", row.round_id).eq("profile_id", user.id).maybeSingle();
      if (participant.error) return fail("Could not load the round.", 503);
      if (participant.data?.status !== "joined" || participant.data?.submitted_at) continue;
    }
    const profile = await admin.from("profiles").select("display_name").eq("id", row.host).maybeSingle();
    const form = (row.setup as { form?: { course?: { name?: string } } } | null)?.form;
    invitations.push({ id: row.id, hostName: profile.data?.display_name ?? "A golfer", status: member.status, roundStatus: row.status, roundId: row.round_id, scheduledAt: row.scheduled_at, timeZone: row.time_zone, course: form?.course?.name ?? null, ...(member.status === "joined" ? groupFor(row.id, false) : {}) });
  }
  const upcoming = hostRows.filter(row => row.scheduled_at).map(row => ({ id: row.id, scheduledAt: row.scheduled_at, timeZone: row.time_zone, course: (row.setup as { form?: { course?: { name?: string } } } | null)?.form?.course?.name ?? null, ...groupFor(row.id, true) }));
  // signalChannel: my secret channel; "invites" there means a lobby I'm in changed (docs/architecture/scaling.md).
  return NextResponse.json({ ok: true, lobby, invitations, upcoming, signalChannel: inboxChannel(user.id) }, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: Request) {
  const { data: { user } } = await (await createSupabaseServerClient(request)).auth.getUser();
  if (!user) return fail("Sign in again.", 401);
  const body = await request.json().catch(() => null);
  if (!body || typeof body !== "object") return fail("Invalid request.");
  const admin = db();
  const uuid = (s: unknown): s is string => typeof s === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(s);
  let result;
  switch (body.action) {
    case "unschedule":
      if (!uuid(body.id) || !body.setup || typeof body.setup !== "object" || Array.isArray(body.setup) || JSON.stringify(body.setup).length > 100000) return fail("Invalid setup.");
      result = await admin.rpc("play_lobby_unschedule", { p_host: user.id, p_lobby: body.id, p_setup: body.setup });
      break;
    case "schedule":
      if (!body.setup || typeof body.setup !== "object" || Array.isArray(body.setup) || JSON.stringify(body.setup).length > 100000) return fail("Invalid setup.");
      if (!uuid(body.id)) return fail("Invalid setup.");
      if (typeof body.scheduledAt !== "string" || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(body.scheduledAt) || !Number.isFinite(Date.parse(body.scheduledAt)) || typeof body.timeZone !== "string" || body.timeZone.length > 80) return fail("Choose a valid tee time.");
      result = await admin.rpc("play_lobby_schedule", { p_host: user.id, p_lobby: body.id, p_setup: body.setup, p_scheduled_at: body.scheduledAt, p_time_zone: body.timeZone });
      break;
    case "save":
      if (!body.setup || typeof body.setup !== "object" || Array.isArray(body.setup) || JSON.stringify(body.setup).length > 100000) return fail("Invalid setup.");
      if (body.id !== undefined && !uuid(body.id)) return fail("Invalid setup.");
      result = body.id ? await admin.rpc("play_lobby_update", { p_host: user.id, p_lobby: body.id, p_setup: body.setup }) : await admin.rpc("play_lobby_save", { p_host: user.id, p_setup: body.setup });
      break;
    case "invite":
      if (!uuid(body.id) || !uuid(body.profileId)) return fail("Invalid player.");
      result = await admin.rpc("play_lobby_invite", { p_host: user.id, p_lobby: body.id, p_profile: body.profileId });
      if (!result.error && result.data === true) pushRoundInvites(user.id, [body.profileId], "");
      break;
    case "answer":
      if (!uuid(body.id) || typeof body.join !== "boolean") return fail("Invalid invitation.");
      result = await admin.rpc("play_lobby_answer", { p_profile: user.id, p_lobby: body.id, p_join: body.join });
      if (!result.error && body.join) pushLobbyAccepted(body.id, user.id);
      break;
    case "remove":
      if (!uuid(body.id) || !uuid(body.profileId)) return fail("Invalid player.");
      result = await admin.rpc("play_lobby_remove", { p_host: user.id, p_lobby: body.id, p_profile: body.profileId });
      break;
    case "cancel":
      if (!uuid(body.id)) return fail("Invalid setup.");
      result = await admin.rpc("play_lobby_cancel", { p_host: user.id, p_lobby: body.id });
      break;
    case "leave":
      if (!uuid(body.id)) return fail("Invalid setup.");
      result = await admin.rpc("play_lobby_leave", { p_profile: user.id, p_lobby: body.id });
      break;
    case "start": {
      if (!uuid(body.id) || !body.setup?.course?.par) return fail("Finish the round setup first.");
      if ((body.setup.guests?.length || body.setup.playerStats) && !(await scorekeeperReady())) return fail("Round scoring is not available yet.", 503);
      if (body.setup.attestPairs?.length) {
        const members = await admin.from("play_round_lobby_players").select("profile_id").eq("lobby_id", body.id).in("status", ["invited", "joined"]);
        if (members.error) return fail("Could not validate the group.", 503);
        try { body.setup.attestPairs = validAttestPairs(body.setup.attestPairs, [user.id, ...(members.data ?? []).map(p => p.profile_id)]); }
        catch { return fail("Check the attest pairs."); }
        if (body.setup.scoring !== "everyone" || !(await attestReady())) return fail("Attesting is unavailable.");
      }
      result = await admin.rpc("play_lobby_start", { p_host: user.id, p_lobby: body.id, p_setup: body.setup });
      if (!result.error) pushFriendRoundStarted(user.id);
      break;
    }
    default: return fail("Invalid request.");
  }
  if (result.error) {
    const safe = ["22023", "42501"].includes(result.error.code);
    return fail(safe ? result.error.message : "Round invitations are unavailable right now.", safe ? 400 : 503);
  }
  // The host and everyone invited to / in this lobby look again (docs/architecture/scaling.md). Never waits.
  const lobbyId = uuid(body.id) ? body.id : null;
  if (lobbyId) inBackground(async () => {
    const [lobbyRow, players] = await Promise.all([
      admin.from("play_round_lobbies").select("host").eq("id", lobbyId).maybeSingle(),
      admin.from("play_round_lobby_players").select("profile_id").eq("lobby_id", lobbyId),
    ]);
    const people = new Set<string>([user.id, ...(lobbyRow.data?.host ? [lobbyRow.data.host as string] : []), ...(players.data ?? []).map((p) => p.profile_id as string)]);
    for (const person of people) notifyInvites(person);
  });
  return NextResponse.json({ ok: true, id: result.data });
}

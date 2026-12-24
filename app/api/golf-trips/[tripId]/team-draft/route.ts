import { NextResponse } from "next/server";
import { loadCoCaptains } from "@/lib/platform/golfTripCoCaptainsServer";
import { getGolfTrip } from "@/lib/platform/golfTripsServer";
import { loadSavedTripSetup } from "@/lib/platform/savedTripSetupServer";
import { createSupabaseServiceRoleClient } from "@/lib/supabase/server";
import { draftBoardFor, draftCaptainsFor, draftPickError, draftSetupFrom, draftTeamsAsSetup, hasManualTeamPlacements, savedDraftFromJson, type DraftMember, type TeamDraftResponse } from "@/lib/platform/teamDraftPicks";
import { pushDraftLive, pushYourPick } from "@/lib/notifications/tripPushes";
import { pushTeamsSet } from "@/lib/notifications/eventPushes";
import { signalsTrip } from "@/lib/platform/tripLiveSignal";

/**
 * The saved Team Draft (project_specs.md "Team Draft: picks are saved and final").
 *   GET                                   the draft for any trip member
 *   POST { action: "start" }              the organizer opens it
 *   POST { action: "pick", player, pickNumber }   the captain on the clock (or the organizer) drafts a player
 * Whose turn it is comes from lib/platform/teamDraftPicks.ts; supabase/golf_trip_team_draft.sql checks again. The last
 * pick saves the teams into the trip setup. Picks are never changed or removed.
 */
type Loaded = { error: NextResponse } | { tripId: string; viewer: TeamDraftResponse["viewer"]; members: DraftMember[]; setup: ReturnType<typeof draftSetupFrom>; placements: boolean; draft: NonNullable<ReturnType<typeof savedDraftFromJson>> };
const missing = (code?: string) => code === "PGRST202" || code === "42883" || code === "42P01";
const fail = (message: string, status: number) => ({ error: NextResponse.json({ error: message }, { status }) });

async function load(tripId: string): Promise<Loaded> {
  const view = await getGolfTrip(tripId);
  if (view.status !== "ok") return fail("Trip not found.", view.status === "signed-out" ? 401 : 404);
  const snapshot = await loadSavedTripSetup(view.trip);
  const setup = draftSetupFrom(snapshot.values);
  if (!setup.isDraft) return fail("This trip's teams aren't picked by draft.", 400);
  // Draftable players: accepted members with an account, in the trip's member order (the order Settings uses).
  const members = view.trip.members.filter(member => member.invitationStatus === "accepted" && member.profileId)
    .map(member => ({ profileId: member.profileId!, name: member.displayName, avatarUrl: member.avatarUrl ?? null, username: member.username ?? null }));
  const { data, error } = await createSupabaseServiceRoleClient().rpc("get_golf_trip_team_draft", { p_profile: view.viewer.profileId, p_trip: tripId });
  if (error) return fail(missing(error.code) ? "Team draft storage is not installed yet." : "Couldn't load the draft.", missing(error.code) ? 503 : 500);
  const draft = savedDraftFromJson(data);
  if (!draft) return fail("Trip not found.", 404);
  const teamCount = draftBoardFor(members, setup.captains, setup.settings, draft.picks).teamCount;
  const primary = draftCaptainsFor(setup.captains, members, teamCount).indexOf(view.viewer.profileId);
  const coCaptains = await loadCoCaptains(tripId);
  const deputy = coCaptains?.find(c => c.profileId === view.viewer.profileId)?.team ?? -1;
  const captainOf = primary >= 0 ? primary : deputy;
  return { tripId, members, setup, placements: hasManualTeamPlacements(snapshot.values), draft, viewer: { profileId: view.viewer.profileId, isOrganizer: view.viewer.isOrganizer, captainOf: captainOf < 0 ? null : captainOf } };
}

/** "You're on the clock": a phone notification for the captain whose turn it now is (Expo app Step 6b; never waits). */
function notifyOnClock(loaded: Exclude<Loaded, { error: NextResponse }>, draft: Exclude<Loaded, { error: NextResponse }>["draft"]) {
  const board = draftBoardFor(loaded.members, loaded.setup.captains, loaded.setup.settings, draft.picks);
  if (board.turn === null || draft.completedAt) return;
  pushYourPick(loaded.tripId, draftCaptainsFor(loaded.setup.captains, loaded.members, board.teamCount)[board.turn] ?? null, loaded.viewer.profileId);
}

function answer(loaded: Exclude<Loaded, { error: NextResponse }>, draft = loaded.draft): NextResponse {
  const board = draftBoardFor(loaded.members, loaded.setup.captains, loaded.setup.settings, draft.picks);
  const body: TeamDraftResponse = { members: loaded.members, captains: draftCaptainsFor(loaded.setup.captains, loaded.members, board.teamCount),
    settings: loaded.setup.settings, draft, viewer: loaded.viewer };
  return NextResponse.json(body, { headers: { "Cache-Control": "no-store" } });
}

export async function GET(_request: Request, { params }: { params: Promise<{ tripId: string }> }) {
  const loaded = await load((await params).tripId);
  return "error" in loaded ? loaded.error : answer(loaded);
}

async function savePOST(request: Request, { params }: { params: Promise<{ tripId: string }> }) {
  const loaded = await load((await params).tripId);
  if ("error" in loaded) return loaded.error;
  let body: { action?: unknown; player?: unknown; pickNumber?: unknown };
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Invalid request." }, { status: 400 }); }
  const db = createSupabaseServiceRoleClient();
  const refused = (error: { code?: string; message: string }) => NextResponse.json({ error: ["40001", "42501", "22023"].includes(error.code ?? "") ? error.message : "Couldn't save the pick." },
    { status: error.code === "40001" ? 409 : error.code === "42501" ? 403 : error.code === "22023" ? 400 : missing(error.code) ? 503 : 500 });

  if (body.action === "reset" || body.action === "confirm") {
    if (!loaded.viewer.isOrganizer) return NextResponse.json({ error: "Only the organizer can reset or confirm the draft." }, { status: 403 });
    const board = draftBoardFor(loaded.members, loaded.setup.captains, loaded.setup.settings, loaded.draft.picks);
    if (body.action === "confirm" && !board.done) return NextResponse.json({ error: "Complete all selections first." }, { status: 400 });
    const { data, error } = body.action === "reset" ? await db.rpc("reset_golf_trip_team_draft", { p_profile: loaded.viewer.profileId, p_trip: loaded.tripId }) : await db.rpc("complete_golf_trip_team_draft", { p_profile: loaded.viewer.profileId, p_trip: loaded.tripId, p_teams: draftTeamsAsSetup(board, loaded.members) });
    if (error) return refused(error);
    // "Teams are set" (owner 2026-12-06): the organizer confirmed the finished draft; read the teams it just saved.
    if (body.action === "confirm") {
      const { data: setup } = await db.from("golf_trip_setup").select("settings").eq("golf_trip_id", loaded.tripId).maybeSingle();
      const values = (setup as { settings?: Record<string, unknown> } | null)?.settings;
      if (values) pushTeamsSet(loaded.tripId, values, loaded.members.map(member => member.profileId));
    }
    return answer(loaded, savedDraftFromJson(data) ?? loaded.draft);
  }

  if (body.action === "start") {
    if (!loaded.viewer.isOrganizer) return NextResponse.json({ error: "Only the organizer can start the draft." }, { status: 403 });
    if (!loaded.draft.startedAt && loaded.placements) return NextResponse.json({ error: "Remove the existing team placements by saving the team draft in Settings before starting." }, { status: 409 });
    if (loaded.setup.settings.method !== "Captain's Picks") return NextResponse.json({ error: "This draft type doesn't use picks." }, { status: 400 });
    // Everyone on a team, every team the same size: the wrong number of players can't be drafted.
    const startBoard = draftBoardFor(loaded.members, loaded.setup.captains, loaded.setup.settings, loaded.draft.picks);
    if (startBoard.countError) return NextResponse.json({ error: startBoard.countError }, { status: 400 });
    // A captain for every team first (owner 2026-12-15): only a team's own captain / co-captain picks for it.
    if (startBoard.missingCaptains.length) return NextResponse.json({ error: "Every team needs a captain first (Settings → Players)." }, { status: 400 });
    const { data, error } = await db.rpc("start_golf_trip_team_draft", { p_profile: loaded.viewer.profileId, p_trip: loaded.tripId });
    if (error) return refused(error);
    const started = savedDraftFromJson(data) ?? loaded.draft;
    notifyOnClock(loaded, started);
    const startedBoard = draftBoardFor(loaded.members, loaded.setup.captains, loaded.setup.settings, started.picks);
    const onClock = startedBoard.turn === null ? null : draftCaptainsFor(loaded.setup.captains, loaded.members, startedBoard.teamCount)[startedBoard.turn] ?? null;
    pushDraftLive(loaded.tripId, loaded.members.map(member => member.profileId as string), loaded.viewer.profileId, onClock);
    return answer(loaded, started);
  }

  if (body.action !== "pick" || typeof body.player !== "string" || !Number.isInteger(body.pickNumber)) return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  const board = draftBoardFor(loaded.members, loaded.setup.captains, loaded.setup.settings, loaded.draft.picks);
  const problem = draftPickError(board, loaded.setup.captains, loaded.members, {
    viewer: loaded.viewer.profileId, isOrganizer: loaded.viewer.isOrganizer, coCaptainOf: loaded.viewer.captainOf, started: !!loaded.draft.startedAt, completed: !!loaded.draft.completedAt,
    settings: loaded.setup.settings, player: body.player, pickNumber: body.pickNumber as number, picksSoFar: loaded.draft.picks.length,
  });
  if (problem) return NextResponse.json({ error: problem }, { status: problem === "That pick was already made." ? 409 : problem === "It's not your pick." ? 403 : 400 });
  const { data, error } = await db.rpc("make_golf_trip_team_draft_pick", { p_profile: loaded.viewer.profileId, p_trip: loaded.tripId, p_pick_number: body.pickNumber,
    p_player: body.player, p_team: board.turn, p_team_count: board.teamCount });
  if (error) return refused(error);
  const draft = savedDraftFromJson(data) ?? loaded.draft;
  notifyOnClock(loaded, draft);
  return answer(loaded, draft);
}

// Phones on the trip look again after a successful save (docs/architecture/scaling.md).
export const POST = signalsTrip("draft", savePOST);

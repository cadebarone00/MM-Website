import { NextResponse } from "next/server";
import { loadCoCaptains } from "@/lib/platform/golfTripCoCaptainsServer";
import { getGolfTrip } from "@/lib/platform/golfTripsServer";
import { loadSavedTripSetup } from "@/lib/platform/savedTripSetupServer";
import { createSupabaseServiceRoleClient } from "@/lib/supabase/server";
import { matchDraftRounds } from "@/lib/platform/matchDraft";
import { applySelection, catchUpSelection, selectionResponse, selectionResults, selectionStateFromJson, type SelectionAction, type SelectionMember, type SelectionState } from "@/lib/platform/matchSelection";
import { pushMatchesSet } from "@/lib/notifications/eventPushes";
import { pushSelectionClocks } from "@/lib/notifications/tripPushes";
import { newClocks, onTheClock } from "@/lib/platform/onTheClock";
import { responseTurn } from "@/lib/platform/matchSelection";
import { resultsAsPositions, selectionRoomTeams, selectionRoundFrom, selectionRoundWithSavedLayout, selectionSourceRounds } from "@/lib/platform/matchSelectionSetup";
import { signalsTrip } from "@/lib/platform/tripLiveSignal";
import { followRoundGroups } from "@/lib/platform/tripRegroupServer";

/**
 * Saved Match Selection (project_specs.md "Match Selection: rebuilt room, captains, saved and final").
 *   GET  ?round=1-0                         the round as this person may see it
 *   POST { round, action, ... }             start / place / remove / submit / lock / randomize
 * The rules are lib/platform/matchSelection.ts; expired timers are caught up on every request; the database
 * (supabase/golf_trip_match_selection.sql) stores the result with a version check. Final once complete.
 */
const missing = (code?: string) => code === "PGRST202" || code === "42883" || code === "42P01";
const fail = (error: string, status: number) => ({ response: NextResponse.json({ error }, { status }) });

async function load(tripId: string, roundKey: unknown) {
  if (typeof roundKey !== "string" || !/^[0-9]{1,2}-[0-9]$/.test(roundKey)) return fail("Pick a round.", 400);
  const view = await getGolfTrip(tripId);
  if (view.status !== "ok") return fail("Trip not found.", view.status === "signed-out" ? 401 : 404);
  const snapshot = await loadSavedTripSetup(view.trip);
  const accepted = view.trip.members.filter(member => member.invitationStatus === "accepted" && member.profileId);
  const memberIds = accepted.map(member => member.profileId!);
  // The same rounds as the trip page (not setup.basis, which can be empty): see selectionSourceRounds.
  const basisRounds = selectionSourceRounds(view.trip);
  const draftRound = matchDraftRounds(snapshot.values, basisRounds, memberIds.length)
    .find(round => round.key === roundKey);
  const round = draftRound && selectionRoundFrom(draftRound);
  if (!round) return fail("This round isn't set up for match selection.", 404);
  // No teams yet still opens the room: the empty board + "Set the teams first" (Start is refused until they're full).
  const teams = selectionRoomTeams(snapshot.values, memberIds);
  const { data, error } = await createSupabaseServiceRoleClient().rpc("get_golf_trip_match_selection", { p_profile: view.viewer.profileId, p_trip: tripId, p_round: roundKey });
  if (error) return fail(missing(error.code) ? "Match selection storage is not installed yet." : "Couldn't load match selection.", missing(error.code) ? 503 : 500);
  if (!data) return fail("Trip not found.", 404);
  const saved = data as { version: number; state: unknown };
  const state = selectionStateFromJson(saved.state);
  // Boxes (2026-12-05): a round in a box is selected through the box (./box); only an old selection already saved here stays here.
  if (draftRound.box && !state) return fail("This round is part of a Match Selection box. Open it in the app.", 409);
  const legacyDraft = state && !state.layout ? matchDraftRounds({ ...snapshot.values, teeTimes: undefined }, basisRounds, memberIds.length).find(item => item.key === roundKey) : null;
  const effectiveRound = selectionRoundWithSavedLayout(round, state, legacyDraft ? selectionRoundFrom(legacyDraft) : null);
  const me = view.viewer.profileId;
  const coCaptain = (await loadCoCaptains(tripId))?.find(c => c.profileId === me && c.team < 2 && teams.rosters[c.team].includes(me))?.team;
  const team = teams.rosters[0].includes(me) ? 0 : teams.rosters[1].includes(me) ? 1 : null;
  const captainOf = teams.captains[0] === me || coCaptain === 0 ? 0 : teams.captains[1] === me || coCaptain === 1 ? 1 : null;
  const members: SelectionMember[] = accepted.map(member => ({ profileId: member.profileId!, name: member.displayName, avatarUrl: member.avatarUrl ?? null, username: member.username ?? null }));
  return { tripId, trip: view.trip, round: effectiveRound, memberIds, members, ...teams, version: saved.version, state, viewer: { profileId: me, isOrganizer: view.viewer.isOrganizer, team, captainOf } as const };
}
type Loaded = Exclude<Awaited<ReturnType<typeof load>>, { response: NextResponse }>;

/** Save a changed state (and the finished matches when it just completed). Returns an error response or null. */
async function save(loaded: Loaded, state: SelectionState | null): Promise<NextResponse | null> {
  const results = state?.confirmedAt ? resultsAsPositions(selectionResults(loaded.round, state), loaded.memberIds) : null;
  const { error } = await createSupabaseServiceRoleClient().rpc("save_golf_trip_match_selection", { p_profile: loaded.viewer.profileId, p_trip: loaded.tripId, p_round: loaded.round.key,
    p_version: loaded.version, p_type: loaded.round.type, p_state: state ?? {}, p_results: results });
  if (!error) return null;
  return NextResponse.json({ error: ["40001", "42501", "22023"].includes(error.code ?? "") ? error.message : "Couldn't save match selection." },
    { status: error.code === "40001" ? 409 : error.code === "42501" ? 403 : error.code === "22023" ? 400 : missing(error.code) ? 503 : 500 });
}
// Owner 2026-12-20: whoever just went on the clock hears it.
const clocks = (loaded: Loaded, state: SelectionState | null) => onTheClock(`round:${loaded.round.key}`, {
  type: loaded.round.type, started: state?.startedAt ?? null, completed: !!state?.completedAt, locked: state?.locked ?? [null, null],
  turn: state && loaded.round.type === "Response" ? responseTurn(loaded.round, state.spots) : null,
});
const tellClocks = (loaded: Loaded, before: SelectionState | null, after: SelectionState | null) => pushSelectionClocks(loaded.tripId, newClocks(clocks(loaded, before), clocks(loaded, after)), loaded.captains);
const answer = (loaded: Loaded, state: SelectionState | null, now: number) => NextResponse.json(selectionResponse({ round: loaded.round, members: loaded.members, rosters: loaded.rosters,
  captains: loaded.captains, teamNames: loaded.teamNames, state, viewer: loaded.viewer, now }), { headers: { "Cache-Control": "no-store" } });

export async function GET(request: Request, { params }: { params: Promise<{ tripId: string }> }) {
  const loaded = await load((await params).tripId, new URL(request.url).searchParams.get("round"));
  if ("response" in loaded) return loaded.response;
  const now = Date.now();
  let state = loaded.state;
  if (state) {
    const caught = catchUpSelection(loaded.round, loaded.rosters, state, now);
    if (caught.state !== state) {
      const problem = await save(loaded, caught.state);
      if (problem && problem.status !== 409) return problem; // someone else saved the same catch-up first: fine
      if (!problem) tellClocks(loaded, state, caught.state);
      state = caught.state;
    }
  }
  return answer(loaded, state, now);
}

async function savePOST(request: Request, { params }: { params: Promise<{ tripId: string }> }) {
  let body: Record<string, unknown>;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Invalid request." }, { status: 400 }); }
  const loaded = await load((await params).tripId, body.round);
  if ("response" in loaded) return loaded.response;
  if (!["start", "place", "remove", "submit", "lock", "randomize", "reset", "confirm"].includes(String(body.action))) return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  const now = Date.now();
  const caught = loaded.state ? catchUpSelection(loaded.round, loaded.rosters, loaded.state, now).state : null;
  const result = applySelection(loaded.round, loaded.rosters, caught, loaded.viewer, body as unknown as SelectionAction, now, Math.random, loaded.captains);
  if (result.error) return NextResponse.json({ error: result.error }, { status: /^Only |turn/.test(result.error) ? 403 : 400 });
  const problem = await save(loaded, result.state);
  if (!problem) tellClocks(loaded, loaded.state, result.state);
  // "Your match is set" (owner 2026-12-06): the organizer's final Confirm, for every placed player.
  if (!problem && body.action === "confirm" && result.state?.confirmedAt) pushMatchesSet(loaded.tripId, [{ key: loaded.round.key, number: loaded.round.number, spots: result.state.spots }]);
  // Owner 2026-12-31: playing groups already made for this round (and not started) now follow the matches just set.
  if (!problem && body.action === "confirm" && result.state?.confirmedAt) await followRoundGroups(loaded.viewer.profileId, loaded.trip, [loaded.round.number]);
  return problem ?? answer(loaded, result.state, now);
}

// Phones on the trip look again after a successful save (docs/architecture/scaling.md).
export const POST = signalsTrip("selection", savePOST);

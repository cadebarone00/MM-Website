import { NextResponse } from "next/server";
import { loadCoCaptains } from "@/lib/platform/golfTripCoCaptainsServer";
import { getGolfTrip } from "@/lib/platform/golfTripsServer";
import { loadSavedTripSetup } from "@/lib/platform/savedTripSetupServer";
import { createSupabaseServiceRoleClient } from "@/lib/supabase/server";
import { matchDraftRounds } from "@/lib/platform/matchDraft";
import { followRoundGroups } from "@/lib/platform/tripRegroupServer";
import type { SelectionMember } from "@/lib/platform/matchSelection";
import { boxStateFromJson, boxTurn, reopenProblem, sessionWithLayouts, type BoxState } from "@/lib/platform/matchSelectionBox";
import { canEditTripSetup } from "@/lib/platform/golfTripCoOrganizersServer";
import { tripWallets } from "@/lib/platform/predictBookServer";
import { isMatchKey } from "@/lib/platform/predictPools";
import { boxSessionFrom, runBoxRequest, storedBoxType } from "@/lib/platform/matchSelectionBoxRun";
import { loadPlayedTripRound } from "@/lib/platform/tripScoringServer";
import { standingsOrder } from "@/lib/platform/tripStandingsOrder";
import { selectionRoomTeams, selectionSourceRounds } from "@/lib/platform/matchSelectionSetup";
import { startedBoxes } from "@/lib/platform/matchSelectionBoxes";
import { pushMatchesReopened, pushMatchesSet } from "@/lib/notifications/eventPushes";
import { pushMatchDraftLive, pushSelectionClocks } from "@/lib/notifications/tripPushes";
import { newClocks, onTheClock } from "@/lib/platform/onTheClock";
import { signalsTrip } from "@/lib/platform/tripLiveSignal";
import { refreshPredictOddsAfter } from "@/lib/platform/predictOddsServer";
import { refreshTripCardOddsAfter } from "@/lib/platform/tripCardOddsServer";

/**
 * Match Selection boxes (docs/superpowers/specs/2026-12-05-match-selection-boxes-design.md): one saved selection that
 * covers several rounds.
 *   GET  ?box=b1                                   the box as this person may see it
 *   POST { box, action, round?, match?, team?, slot?, player? }
 *   POST { box, action: "reopen" }                 Reopen Matches (owner 2026-12-31): the organizer or a co-organizer
 *                                                  opens a confirmed selection back up; answers { ok, returned } =
 *                                                  how many Predict picks on its matches are being returned
 * The rules are lib/platform/matchSelectionBox.ts (run through runBoxRequest, shared with the app's simulator); expired
 * timers are caught up on every request; supabase/golf_trip_match_selection_boxes.sql stores it with a version check.
 * Old single-round selections keep using ../route.ts (?round=).
 */
const missing = (code?: string) => code === "PGRST202" || code === "42883" || code === "42P01";
const fail = (error: string, status: number) => ({ response: NextResponse.json({ error }, { status }) });

async function load(tripId: string, boxId: unknown) {
  if (typeof boxId !== "string" || !/^[A-Za-z0-9_-]{1,40}$/.test(boxId)) return fail("Pick a match selection.", 400);
  const view = await getGolfTrip(tripId);
  if (view.status !== "ok") return fail("Trip not found.", view.status === "signed-out" ? 401 : 404);
  const snapshot = await loadSavedTripSetup(view.trip);
  const accepted = view.trip.members.filter(member => member.invitationStatus === "accepted" && member.profileId);
  const memberIds = accepted.map(member => member.profileId!);
  // The same rounds as the trip page (not setup.basis, which can be empty): see selectionSourceRounds.
  const basisRounds = selectionSourceRounds(view.trip);
  const session = boxSessionFrom(matchDraftRounds(snapshot.values, basisRounds, memberIds.length), boxId);
  if (!session) return fail("This match selection isn't set up yet.", 404);
  const teams = selectionRoomTeams(snapshot.values, memberIds);
  const { data, error } = await createSupabaseServiceRoleClient().rpc("get_golf_trip_match_selection_box", { p_profile: view.viewer.profileId, p_trip: tripId, p_box: boxId });
  if (error) return fail(missing(error.code) ? "Match selection storage is not installed yet." : "Couldn't load match selection.", missing(error.code) ? 503 : 500);
  if (!data) return fail("Trip not found.", 404);
  const saved = data as { version: number; state: unknown; roundKeys: string[] | null };
  const me = view.viewer.profileId;
  const coCaptains = (await loadCoCaptains(tripId)) ?? [];
  const coCaptain = coCaptains.find(c => c.profileId === me && c.team < 2 && teams.rosters[c.team].includes(me))?.team;
  // The organizer or a co-organizer (owner 2026-12-31): may confirm, reopen, and move players in a reopened selection.
  const manager = await canEditTripSetup(tripId, view.viewer).catch(() => view.viewer.isOrganizer);
  const members: SelectionMember[] = accepted.map(member => ({ profileId: member.profileId!, name: member.displayName, avatarUrl: member.avatarUrl ?? null, username: member.username ?? null }));
  return {
    view, trip: view.trip, tripId, session, memberIds, members, ...teams, leaders: [...teams.captains, ...coCaptains.map(c => c.profileId)], teeMatches: snapshot.values.teeMatches, version: saved.version, savedRounds: saved.roundKeys, savedType: startedBoxes(snapshot.values)[boxId]?.type ?? null, state: boxStateFromJson(saved.state),
    viewer: { profileId: me, isOrganizer: view.viewer.isOrganizer, manager, team: teams.rosters[0].includes(me) ? 0 : teams.rosters[1].includes(me) ? 1 : null, captainOf: teams.captains[0] === me || coCaptain === 0 ? 0 : teams.captains[1] === me || coCaptain === 1 ? 1 : null } as const,
  };
}
type Loaded = Exclude<Awaited<ReturnType<typeof load>>, { response: NextResponse }>;

/** Standings group pairings (owner 2026-12-16): the leaderboard from every round played so far, best first. */
async function standingsFor(loaded: Loaded): Promise<string[]> {
  const today = new Date().toISOString().slice(0, 10);
  const played = await Promise.all(loaded.trip.rounds.filter(round => round.playDate && round.playDate <= today)
    .map(round => loadPlayedTripRound(loaded.trip, round.roundNumber).catch(() => null)));
  return standingsOrder(played.flatMap(load => load?.status === "ok" ? [load.scoring] : []), loaded.memberIds);
}

const boxClocks = (loaded: Loaded, state: BoxState | null) => onTheClock(`box:${loaded.session.id}`, {
  type: loaded.session.type, started: state?.startedAt ?? null, completed: !!state?.completedAt, locked: state?.locked ?? [null, null],
  turn: state && loaded.session.type === "Response" ? boxTurn(sessionWithLayouts(loaded.session, state), state.spots) : null,
});

async function handle(loaded: Loaded, action: Record<string, unknown> | null) {
  const standings = loaded.session.type === "Standings" && action?.action === "start" ? await standingsFor(loaded) : undefined;
  const out = runBoxRequest({ ...loaded, action: action as never, now: Date.now(), standings });
  if (!("body" in out)) return NextResponse.json({ error: out.error }, { status: out.status });
  if (out.changed) {
    const { error } = await createSupabaseServiceRoleClient().rpc("save_golf_trip_match_selection_box", { p_profile: loaded.viewer.profileId, p_trip: loaded.tripId, p_box: loaded.session.id,
      p_version: loaded.version, p_type: storedBoxType(loaded.session.type), p_rounds: loaded.session.rounds.map(round => round.key), p_state: (out.state as BoxState | null) ?? {}, p_results: out.results });
    // A plain look that only caught up a timer: someone else saving the same catch-up first is fine.
    if (error && !(action === null && error.code === "40001")) return NextResponse.json({ error: ["40001", "42501", "22023"].includes(error.code ?? "") ? error.message : "Couldn't save match selection." },
      { status: error.code === "40001" ? 409 : error.code === "42501" ? 403 : error.code === "22023" ? 400 : missing(error.code) ? 503 : 500 });
    // "Your match(es) are set" (owner 2026-12-06): the organizer's final Confirm (Manual or a finished selection).
    const confirmed = out.state as BoxState | null;
    // Owner 2026-12-20: whoever just went on the clock (a start, a submit, a lock, a timer) hears it.
    const justOnClock = newClocks(boxClocks(loaded, loaded.state), boxClocks(loaded, confirmed));
    if (!error) pushSelectionClocks(loaded.tripId, justOnClock, loaded.captains);
    // Owner 2026-12-16: the organizer's Start (or Randomize) tells everyone on the trip (but whoever is on the clock).
    if (!error && (action?.action === "start" || action?.action === "randomize")) pushMatchDraftLive(loaded.tripId, loaded.memberIds, loaded.viewer.profileId, justOnClock.map((c) => c.team), loaded.captains);
    // Owner 2026-12-17: new matchups → Predict works out their odds and match bets straight away (not at the next score).
    if (!error && action?.action === "confirm" && confirmed?.confirmedAt) { refreshPredictOddsAfter(loaded.tripId, async () => loaded.view, true); refreshTripCardOddsAfter(loaded.tripId, true); }
    // Owner 2026-12-31: playing groups already made for these rounds (and not started) now follow the matches just set.
    if (!error && action?.action === "confirm" && confirmed?.confirmedAt) await followRoundGroups(loaded.viewer.profileId, loaded.trip, loaded.session.rounds.map(round => round.number));
    if (!error && action?.action === "confirm" && confirmed?.confirmedAt) pushMatchesSet(loaded.tripId, loaded.session.rounds.map(round => ({ key: round.key, number: round.number, spots: confirmed.spots.filter(spot => spot.round === round.key) })));
  }
  return NextResponse.json(out.body, { headers: { "Cache-Control": "no-store" } });
}

export async function GET(request: Request, { params }: { params: Promise<{ tripId: string }> }) {
  const loaded = await load((await params).tripId, new URL(request.url).searchParams.get("box"));
  if ("response" in loaded) return loaded.response;
  return handle(loaded, null);
}

/**
 * Reopen Matches (owner 2026-12-31): a confirmed selection is opened back up. Nobody leaves their spot. Its rounds stop
 * counting as "matches set", so Predict stops listing their matches and returns every open pick on them (the odds are
 * worked out again straight away; lib/platform/predictPicks.ts matchPickVoid). The database refuses it once a round in
 * the selection has started.
 */
async function reopen(loaded: Loaded) {
  const problem = reopenProblem(loaded.state, loaded.viewer, false);
  if (problem) return NextResponse.json({ error: problem }, { status: /^Only /.test(problem) ? 403 : 400 });
  const rounds = loaded.session.rounds.map(round => round.number);
  const { error } = await createSupabaseServiceRoleClient().rpc("reopen_golf_trip_match_selection_box", { p_profile: loaded.viewer.profileId, p_trip: loaded.tripId, p_box: loaded.session.id,
    p_version: loaded.version, p_round_numbers: rounds });
  if (error) {
    if (missing(error.code)) return NextResponse.json({ error: "Reopening matches isn't switched on yet." }, { status: 503 });
    return NextResponse.json({ error: ["40001", "42501", "22023"].includes(error.code ?? "") ? error.message : "Couldn't reopen the matches. Try again." },
      { status: error.code === "40001" ? 409 : error.code === "42501" ? 403 : error.code === "22023" ? 400 : 500 });
  }
  // The open picks on these rounds' matches (a pick's key carries its round, counted from 0): how many, and whose.
  const onThese = (key: string) => isMatchKey(key) && rounds.includes(Number(key.split(":")[1]) + 1);
  const wallets = (await tripWallets(loaded.tripId).catch(() => null)) ?? [];
  const open = wallets.map(wallet => ({ profileId: wallet.profileId, picks: wallet.book.positions.filter(p => !p.settled && (p.legs ?? [p]).some(leg => onThese(leg.key))).length })).filter(w => w.picks > 0);
  refreshPredictOddsAfter(loaded.tripId, async () => loaded.view, true);
  refreshTripCardOddsAfter(loaded.tripId, true);
  pushMatchesReopened(loaded.tripId, loaded.session.rounds.map(round => ({ key: round.key, number: round.number })), open.map(w => w.profileId));
  return NextResponse.json({ ok: true, reopened: true, rounds, returned: open.reduce((sum, w) => sum + w.picks, 0) }, { headers: { "Cache-Control": "no-store" } });
}

async function savePOST(request: Request, { params }: { params: Promise<{ tripId: string }> }) {
  let body: Record<string, unknown>;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Invalid request." }, { status: 400 }); }
  const loaded = await load((await params).tripId, body.box);
  if ("response" in loaded) return loaded.response;
  if (body.action === "reopen") return reopen(loaded);
  return handle(loaded, body);
}

// Phones on the trip look again after a successful save (docs/architecture/scaling.md).
export const POST = signalsTrip("selection", savePOST);

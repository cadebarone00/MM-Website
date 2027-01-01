import { createSupabaseServerClient, createSupabaseServiceRoleClient } from "@/lib/supabase/server";
import { getCurrentProfile } from "@/lib/profile/currentProfile";
import type { SavedGolfTrip } from "./golfTripCreate.ts";
import { submitResultFromJson } from "./tripSubmission.ts";
import { lockedRefusal } from "./scoringRefusals.ts";
import { correctionsFromJson, tripCorrectionListFromJson, type TripCorrectionList, type TripCorrections } from "./tripCorrections.ts";
import { groupFollowsRoundStart, groupStarted, myRoundState, myRoundToday, myScoringToday, opResultsFromJson, parsReady, todaysTripRounds, tripGroupsPayload, tripScoringFromJson, withTeeTimes, type HoleEntryInput, type HoleOpInput, type TripRoundScoring } from "./tripScoring.ts";
import { loadSavedTripSetup } from "./savedTripSetupServer";
import { roundSlotKeys } from "./tripRoundPars.ts";
import { setGroupStartHole } from "./tripRoundParsServer";
import { withPressDecisions } from "./tripPressServer";
import { DEFAULT_TRIP_TIME_ZONE, isTimeZone, localNow, roundTeeGroups, tripPlaceIds } from "@/lib/notifications/reminders";

/**
 * Server-side saved-trip scoring (supabase/golf_trip_scoring.sql). The golfer typing is always the signed-in profile,
 * never a value from the request. Never import this from a client component.
 */

export type TripScoringLoad =
  /** No round today, too few players, or not signed in: the trip page shows no Scoring sheet. */
  | { status: "none" }
  /** golf_trip_scoring.sql not installed or the database failed: the page still loads, without scoring. */
  | { status: "unavailable" }
  | { status: "ok"; tripId: string; profileId: string; scoring: TripRoundScoring };

/**
 * My trip round today, ready to score. The first member to open it saves the playing groups (in member order, with
 * attesters); after that the saved groups come back unchanged, and once anyone has entered a score they never change.
 * Two rounds in one day (owner 2026-12-24): the round is the signed-in player's own (myRoundToday): the morning round
 * until their card is in, then the afternoon one, whose groups are made the first time a player who is done with the
 * morning round opens the trip. `today` is the trip's date (YYYY-MM-DD). Never throws.
 */
export async function loadLiveTripScoring(trip: SavedGolfTrip, today?: string): Promise<TripScoringLoad> {
  today ??= await tripToday(trip.trip.id);
  const current = await getCurrentProfile();
  if (current.status !== "ok") return { status: "none" };
  const me = current.profile.profileId;
  const todays = todaysTripRounds(trip.rounds, today);
  if (!todays.length) return { status: "none" };
  let roundNumber = todays[0].roundNumber;
  if (todays.length > 1) {
    const saved = await readTodaysTripScoring(trip, me, today);
    roundNumber = myRoundToday(todays.map((r) => myRoundState(saved.find((s) => s.roundNumber === r.roundNumber) ?? null, r.roundNumber, me))) ?? roundNumber;
  }
  const opened = await openTripRound(trip, roundNumber, me);
  // The afternoon round couldn't be opened (too few players placed, a database hiccup): the morning round still shows.
  if (opened.status !== "ok" && roundNumber !== todays[0].roundNumber) {
    const before = await getTripRoundScoring(me, trip.trip.id, todays[0].roundNumber);
    if (before && before !== "failed" && before.groups.length) return { status: "ok", tripId: trip.trip.id, profileId: me, scoring: before };
  }
  return opened;
}

/** One round, ready to score: its playing groups are saved if it has none (see loadLiveTripScoring). */
async function openTripRound(trip: SavedGolfTrip, roundNumber: number, profileId: string): Promise<TripScoringLoad> {
  const tees = await teeGroupsFor(trip, roundNumber);
  let groups: ReturnType<typeof tripGroupsPayload>;
  try { groups = tripGroupsPayload(trip.members, tees.map((t) => t.players)); } catch { return { status: "none" }; }
  const client = createSupabaseServiceRoleClient();
  const args = { p_profile: profileId, p_trip: trip.trip.id, p_round_number: roundNumber, p_groups: groups };
  let { data, error } = await client.rpc("ensure_trip_scoring_groups", args);
  // Until supabase/golf_trip_group_initialization.sql is run in Supabase, ensure_ doesn't exist yet: use the old save.
  if (error && (error.code === "PGRST202" || error.code === "42883")) ({ data, error } = await client.rpc("save_trip_scoring_groups", args));
  const parsed = error ? null : await withGroupStarts(tripScoringFromJson(data));
  const scoring = parsed && withTeeTimes(parsed, tees);
  if (!scoring) {
    console.error("ensure_trip_scoring_groups failed:", error?.message ?? "unexpected answer");
    return { status: "unavailable" };
  }
  const started = await withRoundStartHole(trip, scoring);
  return { status: "ok", tripId: trip.trip.id, profileId, scoring: (await withPressDecisions(started, profileId)) ?? started };
}

/**
 * Golf Schedule → a round → Starting hole (setting `roundStartHoles`: 1, 10 or a Shotgun hole, 1 to 18): the round's
 * groups tee off there. Every group that hasn't started or scored follows it (owner 2026-12-30), so a hole set per group
 * in Round pars is replaced by the round's choice until that group starts. Saved as the organizer, the only one allowed
 * to set start holes. Never throws.
 */
async function withRoundStartHole(trip: SavedGolfTrip, scoring: TripRoundScoring): Promise<TripRoundScoring> {
  try {
    const setup = await loadSavedTripSetup(trip);
    const key = roundSlotKeys(setup.basis, setup.values as Record<string, unknown>)[scoring.roundNumber - 1];
    const hole = key ? (setup.values.roundStartHoles as Record<string, number> | undefined)?.[key] : undefined;
    const organizer = trip.members.find((m) => m.role === "organizer" && m.invitationStatus === "accepted")?.profileId;
    if (hole === undefined || !organizer) return scoring;
    const scoredPlayers = new Set(scoring.entries.map((e) => e.scoredProfileId));
    const groups = await Promise.all(scoring.groups.map(async (g) => {
      const now = g.startHole ?? 1;
      const scored = g.players.some((p) => scoredPlayers.has(p.profileId));
      if (!groupFollowsRoundStart({ groupHole: now, roundHole: hole, started: groupStarted(g), scored })) return g;
      return (await setGroupStartHole(organizer, trip.trip.id, g.id, hole)) === true ? { ...g, startHole: hole } : g;
    }));
    return { ...scoring, groups };
  } catch (error) {
    console.error("Round start hole failed:", error instanceof Error ? error.message : error);
    return scoring;
  }
}

/**
 * A round that was already played (Step 6: corrections on any later day, completed trips included), opened from Trip
 * Settings → Corrections as /golf-trips/<id>?round=<n>. Read-only load: it never saves or changes playing groups, so
 * nothing is created and no score moves to today's round; the round keeps its own date. A round dated today is read the
 * same way, as itself (owner 2026-12-24: asking for today's second round used to answer with the first); its groups are
 * made by loadLiveTripScoring. A round that hasn't come yet shows nothing. Never throws.
 */
export async function loadPlayedTripRound(trip: SavedGolfTrip, roundNumber: number, today?: string): Promise<TripScoringLoad> {
  today ??= await tripToday(trip.trip.id);
  const round = trip.rounds.find((r) => r.roundNumber === roundNumber);
  if (!round?.playDate || round.playDate > today) return { status: "none" };
  const current = await getCurrentProfile();
  if (current.status !== "ok") return { status: "none" };
  const scoring = await getTripRoundScoring(current.profile.profileId, trip.trip.id, roundNumber);
  if (scoring === "failed") return { status: "unavailable" };
  if (!scoring || scoring.groups.length === 0) return { status: "none" };
  return { status: "ok", tripId: trip.trip.id, profileId: current.profile.profileId, scoring };
}

/**
 * Today's date where the trip is (Trip Settings → General → Time zone; Central when not set), "YYYY-MM-DD".
 * Not the server's UTC date: after 6 pm Central that is already tomorrow, and the evening round's scorecard vanished.
 * Same clock the island uses (myLiveRoundServer). Never throws.
 */
export async function tripToday(tripId: string, now = new Date()): Promise<string> {
  const { data } = await createSupabaseServiceRoleClient().from("golf_trips").select("time_zone").eq("id", tripId).maybeSingle();
  const zone = isTimeZone(data?.time_zone) ? data.time_zone : DEFAULT_TRIP_TIME_ZONE;
  return localNow(zone, now).slice(0, 10);
}

/** Database errors → what the API answers (the function's own messages are safe to show). */
export function scoringFailure(error: { code?: string; message?: string }): { status: number; error: string; reason?: "locked" } {
  // A refusal that can never succeed later (a submitted card, a shared-ball side someone else now scores): the phone
  // stops resending those changes (they stay on the phone). See scoringRefusals.ts.
  if (lockedRefusal(error)) return { status: 403, error: error.message!, reason: "locked" };
  if (error.code === "42501") return { status: 403, error: error.message ?? "You can't change that score." };
  if (error.code === "P0002") return { status: 404, error: "Round not found." };
  if (error.code === "22023") return { status: 400, error: error.message ?? "Check the hole scores." };
  return { status: 500, error: "Couldn't save the score. Try again." };
}

/**
 * Preflight URL scope using the verified user's RLS client, never service-role visibility.
 * Both the group's trip and its referenced round must match. The write RPC still
 * enforces group-player/attester authority under its existing lock.
 */
export async function checkTripScoringWriteScope(request: Request, tripId: string, groupId: string): Promise<"ok" | "not-found" | "failed"> {
  try {
    const client = await createSupabaseServerClient(request);
    const group = await client.from("scoring_groups").select("id,golf_trip_id,golf_trip_round_id")
      .eq("id", groupId).eq("source", "trip").eq("golf_trip_id", tripId).maybeSingle();
    if (group.error) return "failed";
    if (!group.data) return "not-found";
    const sameId = (value: unknown, expected: string) => typeof value === "string" && value.toLowerCase() === expected.toLowerCase();
    if (!sameId(group.data.id, groupId) || !sameId(group.data.golf_trip_id, tripId)
      || typeof group.data.golf_trip_round_id !== "string") return "failed";
    const round = await client.from("golf_trip_rounds").select("id,golf_trip_id")
      .eq("id", group.data.golf_trip_round_id).eq("golf_trip_id", tripId).maybeSingle();
    if (round.error) return "failed";
    if (!round.data) return "not-found";
    return sameId(round.data.id, group.data.golf_trip_round_id) && sameId(round.data.golf_trip_id, tripId) ? "ok" : "failed";
  } catch {
    return "failed";
  }
}

/** Save hole entries typed by the signed-in golfer for `scoredProfileId` (themselves or the golfer they attest). */
export async function saveTripHoleScores(profileId: string, groupId: string, scoredProfileId: string, clientUpdatedAt: string, entries: HoleEntryInput[]) {
  const { data, error } = await createSupabaseServiceRoleClient().rpc("save_hole_scores",
    { p_profile: profileId, p_group: groupId, p_scored: scoredProfileId, p_client_updated_at: clientUpdatedAt, p_entries: entries });
  if (error) return { ok: false as const, ...scoringFailure(error) };
  const scoring = await withPressDecisions(tripScoringFromJson(data), profileId);
  return scoring ? { ok: true as const, scoring } : { ok: false as const, status: 500, error: "Couldn't save the score. Try again." };
}

/** One trip round's groups and entries for a member (live sync refresh). Null when not on the trip or the round is missing. */
export async function getTripRoundScoring(profileId: string, tripId: string, roundNumber: number): Promise<TripRoundScoring | null | "failed"> {
  const { data, error } = await createSupabaseServiceRoleClient().rpc("get_trip_round_scoring", { p_profile: profileId, p_trip: tripId, p_round_number: roundNumber });
  if (error) { console.error("get_trip_round_scoring failed:", error.message); return "failed"; }
  return data === null ? null : await withPressDecisions(await withGroupStarts(tripScoringFromJson(data)), profileId) ?? "failed";
}

/** The organizer's tee time groups for a round (Start round): scoring groups follow them. None set / setup missing = []. */
export async function teeGroupsFor(trip: SavedGolfTrip, roundNumber: number, requireSetup = false): Promise<{ at: string | null; players: string[] }[]> {
  const [setup, members] = await Promise.all([
    loadSavedTripSetup(trip),
    createSupabaseServiceRoleClient().from("golf_trip_members").select("profile_id, invitation_status, role").eq("golf_trip_id", trip.trip.id).order("created_at"),
  ]);
  if (!setup.available || members.error) {
    if (requireSetup) throw new Error("Could not load trip tee groups");
    return [];
  }
  return roundTeeGroups(setup.values as Record<string, unknown>, setup.basis, tripPlaceIds(members.data ?? []), roundNumber);
}

/**
 * Each group's Start round time + who (supabase/golf_trip_start_round.sql), and (golf_trip_round_moments.sql) each
 * player's own Start + when the organizer turned the round on. A file not installed yet: those fields are left out.
 */
async function withGroupStarts(scoring: TripRoundScoring | null): Promise<TripRoundScoring | null> {
  if (!scoring || !scoring.groups.length) return scoring;
  const client = createSupabaseServiceRoleClient();
  const ids = scoring.groups.map((g) => g.id);
  const [groups, players, round] = await Promise.all([
    client.from("scoring_groups").select("id, started_at, started_by, golf_trip_id").in("id", ids),
    client.from("scoring_group_players").select("group_id, profile_id, started_at").in("group_id", ids),
    client.from("golf_trip_rounds").select("turned_on_at").eq("id", scoring.roundId).maybeSingle(),
  ]);
  // Play suspended (golf_trip_round_delays.sql, Step 5a): the round's open delay. Not installed = left out.
  const tripId = ((groups.data ?? []) as { golf_trip_id: string | null }[])[0]?.golf_trip_id ?? null;
  const delay = tripId ? await client.from("golf_trip_round_delays").select("kind, reason, started_at").eq("golf_trip_id", tripId)
    .eq("round_number", scoring.roundNumber).is("ended_at", null).maybeSingle() : null;
  if (groups.error) return scoring;
  const rows = new Map(((groups.data ?? []) as { id: string; started_at: string | null; started_by: string | null }[]).map((r) => [r.id, r]));
  const starts = players.error ? null
    : new Map(((players.data ?? []) as { group_id: string; profile_id: string; started_at: string | null }[]).map((r) => [`${r.group_id}:${r.profile_id}`, r.started_at]));
  return {
    ...scoring,
    ...(round.error ? {} : { turnedOnAt: (round.data as { turned_on_at: string | null } | null)?.turned_on_at ?? null }),
    ...(!delay || delay.error ? {} : { delay: delay.data ? { kind: (delay.data as { kind: "rain" | "frost" | "other" }).kind,
      reason: (delay.data as { reason: string | null }).reason, since: (delay.data as { started_at: string }).started_at } : null }),
    groups: scoring.groups.map((g) => ({ ...g, startedAt: rows.get(g.id)?.started_at ?? null, startedBy: rows.get(g.id)?.started_by ?? null,
      players: starts ? g.players.map((p) => ({ ...p, startedAt: starts.get(`${g.id}:${p.profileId}`) ?? null })) : g.players })),
  };
}

/** Every round dated today that already has playing groups, read only (never creates groups), in round order. */
export async function readTodaysTripScoring(trip: SavedGolfTrip, profileId: string, today: string): Promise<TripRoundScoring[]> {
  const loaded = await Promise.all(todaysTripRounds(trip.rounds, today).map((r) => getTripRoundScoring(profileId, trip.trip.id, r.roundNumber)));
  return loaded.filter((s): s is TripRoundScoring => !!s && s !== "failed" && s.groups.length > 0);
}

/**
 * This player's round today, read only (never creates groups): the Live Activity check. Null = no round today or no
 * groups yet. On a two-round day it is their own round (myScoringToday). Profile "" = the trip's own view (Predict's
 * live round): the morning round until everyone who started it has submitted.
 */
export async function readLiveTripScoring(trip: SavedGolfTrip, profileId: string, today: string, viewAs = profileId): Promise<TripRoundScoring | null> {
  return myScoringToday(await readTodaysTripScoring(trip, profileId, today), viewAs);
}

/** Start round for one group: a player in it or the organizer. The groups are saved first (from tee times). */
export async function startTripGroup(profileId: string, tripId: string, groupId: string) {
  return createSupabaseServiceRoleClient().rpc("start_trip_group", { p_profile: profileId, p_trip: tripId, p_group: groupId });
}

/**
 * Start round's course rule (owner 2026-11-29): the round's pars are set. `groupId` or `roundNumber` says which round.
 * "failed" = couldn't check (the route answers "try again" instead of starting a round that can't be scored).
 */
export async function startRoundReady(profileId: string, tripId: string, which: { groupId: string } | { roundNumber: number }): Promise<boolean | "failed"> {
  let roundNumber: number;
  if ("roundNumber" in which) roundNumber = which.roundNumber;
  else {
    const client = createSupabaseServiceRoleClient();
    const group = await client.from("scoring_groups").select("golf_trip_round_id").eq("id", which.groupId).maybeSingle();
    if (group.error) return "failed";
    if (!group.data) return true; // unknown group: start_trip_group answers "not found"
    const round = await client.from("golf_trip_rounds").select("round_number").eq("id", group.data.golf_trip_round_id).maybeSingle();
    if (round.error || !round.data) return "failed";
    roundNumber = round.data.round_number as number;
  }
  const scoring = await getTripRoundScoring(profileId, tripId, roundNumber);
  if (scoring === "failed") return "failed";
  return scoring === null || parsReady(scoring);
}

/** Restart a round (Round Moments Step 5b): clears its groups, scores and turn-on so it can start again. */
export async function restartTripRound(profileId: string, tripId: string, roundNumber: number) {
  return createSupabaseServiceRoleClient().rpc("restart_trip_round", { p_profile: profileId, p_trip: tripId, p_round_number: roundNumber });
}

/** End round early, Count it as is (Round Moments Step 5b): every card still out closes as it stands. */
export async function endTripRoundEarly(profileId: string, tripId: string, roundNumber: number) {
  return createSupabaseServiceRoleClient().rpc("end_trip_round_early", { p_profile: profileId, p_trip: tripId, p_round_number: roundNumber });
}

/** Put a turned-on round on hold (Round Moments Step 5a): the organizer or a co-organizer; one delay at a time. */
export async function startTripRoundDelay(profileId: string, tripId: string, roundNumber: number, kind: "rain" | "frost" | "other", reason: string | null) {
  return createSupabaseServiceRoleClient().rpc("start_trip_round_delay", { p_profile: profileId, p_trip: tripId, p_round_number: roundNumber, p_kind: kind, p_reason: reason });
}

/** Resume play (Round Moments Step 5a). */
export async function endTripRoundDelay(profileId: string, tripId: string, roundNumber: number) {
  return createSupabaseServiceRoleClient().rpc("end_trip_round_delay", { p_profile: profileId, p_trip: tripId, p_round_number: roundNumber });
}

/** Turn a round on for everyone (Round Moments Step 2): the organizer or a co-organizer; rounds go in order. */
export async function turnOnTripRound(profileId: string, tripId: string, roundNumber: number) {
  return createSupabaseServiceRoleClient().rpc("turn_on_trip_round", { p_profile: profileId, p_trip: tripId, p_round_number: roundNumber });
}

/** Start round for every group in a round: the organizer only. */
export async function startTripRoundAll(profileId: string, tripId: string, roundNumber: number) {
  return createSupabaseServiceRoleClient().rpc("start_trip_round_all", { p_profile: profileId, p_trip: tripId, p_round_number: roundNumber });
}

/**
 * Save queued ops (Step 4 offline scoring, supabase/golf_trip_scoring_offline.sql): each is applied once, or answered
 * "conflict" when the saved score moved on since the phone last saw it.
 */
export async function saveTripHoleOps(profileId: string, groupId: string, scoredProfileId: string, ops: HoleOpInput[]) {
  const { data, error } = await createSupabaseServiceRoleClient().rpc("save_hole_score_ops",
    { p_profile: profileId, p_group: groupId, p_scored: scoredProfileId, p_ops: ops });
  if (error) return { ok: false as const, ...scoringFailure(error) };
  const answer = opResultsFromJson(data);
  if (answer?.scoring) answer.scoring = (await withPressDecisions(answer.scoring, profileId)) ?? answer.scoring;
  return answer ? { ok: true as const, ...answer } : { ok: false as const, status: 500, error: "Couldn't save the score. Try again." };
}

/**
 * Submit the signed-in golfer's own card (Step 5, supabase/golf_trip_scoring_submission.sql). The database checks
 * completeness, the attester match and the card version under the same lock as score writes, then locks the card.
 */
export async function submitTripScorecard(profileId: string, groupId: string, golferProfileId: string, cardVersion: number) {
  const { data, error } = await createSupabaseServiceRoleClient().rpc("submit_trip_scorecard",
    { p_profile: profileId, p_group: groupId, p_golfer: golferProfileId, p_card_version: cardVersion });
  if (error) return { ok: false as const, ...scoringFailure(error) };
  const result = submitResultFromJson(data);
  return result ? { ok: true as const, result } : { ok: false as const, status: 500, error: "Couldn't submit the card. Try again." };
}

// --- Step 6: corrections (supabase/golf_trip_scoring_corrections.sql) -------------------------------------------

/** A trip round's correction requests and submission history. Null when not installed / not on the trip (never throws). */
export async function getScorecardCorrections(profileId: string, tripId: string, roundNumber: number): Promise<TripCorrections | null> {
  const { data, error } = await createSupabaseServiceRoleClient().rpc("get_scorecard_corrections", { p_profile: profileId, p_trip: tripId, p_round_number: roundNumber });
  if (error) { console.error("get_scorecard_corrections failed:", error.message); return null; }
  return correctionsFromJson(data);
}

/** Trip Settings → Corrections: every round and every request this golfer may see, on any day. Null when not installed / not on the trip. */
export async function listTripCorrections(profileId: string, tripId: string): Promise<TripCorrectionList | null> {
  const { data, error } = await createSupabaseServiceRoleClient().rpc("list_trip_corrections", { p_profile: profileId, p_trip: tripId });
  if (error) { console.error("list_trip_corrections failed:", error.message); return null; }
  return tripCorrectionListFromJson(data);
}

/** The golfer asks to correct their own submitted card. */
export async function requestScorecardCorrection(profileId: string, groupId: string, golferProfileId: string, holes: number[], reason: string) {
  const { data, error } = await createSupabaseServiceRoleClient().rpc("request_scorecard_correction",
    { p_profile: profileId, p_group: groupId, p_golfer: golferProfileId, p_holes: holes, p_reason: reason });
  if (error) return { ok: false as const, ...scoringFailure(error) };
  return { ok: true as const, status: (data as { status?: string })?.status ?? "requested" };
}

/** The trip organizer (or, for the organizer's own card, their attester) approves (reopens that card) or denies (with a reason). */
export async function decideScorecardCorrection(profileId: string, requestId: string, approve: boolean, note: string | null) {
  const { data, error } = await createSupabaseServiceRoleClient().rpc("decide_scorecard_correction",
    { p_profile: profileId, p_request: requestId, p_approve: approve, p_note: note });
  if (error) return { ok: false as const, ...scoringFailure(error) };
  return { ok: true as const, status: (data as { status?: string })?.status ?? "decided" };
}

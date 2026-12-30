import { pressSavedFromJson } from "./tripPress.ts";
import { attestStatus, rowStatus, savedStatus, type RowStatus } from "./holeStatus.ts";
import type { HolePenalties, ShotResult } from "./playerRounds";
import { assignAttesters, groupTripPlayers } from "./roundGroups";
import type { SavedGolfTrip } from "./golfTripCreate";
import { tripRoundParsFromJson, type TripRoundPars } from "./tripRoundPars.ts";

/**
 * Saved-trip scoring (Player & Attest Step 2, supabase/golf_trip_scoring.sql). Pure: builds the playing groups the
 * server saves, reads what the database returns, and turns the Scoring sheet's changes into hole entries. Every hole
 * entry belongs to the golfer being scored AND the golfer who typed it, so nobody's entry can overwrite anyone else's.
 */

const HOLES = 18;
const SHOTS: ShotResult[] = ["up", "left", "center", "right", "down"];
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export interface TripScoringPlayer { profileId: string; displayName: string; playOrder: number; side: "left" | "right" | null; attesterProfileId: string | null; submittedAt: string | null;
  /** When this player pressed Start (supabase/golf_trip_round_moments.sql); absent = database without it (the group's start counts). */
  startedAt?: string | null }
/** startHole: the hole the group tees off on (shotgun; golf_trip_round_pars.sql). Absent on databases without it = hole 1. */
export interface TripScoringGroup { id: string; groupNumber: number; lockedAt: string | null; startHole?: number; players: TripScoringPlayer[];
  /** Start round (supabase/golf_trip_start_round.sql): when and by whom the group was started; null = not yet. Absent on a
   *  database without that file = the old way, treated as started (groupStarted). */
  startedAt?: string | null; startedBy?: string | null;
  /** Which of the organizer's tee times this group is (0 = the first) and its time "YYYY-MM-DDTHH:mm"; null = none. */
  teeIndex?: number | null; teeAt?: string | null }
/** Has this group pressed Start round (or the organizer started it)? A database without Start round counts as started. */
export const groupStarted = (group: Pick<TripScoringGroup, "startedAt">) => group.startedAt !== null;
/**
 * Does a group take the round's starting hole (Golf Schedule → a round → Starting Hole: 1, 10 or a Shotgun hole, owner
 * 2026-12-30)? Yes until it has started or has a score in: the round's choice reaches every group that hasn't teed off,
 * going back to hole 1 included. A round with no (or a bad) saved hole changes nothing.
 */
export function groupFollowsRoundStart(input: { groupHole: number; roundHole: number | undefined; started: boolean; scored: boolean }): boolean {
  const { groupHole, roundHole, started, scored } = input;
  if (typeof roundHole !== "number" || !Number.isInteger(roundHole) || roundHole < 1 || roundHole > HOLES) return false;
  return !started && !scored && groupHole !== roundHole;
}
/**
 * Have I pressed Start (Round Moments Step 2, owner 2026-12-17)? My scorecard opens right after MY Start, even before
 * my group counts as started (all but one). A database without per-player Start: the group's start counts.
 */
export function playerStarted(group: Pick<TripScoringGroup, "startedAt" | "players">, profileId: string): boolean {
  const me = group.players.find((p) => p.profileId === profileId);
  return me?.startedAt !== undefined ? me.startedAt !== null || groupStarted(group) : groupStarted(group);
}

/**
 * The round's 18 pars are set (the organizer picked its course, or typed the pars, in Trip Settings). Scoring needs them,
 * so a round can't start without them (owner rule 2026-11-29): the Start round screen waits and the server refuses.
 */
export const parsReady = (scoring: Pick<TripRoundScoring, "pars">) => (scoring.pars?.pars?.length ?? 0) === 18;
export const NO_COURSE_YET = "Pick this round's course in Trip Settings first.";
export interface HoleScoreEntry {
  scoredProfileId: string; enteredByProfileId: string; hole: number; strokes: number | null; putts: number | null;
  fairway: ShotResult | null; green: ShotResult | null; penaltyFairway: boolean; penaltyGreen: boolean; clientUpdatedAt: string; version: number;
}
/** pars: the round's confirmed par snapshot (golf_trip_round_pars.sql); null = none confirmed; absent = not installed. */
export interface TripRoundScoring { roundId: string; roundNumber: number; attestationRequired?: boolean; pars?: TripRoundPars | null; groups: TripScoringGroup[]; entries: HoleScoreEntry[];
  /** Balata Press rounds: the saved Bank / Press choices (lib/platform/tripPress.ts). */ press?: import("./tripPress.ts").PressSaved[];
  /** When the organizer turned this round on (golf_trip_round_moments.sql); null = not yet; absent = database without it. */
  turnedOnAt?: string | null;
  /** Play suspended right now (golf_trip_round_delays.sql, Round Moments Step 5a); null / absent = playing. */
  delay?: RoundDelay | null }
/** A delay on a turned-on round: rain, frost, or other with the organizer's reason. */
export type RoundDelay = { kind: "rain" | "frost" | "other"; reason: string | null; since: string };
/** "Rain delay", "Frost delay", or the organizer's reason ("Course backed up"). */
export function delayLabel(delay: RoundDelay): string {
  return delay.kind === "rain" ? "Rain delay" : delay.kind === "frost" ? "Frost delay" : delay.reason?.trim() || "Delay";
}
function delayFrom(value: unknown): RoundDelay | null | undefined {
  if (value === undefined) return undefined;
  if (value === null) return null;
  if (!isObject(value) || !["rain", "frost", "other"].includes(value.kind as string) || !str(value.since) || !(value.reason === null || typeof value.reason === "string")) return undefined;
  return { kind: value.kind as RoundDelay["kind"], reason: value.reason as string | null, since: value.since as string };
}
/** One hole as the sheet sends it. An attester's entry is strokes only. */
export interface HoleEntryInput { hole: number; strokes: number | null; putts?: number | null; fairway?: ShotResult | null; green?: ShotResult | null; penaltyFairway?: boolean; penaltyGreen?: boolean }

/**
 * The trip round's playing groups: accepted members with an account, each with attesters from the saved order. A trip
 * round always needs an attester, so fewer than 2 players can't be scored. `teeGroups` (Start round, 2026-11-29): the
 * organizer's tee time groups for this round (profile ids); see groupsFromTees.
 */
export function tripGroupsPayload(members: SavedGolfTrip["members"], teeGroups: string[][] = []) {
  const ids = members.filter((m) => m.profileId && m.invitationStatus === "accepted").map((m) => m.profileId as string);
  if (ids.length < 2) throw new Error("A trip round needs at least 2 players to score.");
  return groupsFromTees(ids, teeGroups).map((group) => ({ players: assignAttesters(group.map((profileId) => ({ profileId }))).map((p) => ({ ...p, side: null })) }));
}

/**
 * Scoring groups = the tee time groups, in tee time order, so "my group" is the people I tee off with. Players placed in
 * no tee time follow in member order, in fours. No tee time groups at all: member order (organizer first), in fours.
 * A lone player can't be attested, so they join the group before (the first group's lone player joins the next).
 */
export function groupsFromTees(ids: string[], teeGroups: string[][]): string[][] {
  const seen = new Set<string>();
  const groups: string[][] = [];
  for (const tee of teeGroups) {
    const group = tee.filter((id) => ids.includes(id) && !seen.has(id));
    group.forEach((id) => seen.add(id));
    if (group.length) groups.push(group);
  }
  if (!groups.length) return groupTripPlayers(ids);
  const rest = ids.filter((id) => !seen.has(id));
  if (rest.length) groups.push(...groupTripPlayers(rest));
  for (let i = groups.length - 1; i >= 0 && groups.length > 1; i--) {
    if (groups[i].length !== 1) continue;
    const [lone] = groups.splice(i, 1);
    groups[Math.max(0, i - 1)].push(...lone);
  }
  return groups;
}

/** The first trip round dated today. On a two-round day each player's own round comes from myRoundToday. */
export const liveTripRound = (rounds: SavedGolfTrip["rounds"], today: string) => rounds.find((r) => r.playDate === today) ?? null;

/** Every trip round dated today, in round order (a day holds at most two). */
export const todaysTripRounds = <R extends { roundNumber: number; playDate: string | null }>(rounds: R[], today: string): R[] =>
  rounds.filter((r) => r.playDate === today).sort((a, b) => a.roundNumber - b.roundNumber);

/**
 * One of today's rounds as one player sees it (two rounds in one day, owner 2026-12-24). `started`: I pressed Start (or my
 * card is in); `submitted`: my card is in; `over`: everyone who started has submitted. Someone in no group (or the trip's
 * own view, profile ""): the round counts as theirs to watch, so `submitted` follows `over`. No groups yet: nothing has happened.
 */
export type MyRoundState = { roundNumber: number; started: boolean; submitted: boolean; over: boolean };
export function myRoundState(scoring: TripRoundScoring | null, roundNumber: number, profileId: string): MyRoundState {
  const groups = scoring?.groups ?? [];
  const begun = groups.flatMap((g) => g.players.filter((p) => !!p.submittedAt || playerStarted(g, p.profileId)));
  const over = begun.length > 0 && begun.every((p) => !!p.submittedAt);
  const mine = groups.find((g) => g.players.some((p) => p.profileId === profileId));
  const me = mine?.players.find((p) => p.profileId === profileId);
  if (!mine || !me) return { roundNumber, started: false, submitted: false, over };
  return { roundNumber, started: !!me.submittedAt || playerStarted(mine, profileId), submitted: !!me.submittedAt, over };
}

/**
 * Which of today's rounds is mine right now: the latest one I've started (the first before I've started any); once my
 * card is in, the next one. A round I'm not playing is skipped once it's over. After the day's last round it stays there.
 * A morning card reopened for a correction never pulls me out of an afternoon round I've started.
 */
export function myRoundToday(states: MyRoundState[]): number | null {
  if (!states.length) return null;
  const rounds = [...states].sort((a, b) => a.roundNumber - b.roundNumber);
  let at = Math.max(0, rounds.map((r) => r.started).lastIndexOf(true));
  while (at < rounds.length - 1 && (rounds[at].submitted || (!rounds[at].started && rounds[at].over))) at += 1;
  return rounds[at].roundNumber;
}

/** The same day's next round after `roundNumber` that the organizer hasn't turned on yet (Live Round settings → Turn On Round N); null = none. */
export function nextRoundToTurnOn(rounds: { roundNumber: number; playDate: string | null; turnedOnAt?: string | null }[], roundNumber: number): number | null {
  const day = rounds.find((r) => r.roundNumber === roundNumber)?.playDate;
  if (!day) return null;
  const next = todaysTripRounds(rounds, day).find((r) => r.roundNumber > roundNumber);
  return next && !next.turnedOnAt ? next.roundNumber : null;
}

/** My round among today's rounds that already have playing groups (read only: a round with no groups yet can't be shown). */
export function myScoringToday(todays: TripRoundScoring[], profileId: string): TripRoundScoring | null {
  const pick = myRoundToday(todays.map((s) => myRoundState(s, s.roundNumber, profileId)));
  return todays.find((s) => s.roundNumber === pick) ?? null;
}

const isObject = (value: unknown): value is Record<string, unknown> => Boolean(value) && typeof value === "object" && !Array.isArray(value);
const intIn = (value: unknown, min: number, max: number) => typeof value === "number" && Number.isInteger(value) && value >= min && value <= max;
const optInt = (value: unknown, min: number, max: number) => value === null || value === undefined || intIn(value, min, max);
const optShot = (value: unknown) => value === null || value === undefined || SHOTS.includes(value as ShotResult);
const str = (value: unknown) => typeof value === "string" && value.length > 0;

function playerFrom(value: unknown): TripScoringPlayer | null {
  if (!isObject(value) || !str(value.profileId) || typeof value.displayName !== "string" || !intIn(value.playOrder, 1, 50)) return null;
  if (!(value.side === null || value.side === "left" || value.side === "right")) return null;
  if (!(value.attesterProfileId === null || str(value.attesterProfileId)) || !(value.submittedAt === null || str(value.submittedAt))) return null;
  if (value.startedAt !== undefined && !(value.startedAt === null || str(value.startedAt))) return null;
  return value as unknown as TripScoringPlayer;
}
function entryFrom(value: unknown): HoleScoreEntry | null {
  if (!isObject(value) || !str(value.scoredProfileId) || !str(value.enteredByProfileId) || !intIn(value.hole, 1, HOLES)) return null;
  if (!optInt(value.strokes, 1, 20) || !optInt(value.putts, 0, 10) || !optShot(value.fairway) || !optShot(value.green)) return null;
  if (typeof value.penaltyFairway !== "boolean" || typeof value.penaltyGreen !== "boolean" || !str(value.clientUpdatedAt) || !intIn(value.version, 1, 1_000_000)) return null;
  return value as unknown as HoleScoreEntry;
}

/** get_trip_round_scoring's answer, checked; null for anything unexpected. */
export function tripScoringFromJson(value: unknown): TripRoundScoring | null {
  if (!isObject(value) || !str(value.roundId) || !intIn(value.roundNumber, 1, 62) || !Array.isArray(value.groups) || !Array.isArray(value.entries)) return null;
  if (value.attestationRequired !== undefined && typeof value.attestationRequired !== "boolean") return null;
  if (value.turnedOnAt !== undefined && !(value.turnedOnAt === null || str(value.turnedOnAt))) return null;
  const groups: TripScoringGroup[] = [];
  for (const g of value.groups) {
    if (!isObject(g) || !str(g.id) || !intIn(g.groupNumber, 1, 50) || !(g.lockedAt === null || str(g.lockedAt)) || !Array.isArray(g.players)) return null;
    const players = g.players.map(playerFrom);
    if (players.some((p) => p === null)) return null;
    if (g.startHole !== undefined && !intIn(g.startHole, 1, HOLES)) return null;
    if (g.startedAt !== undefined && !(g.startedAt === null || str(g.startedAt))) return null;
    if (g.startedBy !== undefined && !(g.startedBy === null || str(g.startedBy))) return null;
    if (g.teeIndex !== undefined && !(g.teeIndex === null || intIn(g.teeIndex, 0, 63))) return null;
    if (g.teeAt !== undefined && !(g.teeAt === null || str(g.teeAt))) return null;
    groups.push({ id: g.id as string, groupNumber: g.groupNumber as number, lockedAt: g.lockedAt as string | null, ...(g.startHole !== undefined ? { startHole: g.startHole as number } : {}), players: players as TripScoringPlayer[],
      ...(g.startedAt !== undefined ? { startedAt: g.startedAt as string | null, startedBy: (g.startedBy ?? null) as string | null } : {}),
      ...(g.teeIndex !== undefined ? { teeIndex: g.teeIndex as number | null, teeAt: (g.teeAt ?? null) as string | null } : {}) });
  }
  const entries = value.entries.map(entryFrom);
  if (entries.some((e) => e === null)) return null;
  return { ...(Array.isArray(value.press) && value.press.length ? { press: pressSavedFromJson(value.press) } : {}), roundId: value.roundId as string, roundNumber: value.roundNumber as number, ...(value.attestationRequired !== undefined ? { attestationRequired: value.attestationRequired as boolean } : {}), ...("pars" in value ? { pars: tripRoundParsFromJson(value.pars) } : {}), ...(value.turnedOnAt !== undefined ? { turnedOnAt: value.turnedOnAt as string | null } : {}), ...(delayFrom(value.delay) !== undefined ? { delay: delayFrom(value.delay) } : {}), groups, entries: entries as HoleScoreEntry[] };
}

const blank = <T,>(fill: T) => Array.from({ length: HOLES }, () => fill);

/** The signed-in golfer's seat in the round: their group, who they attest, their own card and both attest columns. */
export function myScoringSeat(scoring: TripRoundScoring, profileId: string) {
  const group = scoring.groups.find((g) => g.players.some((p) => p.profileId === profileId));
  if (!group) return null;
  const me = group.players.find((p) => p.profileId === profileId) as TripScoringPlayer;
  const attestee = group.players.find((p) => p.attesterProfileId === profileId) ?? null;
  const entriesBy = (scored: string | null, by: string | null) => scoring.entries.filter((e) => e.scoredProfileId === scored && e.enteredByProfileId === by);
  const own = entriesBy(profileId, profileId), forMe = entriesBy(profileId, me.attesterProfileId), mine = entriesBy(attestee?.profileId ?? null, profileId);
  const card = { holes: blank<number | null>(null), putts: blank<number | null>(null), fairways: blank<ShotResult | null>(null), greens: blank<ShotResult | null>(null), penalties: blank<HolePenalties>({ fairway: false, green: false }).map((p) => ({ ...p })) };
  for (const e of own) {
    card.holes[e.hole - 1] = e.strokes; card.putts[e.hole - 1] = e.putts; card.fairways[e.hole - 1] = e.fairway; card.greens[e.hole - 1] = e.green;
    card.penalties[e.hole - 1] = { fairway: e.penaltyFairway, green: e.penaltyGreen };
  }
  const strokesOf = (list: HoleScoreEntry[]) => { const out = blank<number | null>(null); for (const e of list) out[e.hole - 1] = e.strokes; return out; };
  return {
    groupId: group.id, myName: me.displayName, attesterId: me.attesterProfileId, attesteeId: attestee?.profileId ?? null, attesteeName: attestee?.displayName ?? null,
    submitted: me.submittedAt !== null, card, attestedForMe: strokesOf(forMe), myAttestEntries: strokesOf(mine),
    // My attestee's own strokes: what the column I keep is checked against.
    attesteeOwn: strokesOf(attestee ? entriesBy(attestee.profileId, attestee.profileId) : []),
    // What's already saved, so the sheet only sends holes that change.
    sentOwn: own.map((e): HoleEntryInput => ({ hole: e.hole, strokes: e.strokes, putts: e.putts, fairway: e.fairway, green: e.green, penaltyFairway: e.penaltyFairway, penaltyGreen: e.penaltyGreen })),
    sentAttest: mine.map((e): HoleEntryInput => ({ hole: e.hole, strokes: e.strokes })),
  };
}

type SheetColumns = { holes: (number | null)[]; putts?: (number | null)[]; fairways?: (ShotResult | null)[]; greens?: (ShotResult | null)[]; penalties?: HolePenalties[] };

/** The holes whose entry differs from what was last saved (a new hole, a change, or a stat cleared back to empty). */
export function changedEntries(sheet: SheetColumns, own: boolean, previous: HoleEntryInput[]): HoleEntryInput[] {
  const before = new Map(previous.map((e) => [e.hole, JSON.stringify(e)]));
  const out: HoleEntryInput[] = [];
  for (let i = 0; i < HOLES; i++) {
    const hole = i + 1;
    const entry: HoleEntryInput = own
      ? { hole, strokes: sheet.holes[i] ?? null, putts: sheet.putts?.[i] ?? null, fairway: sheet.fairways?.[i] ?? null, green: sheet.greens?.[i] ?? null,
          penaltyFairway: sheet.penalties?.[i]?.fairway ?? false, penaltyGreen: sheet.penalties?.[i]?.green ?? false }
      : { hole, strokes: sheet.holes[i] ?? null };
    const empty = entry.strokes === null && !entry.putts && entry.putts !== 0 && !entry.fairway && !entry.green && !entry.penaltyFairway && !entry.penaltyGreen;
    const text = JSON.stringify(entry);
    if (before.has(hole) ? before.get(hole) !== text : !empty) out.push(entry);
  }
  return out;
}

/** POST /api/golf-trips/<id>/scoring body → checked entries. Who is typing comes from the session, never the body. */
export function holeEntriesFromBody(body: unknown):
  { ok: true; groupId: string; scoredProfileId: string; clientUpdatedAt: string; entries: HoleEntryInput[] } | { ok: false; error: string } {
  if (!isObject(body) || typeof body.groupId !== "string" || !UUID.test(body.groupId) || typeof body.scoredProfileId !== "string" || !UUID.test(body.scoredProfileId))
    return { ok: false, error: "Invalid scoring request." };
  if (typeof body.clientUpdatedAt !== "string" || Number.isNaN(Date.parse(body.clientUpdatedAt))) return { ok: false, error: "Invalid scoring request." };
  if (!Array.isArray(body.entries) || body.entries.length < 1 || body.entries.length > HOLES) return { ok: false, error: "Send 1 to 18 holes." };
  const entries: HoleEntryInput[] = [];
  for (const e of body.entries) {
    if (!isObject(e) || !intIn(e.hole, 1, HOLES) || !optInt(e.strokes, 1, 20) || !optInt(e.putts, 0, 10) || !optShot(e.fairway) || !optShot(e.green)) return { ok: false, error: "Check the hole scores." };
    if ((e.penaltyFairway !== undefined && typeof e.penaltyFairway !== "boolean") || (e.penaltyGreen !== undefined && typeof e.penaltyGreen !== "boolean")) return { ok: false, error: "Check the hole scores." };
    if (entries.some((x) => x.hole === e.hole)) return { ok: false, error: "Each hole once." };
    entries.push({ hole: e.hole as number, strokes: (e.strokes ?? null) as number | null, putts: (e.putts ?? null) as number | null, fairway: (e.fairway ?? null) as ShotResult | null,
      green: (e.green ?? null) as ShotResult | null, penaltyFairway: e.penaltyFairway === true, penaltyGreen: e.penaltyGreen === true });
  }
  return { ok: true, groupId: body.groupId, scoredProfileId: body.scoredProfileId, clientUpdatedAt: body.clientUpdatedAt, entries };
}

/** What's saved after a save: the new entries replace the old ones for the same holes. */
export function mergeSent(previous: HoleEntryInput[], saved: HoleEntryInput[]): HoleEntryInput[] {
  const byHole = new Map(previous.map((e) => [e.hole, e]));
  for (const e of saved) byHole.set(e.hole, e);
  return [...byHole.values()];
}

/** Live sync: each refresh / save takes a number; only the newest answer is applied, so a slow old one can't undo a newer one. */
export function latestGate() {
  let started = 0, applied = 0;
  return { begin: () => ++started, accept: (n: number) => { if (n < applied) return false; applied = n; return true; } };
}

/**
 * Green / red matching only counts when it's real: every change of mine is saved and the connection is live (so my
 * attester's entries are current). Otherwise nothing is marked matched or mismatched, and Submit stays off.
 */
export const scoresVerified = ({ connected, unsaved, saving }: { connected: boolean; unsaved: boolean; saving: number }) => connected && !unsaved && saving === 0;

/** One queued op as the API receives it (Step 4 offline scoring). */
export interface HoleOpInput { opId: string; baseVersion: number; supersedes: string[]; clientUpdatedAt: string; entry: HoleEntryInput;
  /** Step 6: an attester's entry made for this open correction request (the server checks it). */
  correctionRequestId?: string }

/**
 * POST body with queued ops → checked. `expectedProfileId` is who the phone queued them as: the route refuses them when
 * someone else is signed in now, so one account's offline edits can never be replayed as another's.
 */
export function holeOpsFromBody(body: unknown):
  { ok: true; groupId: string; scoredProfileId: string; expectedProfileId: string; ops: HoleOpInput[] } | { ok: false; error: string } {
  if (!isObject(body) || !Array.isArray(body.ops) || typeof body.expectedProfileId !== "string" || !UUID.test(body.expectedProfileId)) return { ok: false, error: "Invalid scoring request." };
  const ops = body.ops as unknown[];
  for (const o of ops) {
    if (!isObject(o) || typeof o.opId !== "string" || !UUID.test(o.opId) || !intIn(o.baseVersion, 0, 1_000_000)) return { ok: false, error: "Invalid scoring request." };
    if (!Array.isArray(o.supersedes) || o.supersedes.length > 20 || o.supersedes.some((id) => typeof id !== "string" || !UUID.test(id))) return { ok: false, error: "Invalid scoring request." };
    if (typeof o.clientUpdatedAt !== "string" || Number.isNaN(Date.parse(o.clientUpdatedAt))) return { ok: false, error: "Invalid scoring request." };
    if (o.correctionRequestId !== undefined && (typeof o.correctionRequestId !== "string" || !UUID.test(o.correctionRequestId))) return { ok: false, error: "Invalid scoring request." };
  }
  // The entries go through the same checks as a direct save.
  const entries = holeEntriesFromBody({ groupId: body.groupId, scoredProfileId: body.scoredProfileId, clientUpdatedAt: new Date(0).toISOString(), entries: ops.map((o) => (o as Record<string, unknown>).entry) });
  if (!entries.ok) return entries;
  return { ok: true, groupId: entries.groupId, scoredProfileId: entries.scoredProfileId, expectedProfileId: body.expectedProfileId,
    ops: ops.map((o, i) => { const op = o as Record<string, unknown>; return { opId: op.opId as string, baseVersion: op.baseVersion as number, supersedes: op.supersedes as string[], clientUpdatedAt: op.clientUpdatedAt as string, entry: entries.entries[i],
      ...(typeof op.correctionRequestId === "string" ? { correctionRequestId: op.correctionRequestId } : {}) }; }) };
}

export interface OpResultJson { opId: string; status: "applied" | "duplicate" | "conflict" | "locked"; version: number; server?: HoleEntryInput }

/** save_hole_score_ops's answer, checked; null for anything unexpected. */
export function opResultsFromJson(value: unknown): { results: OpResultJson[]; scoring: TripRoundScoring | null } | null {
  if (!isObject(value) || !Array.isArray(value.results)) return null;
  const results: OpResultJson[] = [];
  for (const r of value.results) {
    if (!isObject(r) || !str(r.opId) || !["applied", "duplicate", "conflict", "locked"].includes(String(r.status)) || !intIn(r.version, 0, 1_000_000)) return null;
    let server: HoleEntryInput | undefined;
    if (r.status === "conflict") {
      const s = r.server;
      if (!isObject(s) || !intIn(s.hole, 1, HOLES) || !optInt(s.strokes, 1, 20) || !optInt(s.putts, 0, 10) || !optShot(s.fairway) || !optShot(s.green)) return null;
      server = { hole: s.hole as number, strokes: (s.strokes ?? null) as number | null, putts: (s.putts ?? null) as number | null, fairway: (s.fairway ?? null) as ShotResult | null,
        green: (s.green ?? null) as ShotResult | null, penaltyFairway: s.penaltyFairway === true, penaltyGreen: s.penaltyGreen === true };
    }
    results.push({ opId: r.opId as string, status: r.status as OpResultJson["status"], version: r.version as number, ...(server ? { server } : {}) });
  }
  return { results, scoring: value.scoring === null || value.scoring === undefined ? null : tripScoringFromJson(value.scoring) };
}

/** The sheet's card from entries (saved ones with any queued offline ones merged on top): my own row, and my attest column. */
export function cardFromEntries(own: HoleEntryInput[], attest: HoleEntryInput[]) {
  const card = { holes: blank<number | null>(null), opponentHoles: blank<number | null>(null), putts: blank<number | null>(null), fairways: blank<ShotResult | null>(null),
    greens: blank<ShotResult | null>(null), penalties: blank<HolePenalties>({ fairway: false, green: false }).map((p) => ({ ...p })) };
  for (const e of own) {
    const i = e.hole - 1;
    card.holes[i] = e.strokes; card.putts[i] = e.putts ?? null; card.fairways[i] = e.fairway ?? null; card.greens[i] = e.green ?? null;
    card.penalties[i] = { fairway: e.penaltyFairway ?? false, green: e.penaltyGreen ?? false };
  }
  for (const e of attest) card.opponentHoles[e.hole - 1] = e.strokes;
  return card;
}

/** One column's check against the other phone: holes that disagree, and holes I've entered that the other side hasn't yet. */
function compareColumn(mine: (number | null)[], theirs: (number | null)[]) {
  const mismatch: number[] = [], waiting: number[] = [];
  mine.forEach((value, i) => {
    if (value === null) return;
    if (theirs[i] === null || theirs[i] === undefined) waiting.push(i + 1);
    else if (theirs[i] !== value) mismatch.push(i + 1);
  });
  return { mismatch, waiting, matches: mismatch.length === 0 && waiting.length === 0 };
}

/**
 * The card's check against the other phones (app, Player & Attest). Both rows must be green before I can submit (owner
 * 2026-12-30): my strokes vs what my attester entered for me (`own`), AND the row I keep vs my attestee's own strokes
 * (`attest`). Each hole is agreed / mismatch / open (lib/platform/holeStatus.ts); a hole of mine still waiting to send
 * (`extra.pendingOwn` / `pendingAttest`, hole numbers) or a phone that is offline is open, never green.
 * `attest` is null when there is no row to keep: attesting is off, I have no attestee, or my attestee withdrew
 * (`extra.attesteeOut`). With attesting off my own row is green once it is saved. `status` is the one line the sheet
 * shows; "Verified" only once everything is synced, the phone is connected and both rows agree on every hole.
 */
export function tripCardCheck(seat: NonNullable<ReturnType<typeof myScoringSeat>>, card: { holes: (number | null)[]; opponentHoles: (number | null)[] },
  sync: { connected: boolean; pending: boolean; conflict: boolean; complete: boolean }, attestationRequired = true,
  extra: { pendingOwn?: number[]; pendingAttest?: number[]; attesteeOut?: boolean } = {}) {
  const mine = compareColumn(card.holes, seat.attestedForMe);
  const theirs = compareColumn(card.opponentHoles, seat.attesteeOwn);
  const verified = sync.connected && !sync.pending && !sync.conflict;
  const sent = (pending: number[] | undefined, h: number) => sync.connected && !pending?.includes(h + 1);
  const own: RowStatus = rowStatus(card.holes.map((s, h) => attestationRequired ? attestStatus(s, seat.attestedForMe[h], sent(extra.pendingOwn, h)) : savedStatus(s, sent(extra.pendingOwn, h))), [0, HOLES]);
  const attest: RowStatus | null = attestationRequired && seat.attesteeId && !extra.attesteeOut
    ? rowStatus(card.opponentHoles.map((s, h) => attestStatus(s, seat.attesteeOwn[h], sent(extra.pendingAttest, h))), [0, HOLES]) : null;
  const ready = !seat.submitted && verified && sync.complete && own.done && (attest === null || attest.done);
  const status = seat.submitted ? "Submitted" : sync.conflict ? "Conflict" : sync.pending ? "Saved locally · Pending sync" : !sync.connected ? "Waiting for connection"
    : ready ? (attestationRequired ? "Verified" : "Ready") : "Synced";
  return { mine, theirs, own, attest, verified, ready, status };
}

/** Each scoring group's tee time: the tee time group its first player is in (groupsFromTees keeps them together). */
export function withTeeTimes(scoring: TripRoundScoring, tees: { at: string | null; players: string[] }[]): TripRoundScoring {
  return { ...scoring, groups: scoring.groups.map((g) => {
    const first = [...g.players].sort((a, b) => a.playOrder - b.playOrder)[0]?.profileId;
    const index = tees.findIndex((t) => !!first && t.players.includes(first));
    return { ...g, teeIndex: index >= 0 ? index : null, teeAt: index >= 0 ? tees[index].at : null };
  }) };
}

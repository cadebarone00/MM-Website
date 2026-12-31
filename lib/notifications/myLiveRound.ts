import { courseDisplayName } from "@/lib/platform/courseShortName";
import type { GolfMatchPreview } from "@/lib/platform/golfTripPreviewFixture";
import { delayLabel, playerStarted, type TripRoundScoring } from "@/lib/platform/tripScoring";
import { tripModForCode, type TripMod } from "@/lib/platform/tripMods";
import { liveActivityFromMatch } from "./liveActivityFromMatch.ts";
import { minutesUntil } from "./format.ts";
import type { MyTripRound } from "./reminders.ts";
import type { LiveRoundActivity } from "./types.ts";

/**
 * Live Activity S3 (project_specs.md "Live Activity in Swift"): the one Live Activity a player's phone shows right now
 * for one trip, or null. Pure; the server route (app/api/app/live-activity) feeds it, and S4's push will too.
 * Rules (Cade, 2026-11-29), all on the trip's own clock:
 * - pre: 60 min before MY group's tee time, until my group starts (no tee time = no countdown). The trip's FIRST round
 *   pops up 2 hours before (owner 2026-12-31: the drive to the course);
 * - live: once my group has pressed Start round (spec "Start round", 2026-11-29). A database without Start round yet
 *   (`startRound` false) keeps S3's first rule: at my tee time, or earlier once anyone in my group saves a score;
 * - over / final: everyone in my group has submitted; it goes 60 min after the last submit (final = the trip's last
 *   round, which stays 2 hours: the drive home);
 * - a later round the same day replaces an earlier one once it pops up, or as soon as my card for the earlier one is in
 *   and the server has moved me on to it (owner 2026-12-31).
 * - After the round (owner 2026-12-31): over / final is a FRESH Live Activity, not the round's own one kept going. The
 *   round's one ends when my group submits and a new one starts for the result. Two reasons: Apple stops a Live Activity
 *   after 8 hours, and one the server has ended leaves the Dynamic Island and the car. The fresh one has its own number,
 *   the round's + AFTER_ROUND, so the phone and the server tell the two apart with no new database column.
 */
export const POP_UP_MINUTES = 60;
export const OVER_MINUTES = 60;
/** The trip's first round pops up this long before my tee time, and its last round stays this long after the last submit. */
export const FIRST_POP_UP_MINUTES = 120;
export const LAST_OVER_MINUTES = 120;
/**
 * The after-round Live Activity's number = the round's + this. The token table allows 1 to 62 (31 days, two rounds a
 * day), so rounds 1 to 31 get a fresh one; a round past 31 keeps the old way (ended, lock screen only).
 */
export const AFTER_ROUND = 31;
/** How long a finished round's Live Activity stays: "final" is the trip's last round. */
export const overMinutes = (state: LiveRoundActivity["state"]): number => (state === "final" ? LAST_OVER_MINUTES : OVER_MINUTES);
/** The Start round screen pops up this long before my group's tee time (Cade, 2026-11-29). */
export const START_PROMPT_MINUTES = 5;

export type MyLiveRoundInput = {
  tripId: string; tripName: string;
  /** The trip's code (golf_trips.trip_code): the Maroon Masters trip's Live Activity uses its colors (tripMods.ts). */
  tripCode?: string | null;
  /** The trip's Mod when the server has looked it up (tripModServer.ts: its own code or its trip folder's). Wins over `tripCode`. */
  mod?: TripMod | null;
  /** My profile id, and my name as the trip's leaderboard shows it (null = not playing on this trip). */
  meId: string; me: string | null;
  /** Every round on the schedule with my tee time (reminders.ts myTripRounds). */
  rounds: MyTripRound[];
  /** Today's round's scoring (groups, scores, submits), or null. */
  scoring: TripRoundScoring | null;
  /** supabase/golf_trip_start_round.sql is installed: groups start with Start round. */
  startRound: boolean;
  /** The Golf tab's scores and matches (tripHomeView). */
  match: GolfMatchPreview; structure: { individual: boolean; team: boolean };
  setup: Record<string, unknown> | undefined;
  now: Date;
  /** The trip-local clock "YYYY-MM-DDTHH:mm" (reminders.ts localNow). */
  nowLocal: string;
};

/** `key` changes when it's a different round (the phone then ends the old one and starts this one). */
export type MyLiveRound = { key: string; activity: LiveRoundActivity; nowLocal: string };

export function myLiveRound(input: MyLiveRoundInput): MyLiveRound | null {
  const { me, meId, nowLocal, scoring } = input;
  if (!me) return null;
  const today = nowLocal.slice(0, 10);
  const ordered = [...input.rounds].sort((a, b) => a.number - b.number);
  const last = ordered.at(-1)?.number ?? 0;
  const first = ordered[0]?.number ?? 0;

  // Up next (Round Moments Step 3, owner 2026-12-16): once today's earlier round is over for my group and its 60 min
  // Post Round has passed, the NEXT round today shows right away (tee time countdown), not only 60 min before its tee.
  const scoredRound = scoring ? ordered.find((r) => r.number === scoring.roundNumber) ?? null : null;
  const scoredGroup = scoring?.groups.find((g) => g.players.some((p) => p.profileId === meId)) ?? null;
  const scoredSubmits = scoredGroup?.players.map((p) => p.submittedAt) ?? [];
  const upNextRound = scoring && scoredRound?.date === today && scoredSubmits.length > 0 && scoredSubmits.every((at) => !!at)
    && input.now.getTime() - Math.max(...scoredSubmits.map((at) => Date.parse(at as string))) >= OVER_MINUTES * 60000
    ? scoring.roundNumber + 1 : null;

  // Two rounds a day (owner 2026-12-31): once my morning card is in, the server hands over my AFTERNOON round's scoring.
  // The morning round is then behind me: it must not fall back to "Tee 8:00 AM, 0m", a countdown to a tee time that has
  // passed. My afternoon round shows straight away instead, with its tee time.
  const behindMe = (r: MyTripRound) => !!scoring && scoredRound?.date === today && r.number < scoring.roundNumber && r.teeAt !== null && r.teeAt <= nowLocal;
  const movedOn = ordered.some((r) => r.date === today && behindMe(r));

  // Latest round first: once a later round is showing, it wins.
  for (const round of [...ordered].reverse().filter((r) => r.date === today)) {
    if (behindMe(round)) continue;
    const sheet = scoring && scoring.roundNumber === round.number ? scoring : null;
    const group = sheet?.groups.find((g) => g.players.some((p) => p.profileId === meId)) ?? null;
    if (sheet && !group) continue; // scoring is up and I'm not in a group: I'm not playing this round
    const ids = new Set(group?.players.map((p) => p.profileId) ?? []);
    const entries = sheet?.entries.filter((e) => ids.has(e.scoredProfileId) && e.strokes !== null) ?? [];
    const submits = group?.players.map((p) => p.submittedAt) ?? [];
    const done = submits.length > 0 && submits.every((at) => !!at);
    const teeAt = round.teeAt;

    let state: LiveRoundActivity["state"];
    if (done) {
      const lastSubmit = Math.max(...submits.map((at) => Date.parse(at as string)));
      state = round.number >= last ? "final" : "over";
      if (input.now.getTime() - lastSubmit >= overMinutes(state) * 60000) continue;
    } else if (input.startRound ? !!group && playerStarted(group, meId) : entries.length > 0 || (teeAt !== null && teeAt <= nowLocal)) {
      state = "live";
    } else if (teeAt !== null && (teeAt <= nowLocal || minutesUntil(teeAt, nowLocal) <= (round.number === first ? FIRST_POP_UP_MINUTES : POP_UP_MINUTES) || round.number === upNextRound || (movedOn && !!group))) {
      state = "pre";
    } else {
      continue;
    }

    const next = ordered.find((r) => r.number === round.number + 1) ?? null;
    const updatedAt = entries.reduce((latest, e) => (e.clientUpdatedAt > latest ? e.clientUpdatedAt : latest), "") || input.now.toISOString();
    const activity = liveActivityFromMatch({
      tripId: input.tripId, tripName: input.tripName, match: input.match, setup: input.setup, structure: input.structure, me, state,
      round: round.number, course: round.number === input.match.round ? undefined : courseDisplayName(round.course),
      teeTime: state === "pre" ? teeAt : state === "over" ? next?.teeAt ?? null : null,
      nextCourse: next ? courseDisplayName(next.course) : null, updatedAt,
    });
    const look = (input.mod ?? tripModForCode(input.tripCode)) === "maroon-masters" ? "maroonMasters" as const : "balata" as const;
    // Play suspended (Step 5a): the round's open delay shows while it's live, or before the start (owner 2026-12-21).
    const suspended = (state === "live" || state === "pre") && sheet?.delay ? delayLabel(sheet.delay) : null;
    const number = (state === "over" || state === "final") && round.number <= AFTER_ROUND ? round.number + AFTER_ROUND : round.number;
    return { key: `${input.tripId}:${number}`, activity: { ...activity, look, ...(suspended ? { suspended } : {}), ...(number !== round.number ? { activityNumber: number } : {}) }, nowLocal };
  }
  return null;
}

/** Two trips with something to show: live first, then pre, then over / final; then the soonest tee time. */
export function pickLiveRound(found: MyLiveRound[]): MyLiveRound | null {
  const rank = (r: MyLiveRound) => ({ live: 0, pre: 1, over: 2, final: 3 })[r.activity.state];
  return [...found].sort((a, b) => rank(a) - rank(b) || (a.activity.teeTime ?? "").localeCompare(b.activity.teeTime ?? ""))[0] ?? null;
}

/** The Start round screen is due: my group hasn't started, and it's 5 minutes (or less) before our tee time, or past it. */
export type StartPrompt = { tripId: string; round: number; teeAt: string };

export function startPromptDue(input: Pick<MyLiveRoundInput, "tripId" | "meId" | "rounds" | "scoring" | "nowLocal" | "startRound">): StartPrompt | null {
  if (!input.startRound) return null;
  const today = input.nowLocal.slice(0, 10);
  for (const round of [...input.rounds].sort((a, b) => a.number - b.number)) {
    if (round.date !== today || !round.teeAt) continue;
    if (round.teeAt > input.nowLocal && minutesUntil(round.teeAt, input.nowLocal) > START_PROMPT_MINUTES) continue;
    const sheet = input.scoring && input.scoring.roundNumber === round.number ? input.scoring : null;
    const group = sheet?.groups.find((g) => g.players.some((p) => p.profileId === input.meId)) ?? null;
    if (sheet && !group) continue;
    if (sheet?.delay) continue; // a delay before the start (frost, rain): no Start round screen until play resumes
    if (group && playerStarted(group, input.meId)) continue; // I already pressed Start
    return { tripId: input.tripId, round: round.number, teeAt: round.teeAt };
  }
  return null;
}

import type { LeaderboardRow, LiveRoundActivity } from "@/lib/notifications/types";
import { courseDisplayName } from "@/lib/platform/courseShortName";
import { normalizeCompetitor } from "@/lib/platform/golfTripPreviewFixture";
import { teamPoints } from "@/lib/platform/teamPoints";
import { teamPaint } from "~/components/trips/teamPaint.ts";
import type { GolfSample, GolfSampleCompetition, GolfSampleState } from "./golfTabSamples.ts";

/**
 * Building blocks → Simulators → Golf tab: the round's Live Activity (Dynamic Island + lock screen) for the sample trip,
 * worked out from the same made-up trip the Golf tab shows, as the viewer (the sample's first golfer). The look rules
 * live in lib/notifications/format.ts (pillStatus etc.); this only turns the sample into a `LiveRoundActivity`.
 * `nowLocal` is the pretend phone clock (trip-local "YYYY-MM-DDTHH:mm"): 13 minutes before tee when it just popped up.
 * Null when the phone would show no Live Activity.
 */
export function golfTabLiveActivity(sample: GolfSample, competition: GolfSampleCompetition, tripState: GolfSampleState):
  { activity: LiveRoundActivity; nowLocal: string } | null {
  const { match, viewerName: me } = sample;
  if (!me) return null;
  const mine = match.leaderboard.find((row) => row.golfer.name === me);
  const lastRound = match.round >= match.roundCount;
  // Lifecycle (spec "Live Activity — rules"): before the round → popped up; organizer started → live; group done → over
  // (next round coming) or final (last round); between rounds → the next round has popped up.
  const state: LiveRoundActivity["state"] = tripState === "scheduled" || tripState === "between" ? "pre" : tripState === "live" ? "live"
    : tripState === "roundEnd" && !lastRound ? "over" : "final";
  const tee = localTime(match.roundDate, mine?.golfer.teeTime) ?? `${match.roundDate}T08:30`;
  const teeTime = state === "pre" ? tee : state === "over" ? addMinutes(tee, 24 * 60) : null;
  const nowLocal = state === "pre" ? addMinutes(tee, -13) : addMinutes(tee, 3 * 60);

  const individual = competition === "indi" || competition === "both";
  const team = competition === "team" || competition === "both";
  const leaderboard: LeaderboardRow[] = individual ? match.leaderboard.map((row) => ({ position: row.position, name: row.golfer.name, toPar: toPar(row.total), me: row.golfer.name === me })) : [];

  let teams: LiveRoundActivity["teams"] = null;
  let myMatch: LiveRoundActivity["match"] = null;
  let result: string | null = null;
  if (team) {
    const paint = teamPaint(sample.setup);
    const points = teamPoints(match)?.points ?? [0, 0];
    const side = (index: 0 | 1) => ({ name: match.sides[index].name, color: paint[index].base, onDark: paint[index].onDark, points: points[index] });
    // My team first.
    const pairing = match.matches.find((m) => (m.round ?? match.round) === match.round && [m.left, m.right].some((c) => c && normalizeCompetitor(c).golfers.some((g) => g.name === me)));
    const myIndex: 0 | 1 = pairing && pairing.right && normalizeCompetitor(pairing.right).golfers.some((g) => g.name === me) ? 1 : 0;
    teams = myIndex === 0 ? { mine: side(0), other: side(1) } : { mine: side(1), other: side(0) };
    if (pairing) {
      const other = myIndex === 0 ? pairing.right : pairing.left;
      const opponents = other ? normalizeCompetitor(other).golfers.map((g) => g.name) : [];
      const standing = state === "pre" ? null : pairing.gross;
      const lead = !standing || standing.leader === null ? 0 : (standing.leader === "left") === (myIndex === 0) ? standing.up : -standing.up;
      myMatch = { status: lead === 0 ? "AS" : `${Math.abs(lead)} ${lead > 0 ? "UP" : "DN"}`, opponents };
      if (state === "over" || state === "final") {
        const margin = (pairing.result ?? "").replace(/^AS$/i, "").trim() || `${Math.abs(lead)} UP`;
        result = lead === 0 ? "Halved" : `${lead > 0 ? "W" : "L"} ${margin}`;
      }
    }
  }

  return {
    nowLocal,
    activity: {
      groupId: sample.games.tripId, groupName: sample.schedule.tripName || "Golf Trip", round: match.round,
      course: courseDisplayName(match.course), playerName: me,
      toPar: state === "pre" ? 0 : toPar(mine?.today), thru: state === "pre" ? 0 : thruHoles(mine?.thru), holes: 18,
      position: mine?.position ?? null, match: myMatch, leaderboard, nextCourse: state === "over" ? courseDisplayName(match.course) : null,
      teams, state, teeTime, result, updatedAt: new Date(0).toISOString(),
    },
  };
}

/** "-4" → -4, "+2" → 2, "E" / "—" / blank → 0. */
export function toPar(text: string | undefined): number {
  const value = Number((text ?? "").replace("+", ""));
  return Number.isFinite(value) ? value : 0;
}

/** "9" → 9, "F" → 18, "—" → 0. */
function thruHoles(text: string | undefined): number {
  if (text === "F") return 18;
  const value = Number(text);
  return Number.isFinite(value) ? value : 0;
}

/** "2027-04-27" + "8:30 AM" → "2027-04-27T08:30". */
export function localTime(date: string, clock: string | undefined): string | null {
  const found = /^(\d{1,2}):(\d{2})\s*(AM|PM)$/i.exec((clock ?? "").trim());
  if (!found || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;
  const hours = (Number(found[1]) % 12) + (found[3].toUpperCase() === "PM" ? 12 : 0);
  return `${date}T${String(hours).padStart(2, "0")}:${found[2]}`;
}

function addMinutes(local: string, minutes: number): string {
  return new Date(Date.parse(`${local}:00Z`) + minutes * 60000).toISOString().slice(0, 16);
}

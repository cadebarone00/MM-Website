import { courseDisplayName } from "@/lib/platform/courseShortName";
import { matchScoring, normalizeCompetitor, type GolfMatchPreview } from "@/lib/platform/golfTripPreviewFixture";
import { teamPaint } from "@/lib/platform/teamPaint";
import { teamPoints } from "@/lib/platform/teamPoints";
import { rankLeaderboard } from "@/lib/platform/golfLeaderboardOrder";
import { formatToPar } from "./format.ts";
import type { LeaderboardRow, LiveRoundActivity } from "./types.ts";

/**
 * A trip's scores and matches (the Golf tab's `GolfMatchPreview`) as one player's Live Activity, once the step is known
 * (spec "Live Activity in Swift", S3). Shared by the Golf tab simulator (mobile/src/lib/golfTabLiveActivity.ts) and the
 * real trip round (myLiveRound.ts), so both follow the same rules.
 */
export type MatchActivityInput = {
  tripId: string; tripName: string; match: GolfMatchPreview;
  /** The trip's saved setup values (team colors). */
  setup: Record<string, unknown> | undefined;
  /** Which competitions the trip has. */
  structure: { individual: boolean; team: boolean };
  /** My name as the leaderboard shows it. */
  me: string;
  state: LiveRoundActivity["state"];
  /** This round's tee time while pre, the next round's while over (trip-local "YYYY-MM-DDTHH:mm"), else null. */
  teeTime: string | null;
  /** The course, when the match preview's round isn't this one (it then has no scores for it yet). */
  course?: string;
  round?: number;
  nextCourse: string | null;
  updatedAt: string;
};

export function liveActivityFromMatch(input: MatchActivityInput): LiveRoundActivity {
  const { match, me, state, structure } = input;
  const round = input.round ?? match.round;
  // The preview's scores belong to its own round; for any other round there's nothing scored yet.
  const scored = round === match.round && state !== "pre";
  // The individual board (owner 2026-12-31), always the trip totals: Stableford shows points in the engine's points order;
  // otherwise it shows what the Golf tab's leaderboard shows (same setting, matchScoring): gross on a Gross trip, net totals
  // ranked by net on a Net trip, and net when both count.
  const stableford = (input.setup?.localCompetitionType as { individual?: unknown } | undefined)?.individual === "Stableford";
  const netBoard = matchScoring(match) !== "Gross" &&match.leaderboard.every((row) => typeof row.netTotal === "string"); // no net totals = gross
  const rows = netBoard ? rankLeaderboard(match.leaderboard, { net: true, stableford }) : match.leaderboard;
  const mine = rows.find((row) => row.golfer.name === me);
  const leaderboard: LeaderboardRow[] = structure.individual ? rows.map((row) => {
    const text = (netBoard ? row.netTotal ?? row.total : row.total) ?? "";
    // Points for Stableford; "WD" / "—" (no score yet) as written, never as even par.
    const label = stableford && row.pointsTotal !== undefined ? String(row.pointsTotal) : isToPar(text) ? undefined : text.trim() || "—";
    return { position: row.position, name: row.golfer.name, toPar: toPar(text), me: row.golfer.name === me, ...(label ? { label } : {}) };
  }) : [];

  let teams: LiveRoundActivity["teams"] = null;
  let myMatch: LiveRoundActivity["match"] = null;
  let result: string | null = null;
  // Alternate shot: the engine has no score of my own for the round, so the hole comes from my match.
  let sharedThru: number | null = null;
  if (structure.team) {
    const paint = teamPaint(input.setup);
    const points = teamPoints(match)?.points ?? [0, 0];
    // A trip won by strokes (Total Strokes, Counting Scores, Best Players): each team's total to par, not points.
    const strokes = match.teamResult && match.teamResult.by !== "points" ? match.teamResult.strokes : null;
    const side = (index: 0 | 1) => ({ name: match.sides[index].name, color: paint[index].base, onDark: paint[index].onDark, points: points[index],
      ...(strokes ? { label: strokes[index] === null ? "—" : formatToPar(strokes[index] as number) } : {}) });
    // My team first.
    const pairing = match.matches.find((m) => (m.round ?? match.round) === round && [m.left, m.right].some((c) => c && normalizeCompetitor(c).golfers.some((g) => g.name === me)));
    const myIndex: 0 | 1 = pairing && pairing.right && normalizeCompetitor(pairing.right).golfers.some((g) => g.name === me) ? 1 : 0;
    teams = myIndex === 0 ? { mine: side(0), other: side(1) } : { mine: side(1), other: side(0) };
    if (pairing) {
      const own = normalizeCompetitor(myIndex === 0 ? pairing.left : pairing.right ?? pairing.left);
      if (scored && !mine?.thru && own.golfers.length > 1) { const holes = thruHoles(own.thru ?? own.golfers[0]?.thru); if (holes > 0) sharedThru = holes; }
      const other = myIndex === 0 ? pairing.right : pairing.left;
      const opponents = other ? normalizeCompetitor(other).golfers.map((g) => g.name) : [];
      // The standing that decides the points (the results engine's rule, tripResults/teamScore.ts decidingMatches): gross
      // on a Gross round, net on a Net or Both round. A real trip's preview comes from the engine (it has `teamResult`),
      // which fills only the standings that count, while its `scoring` field always says "Gross" (savedTripPresentation):
      // so there the net standing, when there is one, is the one. A simulator preview follows its own `scoring`.
      const net = !!match.teamResult || matchScoring(match) !== "Gross";
      const standing = scored ? (net ? pairing.net ?? pairing.gross : pairing.gross) : null;
      const lead = !standing || standing.leader === null ? 0 : (standing.leader === "left") === (myIndex === 0) ? standing.up : -standing.up;
      myMatch = { status: lead === 0 ? "AS" : `${Math.abs(lead)} ${lead > 0 ? "UP" : "DN"}`, opponents };
      if (state === "over" || state === "final") {
        const margin = (pairing.result ?? "").replace(/^AS$/i, "").trim() || `${Math.abs(lead)} UP`;
        result = lead === 0 ? "Halved" : `${lead > 0 ? "W" : "L"} ${margin}`;
      }
    }
  }

  return {
    groupId: input.tripId, groupName: input.tripName || "Golf Trip", round,
    course: input.course ?? courseDisplayName(match.course), playerName: me,
    toPar: scored && sharedThru === null ? toPar(netBoard ? mine?.netToday ?? mine?.today : mine?.today) : 0,
    thru: sharedThru ?? (scored ? thruHoles(mine?.thru) : 0), holes: 18,
    position: mine?.position ?? null, match: myMatch, leaderboard, nextCourse: state === "over" ? input.nextCourse : null,
    teams, state, teeTime: input.teeTime, result, updatedAt: input.updatedAt, ...(sharedThru !== null ? { sharedBall: true } : {}),
  };
}

/** "-4", "−4", "+2", "E": a to-par score. Anything else ("WD", "—", blank) is not. */
function isToPar(text: string): boolean {
  return /^(E|[+\-−]?\d+)$/.test(text.trim());
}

/** "-4" or "−4" (the engine writes a real minus sign) → -4, "+2" → 2, "E" / "—" / blank → 0. */
export function toPar(text: string | undefined): number {
  const cleaned = (text ?? "").trim().replace("−", "-").replace("+", "");
  const value = cleaned === "" ? NaN : Number(cleaned);
  return Number.isFinite(value) ? value : 0;
}

/** "9" or "Thru 9" (the engine's label) → 9, "F" → 18, "—" → 0. */
export function thruHoles(text: string | undefined): number {
  const cleaned = (text ?? "").trim();
  if (cleaned === "F") return 18;
  const value = Number(cleaned.replace(/^thru\s+/i, ""));
  return cleaned !== "" && Number.isFinite(value) ? Math.min(18, Math.max(0, value)) : 0;
}

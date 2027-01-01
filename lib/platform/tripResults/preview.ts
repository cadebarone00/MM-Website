import { pressText } from "../tripPress.ts";
import { normalizeCompetitor, type GolfLeaderboardEntry, type GolfMatchGolfer, type GolfMatchPairing, type GolfMatchPreview, type GolfMatchStanding } from "../golfTripPreviewFixture.ts";
import { toParLabel, type TeamWin } from "../teamWin.ts";
import type { TripResults } from "./index.ts";
import type { MatchResult } from "./types.ts";

type Person = { name: string; avatarUrl: string | null; username: string | null };

const standingOf = (m: MatchResult | undefined): GolfMatchStanding =>
  !m || m.thru === 0 ? null : { leader: m.lead > 0 ? "left" : m.lead < 0 ? "right" : null, up: Math.abs(m.lead), ...(m.press ? { label: pressText(m.press.a, m.press.b) } : {}) };
const thruOf = (holes: number) => holes <= 0 ? "" : holes >= 18 ? "F" : `Thru ${holes}`;

/**
 * The "Projected 12–10" numbers: only on a points trip, only while a match is live (started, no result yet), and only when
 * they differ from the points already won. null otherwise (the screens still reserve the line's space).
 */
export function liveProjected(match: GolfMatchPreview): [number, number] | null {
  const team = match.teamResult;
  if (team?.by !== "points" || !team.projected || !team.won) return null;
  if (team.projected[0] === team.won[0] && team.projected[1] === team.won[1]) return null;
  const live = match.matches.some(m => !m.result && !!m.left && !!normalizeCompetitor(m.left).thru);
  return live ? team.projected : null;
}

/** A strokes trip's team box numbers: each team's total to par, how it's won, and (engine) how many count per team. */
export type TeamStrokesShown = { win: TeamWin; total: [number | null, number | null]; counted?: number | null };

/**
 * Strokes trips (Total Strokes / Counting Strokes / Best Players): the engine's team totals when the board has them, so
 * every screen shows the same numbers (Ruling R10). null = no engine result (the screens fall back to /team-strokes).
 */
export function engineTeamStrokes(match: GolfMatchPreview, win: TeamWin): TeamStrokesShown | null {
  const team = match.teamResult;
  if (!team || team.by === "points" || !team.strokes) return null;
  return { win, total: team.strokes, counted: team.counted };
}

/** The word between the two team totals: "BEST N" (Counting Strokes, Best Players) or "STROKES" (Total Strokes). */
export function teamStrokesLabel(shown: TeamStrokesShown): string {
  if (shown.win.by === "players") return `BEST ${shown.counted ?? shown.win.count}`;
  if (shown.win.by === "counting") return `BEST ${shown.win.count}`;
  return "STROKES";
}

/**
 * The board's match + leaderboard data from the engine's results. Everything else the base preview has (course, sides,
 * skins, round settings, par...) is kept; `matches` (all rounds), `leaderboard`, `teamResult` and `sitOuts` are replaced.
 */
export function tripResultsPreview(base: GolfMatchPreview, results: TripResults, people: Map<string, Person>): GolfMatchPreview {
  const known = new Map<string, GolfMatchGolfer>();
  for (const pairing of base.matches) for (const side of [pairing.left, pairing.right]) {
    if (!side) continue;
    for (const g of "golfers" in side ? side.golfers : [side]) known.set(g.name, g);
  }
  for (const row of base.leaderboard) known.set(row.golfer.name, row.golfer);

  const golferOf = (id: string, thru: string): GolfMatchGolfer => {
    const person = people.get(id);
    const name = person?.name ?? id;
    const before = known.get(name);
    return { name, hcp: before?.hcp ?? 0, thru, score: before?.score ?? "", teeTime: before?.teeTime ?? "", course: before?.course ?? base.course,
      ...(before?.points !== undefined ? { points: before.points } : {}), avatarUrl: person?.avatarUrl ?? before?.avatarUrl ?? null, username: person?.username ?? before?.username ?? null };
  };

  const groups = new Map<string, MatchResult[]>();
  for (const m of results.matches) {
    const key = `${m.round}:${m.index}`;
    groups.set(key, [...(groups.get(key) ?? []), m]);
  }
  const matches: GolfMatchPairing[] = [...groups.values()].map(group => {
    const gross = group.find(m => m.mode === "gross"), net = group.find(m => m.mode === "net");
    const first = group[0], deciding = net ?? gross!;
    const holes = Math.max(...group.map(m => m.thru));
    const thru = thruOf(holes);
    const competitor = (ids: string[]) => ({ ...(ids.length > 1 ? { name: ids.map(id => people.get(id)?.name ?? id).join(" / ") } : {}), golfers: ids.map(id => golferOf(id, thru)), thru });
    return {
      round: first.round, left: competitor(first.a), right: competitor(first.b),
      gross: standingOf(gross), net: standingOf(net),
      ...(deciding.finished ? { result: deciding.text } : {}),
    };
  });

  const leaderboard: GolfLeaderboardEntry[] = results.individual.map(row => {
    const person = people.get(row.id);
    const before = base.leaderboard.find(entry => entry.golfer.name === (person?.name ?? row.id));
    return {
      position: row.position, golfer: golferOf(row.id, row.thru), thru: row.thru,
      // Withdrawn (Step 5c): "WD" as their total (their scores stay on their card).
      total: row.withdrawn ? "WD" : toParLabel(row.gross), netTotal: row.withdrawn ? "WD" : toParLabel(row.net), today: toParLabel(row.todayGross), netToday: toParLabel(row.todayNet),
      ...(row.points !== null ? { pointsTotal: row.points } : {}), ...(row.todayPoints !== null ? { pointsToday: row.todayPoints } : {}),
      holes: before?.holes ?? Array<null>(18).fill(null), ...(before?.putts ? { putts: before.putts } : {}), ...(before?.startHole ? { startHole: before.startHole } : {}), ...(before?.holeDetails ? { holeDetails: before.holeDetails } : {}),
      inContention: row.inContention, current: row.current,
    };
  });
  // In contention first, Not in Contention last (the engine already orders them; keep that order within each group).
  const ordered = [...leaderboard.filter(e => e.inContention), ...leaderboard.filter(e => !e.inContention)];

  // No individual competition (team-only trip): the engine has no board, so keep the base list of players (Home's roster
  // and the Golf tab read every member from it).
  return { ...base, engine: true, matches, leaderboard: results.individual.length ? ordered : base.leaderboard, ...(results.team ? { teamResult: results.team } : {}), sitOuts: results.sitOuts };
}

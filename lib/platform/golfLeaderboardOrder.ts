import type { GolfLeaderboardEntry } from "./golfTripPreviewFixture";

/** Last name for sorting: the last word of the first golfer's name ("Nate Wojciechowski" → "Wojciechowski"). */
export function lastName(name: string): string {
  const first = name.split("&")[0].trim();
  const words = first.split(/\s+/);
  return words[words.length - 1] ?? first;
}

const byLastName = (a: GolfLeaderboardEntry, b: GolfLeaderboardEntry) =>
  lastName(a.golfer.name).localeCompare(lastName(b.golfer.name), "en", { sensitivity: "base", numeric: true })
  || a.golfer.name.localeCompare(b.golfer.name, "en", { sensitivity: "base", numeric: true });

/**
 * The order before the trip's first score goes in (owner 2026-12-30): best chance to win on top (Predict's odds, by
 * player name); ties and anyone without odds by last name A–Z. No odds at all (Predict off) = simply last name A–Z.
 * Once anyone has a score the board is ranked by score (rankLeaderboard).
 */
export function preTripOrder(rows: GolfLeaderboardEntry[], chances: Map<string, number>): GolfLeaderboardEntry[] {
  const chance = (row: GolfLeaderboardEntry) => chances.get(row.golfer.name) ?? -1;
  return [...rows].sort((a, b) => chance(b) - chance(a) || byLastName(a, b));
}

/** A to-par label ("-3", "E", "+2") or points as a number; null when there's no score yet ("—", blank). */
function scoreOf(row: GolfLeaderboardEntry, net: boolean, stableford: boolean, today: boolean): number | null {
  const points = today ? row.pointsToday : row.pointsTotal;
  if (stableford && points !== undefined) return points;
  const label = (today ? (net ? row.netToday : row.today) : (net ? row.netTotal : row.total)).replace(/\s*PTS/i, "").replace("−", "-").trim();
  if (label === "E") return 0;
  if (!/^[+-]?\d+(\.\d+)?$/.test(label)) return null;
  return Number(label);
}

/**
 * Leaderboard order, always: best score first, worst last (lowest to par for stroke play, most points for Stableford),
 * with "T" for ties; ties and anyone without a score yet fall back to last name A–Z, and unscored players go at the
 * bottom with "—" for a place. Before the tournament (nobody has a score) that makes it simply alphabetical by last name.
 * `today`: rank by the day's score instead of the trip total (no competition: just that day's round).
 */
export function rankLeaderboard(rows: GolfLeaderboardEntry[], { net = false, stableford = false, today = false } = {}): GolfLeaderboardEntry[] {
  // Not in Contention rows (inContention === false) never get a place and always go last, in their given order.
  const out = rows.filter((row) => row.inContention === false);
  if (out.length) {
    // DNF rows (imported trips) are ordered by their posted total among themselves; others keep their given order.
    const dnf = rankLeaderboard(out.filter((row) => row.dnf).map((row) => ({ ...row, inContention: true })), { net, stableford, today }).map((row) => ({ ...row, inContention: false, position: "DNF" }));
    return [...rankLeaderboard(rows.filter((row) => row.inContention !== false), { net, stableford, today }), ...dnf, ...out.filter((row) => !row.dnf).map((row) => ({ ...row, position: "" }))];
  }
  const scored = rows.map((row) => ({ row, score: scoreOf(row, net, stableford, today) }));
  const sorted = [...scored].sort((a, b) => {
    if (a.score === null || b.score === null) return a.score === b.score ? byLastName(a.row, b.row) : a.score === null ? 1 : -1;
    return (stableford ? b.score - a.score : a.score - b.score) || byLastName(a.row, b.row);
  });
  return sorted.map(({ row, score }) => {
    if (score === null) return { ...row, position: "—" };
    const place = sorted.findIndex((other) => other.score === score) + 1;
    const tied = sorted.filter((other) => other.score === score).length > 1;
    return { ...row, position: `${tied ? "T" : ""}${place}` };
  });
}

import type { TripRoundScoring } from "../tripScoring.ts";
import { ownStrokes } from "./holes.ts";
import { OWN_BALL_FORMATS, type RoundRules } from "./types.ts";

export interface IndividualRow {
  id: string; position: string; inContention: boolean;
  gross: number | null; net: number | null; points: number | null; // trip totals (to par / Stableford points)
  todayGross: number | null; todayNet: number | null; todayPoints: number | null; thru: string; rounds: number;
  /** Withdrawn (Round Moments Step 5c): bottom of the board, "WD"; every score they entered is kept. */
  withdrawn?: boolean;
}

const counted = (r: RoundRules) => r.inIndividual ?? (r.inCompetition && OWN_BALL_FORMATS.has(r.format));

/** Stableford points for one hole vs par: double bogey or worse 0, bogey 1, par 2, birdie 3, eagle 4, albatross 5. */
function stablefordPoints(strokes: number, par: number): number {
  return Math.max(0, Math.min(5, 2 - (strokes - par)));
}

/** Players who miss a counted round that has groups (they are in none of them). */
export function outOfContention(players: string[], rounds: RoundRules[], scores: Record<number, TripRoundScoring>): Set<string> {
  const out = new Set<string>();
  for (const r of rounds.filter(counted)) {
    const groups = scores[r.round]?.groups ?? [];
    if (groups.length === 0) continue;
    const inRound = new Set(groups.flatMap(g => g.players.map(p => p.profileId)));
    for (const id of players) if (!inRound.has(id)) out.add(id);
  }
  return out;
}

interface Tally { holes: number; gross: number; net: number; points: number }

function tally(rule: RoundRules, scoring: TripRoundScoring | undefined, id: string, strokes: Record<string, number[]> | undefined): Tally {
  const t: Tally = { holes: 0, gross: 0, net: 0, points: 0 };
  if (!scoring) return t;
  const own = ownStrokes(scoring, id, rule.par.length);
  own.forEach((s, i) => {
    if (s === null) return;
    t.holes++;
    t.gross += s - rule.par[i];
    t.net += s - rule.par[i] - (strokes?.[id]?.[i] ?? 0);
    t.points += stablefordPoints(s, rule.par[i]);
  });
  return t;
}

export function individualBoard(input: {
  players: string[]; rounds: RoundRules[]; scores: Record<number, TripRoundScoring>;
  strokes: Record<number, Record<string, number[]>>; kind: "Stroke Play" | "Stableford"; liveRound: number | null;
  withdrawn?: Set<string>;
}): IndividualRow[] {
  const { players, rounds, scores, strokes, kind, liveRound } = input;
  const wd = input.withdrawn ?? new Set<string>();
  const countedRounds = rounds.filter(counted);
  const out = outOfContention(players, rounds, scores);

  const rows = players.map((id): IndividualRow => {
    const total: Tally = { holes: 0, gross: 0, net: 0, points: 0 };
    let roundsPlayed = 0;
    for (const r of countedRounds) {
      const t = tally(r, scores[r.round], id, strokes[r.round]);
      if (t.holes > 0) roundsPlayed++;
      total.holes += t.holes; total.gross += t.gross; total.net += t.net; total.points += t.points;
    }
    const live = countedRounds.find(r => r.round === liveRound);
    const today = live ? tally(live, scores[live.round], id, strokes[live.round]) : null;
    const hasToday = !!today && today.holes > 0;
    const thru = !today || today.holes === 0 ? "" : today.holes >= live!.par.length ? "F" : `Thru ${today.holes}`;
    const any = total.holes > 0;
    return {
      id, position: "", inContention: !out.has(id),
      gross: any ? total.gross : null, net: any ? total.net : null, points: any ? total.points : null,
      todayGross: hasToday ? today!.gross : null, todayNet: hasToday ? today!.net : null, todayPoints: hasToday ? today!.points : null,
      thru, rounds: roundsPlayed,
    };
  });

  for (const r of rows) if (wd.has(r.id)) { r.withdrawn = true; r.position = "WD"; }
  const ranked = rows.filter(r => r.inContention && r.gross !== null && !r.withdrawn);
  const key = (r: IndividualRow) => kind === "Stableford" ? -(r.points ?? 0) : r.gross ?? 0;
  ranked.sort((a, b) => key(a) - key(b));
  ranked.forEach(r => {
    const first = ranked.findIndex(o => key(o) === key(r));
    const tied = ranked.filter(o => key(o) === key(r)).length > 1;
    r.position = `${tied ? "T" : ""}${first + 1}`;
  });
  const noHoles = rows.filter(r => r.inContention && r.gross === null && !r.withdrawn).map(r => { r.position = "—"; return r; });
  const notIn = rows.filter(r => !r.inContention && !r.withdrawn);
  return [...ranked, ...noHoles, ...notIn, ...rows.filter(r => r.withdrawn)];
}

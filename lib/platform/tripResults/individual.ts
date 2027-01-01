import { playerStarted, type TripRoundScoring } from "../tripScoring.ts";
import { ownStrokes } from "./holes.ts";
import { OWN_BALL_FORMATS, type RoundRules } from "./types.ts";

export interface IndividualRow {
  id: string; position: string; inContention: boolean;
  gross: number | null; net: number | null; points: number | null; // trip totals (to par / Stableford points)
  todayGross: number | null; todayNet: number | null; todayPoints: number | null; thru: string; rounds: number;
  /** Withdrawn (Round Moments Step 5c): bottom of the board, "WD"; every score they entered is kept. */
  withdrawn?: boolean;
  /**
   * The player's OWN round, which THRU and TDY are about (owner 2027-01-01). TDY is the round being played, never the
   * calendar day: the latest counted round this player has started (pressed Start, a hole in, or a card submitted).
   * The organizer turning the next round on changes nothing; the row moves on when the PLAYER starts that round.
   * Before they have started any round it is their first one. null = no counted round to show.
   * `holes` = holes with a score; `strokes` / `netStrokes` = the round's score once every hole is in (else null);
   * `teeTime` = "HH:MM" or null when none is set.
   */
  current?: { round: number; holes: number; strokes: number | null; netStrokes: number | null; teeTime: string | null } | null;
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
  // `liveRound` (the trip's round being played) no longer picks the row's round: each player's own round does.
  const { players, rounds, scores, strokes, kind } = input;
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
    // The player's own round (owner 2027-01-01): the latest counted round they have started; before any, their first.
    const begun = (r: RoundRules): boolean => {
      const scoring = scores[r.round];
      if (!scoring) return false;
      const group = scoring.groups.find(g => g.players.some(p => p.profileId === id));
      if (!group) return false;
      return playerStarted(group, id) || !!group.players.find(p => p.profileId === id)?.submittedAt || tally(r, scoring, id, strokes[r.round]).holes > 0;
    };
    const live = [...countedRounds].reverse().find(begun) ?? countedRounds[0];
    const today = live ? tally(live, scores[live.round], id, strokes[live.round]) : null;
    const hasToday = !!today && today.holes > 0;
    const thru = !today || today.holes === 0 ? "" : today.holes >= live!.par.length ? "F" : `Thru ${today.holes}`;
    const any = total.holes > 0;
    const parTotal = live ? live.par.reduce((sum, p) => sum + p, 0) : 0;
    const done = !!today && !!live && today.holes >= live.par.length;
    return {
      id, position: "", inContention: !out.has(id),
      gross: any ? total.gross : null, net: any ? total.net : null, points: any ? total.points : null,
      todayGross: hasToday ? today!.gross : null, todayNet: hasToday ? today!.net : null, todayPoints: hasToday ? today!.points : null,
      thru, rounds: roundsPlayed,
      current: live && today ? { round: live.round, holes: today.holes, strokes: done ? parTotal + today.gross : null, netStrokes: done ? parTotal + today.net : null, teeTime: live.teeTimeOf?.[id] ?? null } : null,
    };
  });

  for (const r of rows) if (wd.has(r.id)) r.withdrawn = true;
  return rankIndividual(rows, { stableford: kind === "Stableford" });
}

/**
 * THE one ranking of the individual board (owner 2026-12-30, results truth): the rows in board order with their place
 * for this view. Gross by default; `net` and `today` pick the column; `stableford` ranks most points first. Ranked rows
 * first ("1", "T2" for a tie), then players still in contention with no score in this view ("—"), then Not in Contention
 * (no place), then withdrawn ("WD"). Ties keep the order given. The rows passed in are not changed.
 */
export function rankIndividual(rows: IndividualRow[], view: { net?: boolean; stableford?: boolean; today?: boolean } = {}): IndividualRow[] {
  const value = (r: IndividualRow): number | null => {
    if (view.stableford) { const p = view.today ? r.todayPoints : r.points; return p === null ? null : -p; }
    return view.today ? (view.net ? r.todayNet : r.todayGross) : (view.net ? r.net : r.gross);
  };
  const all = rows.map(r => ({ ...r, position: "" }));
  const live = all.filter(r => r.inContention && !r.withdrawn);
  const ranked = live.filter(r => value(r) !== null).sort((a, b) => value(a)! - value(b)!);
  ranked.forEach(r => {
    const first = ranked.findIndex(o => value(o) === value(r));
    const tied = ranked.filter(o => value(o) === value(r)).length > 1;
    r.position = `${tied ? "T" : ""}${first + 1}`;
  });
  const noScore = live.filter(r => value(r) === null).map(r => ({ ...r, position: "—" }));
  const notIn = all.filter(r => !r.inContention && !r.withdrawn);
  return [...ranked, ...noScore, ...notIn, ...all.filter(r => r.withdrawn).map(r => ({ ...r, position: "WD" }))];
}

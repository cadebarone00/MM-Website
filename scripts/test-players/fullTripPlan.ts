/**
 * Full-trip rehearsal (project_specs.md "Full-trip rehearsal", owner 2026-12-31): the script of the trip, and the right
 * answers. Everything here is fixed in advance (no dice at run time), so the result of every match is known before a
 * single score is sent. The answers are worked out HERE, the plain way, on purpose without using the app's results
 * code, so the two can be compared.
 *
 * Players are "places" on the trip's roster: place 0 is the organizer (Tester 1), place 11 is Tester 12.
 */
import { REAL_ROUNDS, REAL_SETTINGS } from "./maroonMastersSetup";

export type Format = "Fourball" | "Alternate Shot" | "Singles";
export type PlanMatch = { a: number[]; b: number[] };
export type PlanRound = { round: number; key: string; day: number; format: Format; pars: number[]; courseName: string; matches: PlanMatch[] };

/** Each tester's handicap, by place (a spread from 2 to 28, like the test players), dealt so the two teams are about even. */
export const HANDICAPS = [5, 2, 8, 10, 14, 12, 18, 15, 21, 28, 24, 20];

/** The two teams, as the real trip saved them (places on the roster). Team 0 = Maroon, team 1 = White. */
export const TEAMS = REAL_SETTINGS.submittedTeams as [number[], number[]];

const FORMATS = REAL_SETTINGS.compFormats as Record<string, { format: Format }>;
const rotate = <T,>(list: T[], by: number) => list.map((_, i) => list[(i + by) % list.length]);

/** The pairings: partners and opponents change every round, the way a real trip mixes them. */
function pairings(round: number, format: Format): PlanMatch[] {
  const a = rotate(TEAMS[0], round - 1), b = rotate(TEAMS[1], 2 * (round - 1));
  const per = format === "Singles" ? 1 : 2;
  return Array.from({ length: a.length / per }, (_, m) => ({ a: a.slice(m * per, m * per + per), b: b.slice(m * per, m * per + per) }));
}

/** A player who left the trip: in `round` the organizer chose what happens to their match; after it they are in no pairing. */
export type Withdrawal = { place: number; round: number; match: "forfeit" | "nullify" };

/**
 * The eight rounds: the real trip's formats, courses and pars, with this rehearsal's pairings. After a withdrawal the
 * organizer makes that player's group a 3-some, and the app's rule decides the rest (owner 2026-12-31, "groups decide
 * the matches"): a 3-some has no match in a two-a-side round, and one match plus one extra player in Singles. So the
 * match the withdrawn player would have been in is not played, and the 3-some goes out last.
 */
export function planRounds(withdrawal: Withdrawal | null = null): PlanRound[] {
  return REAL_ROUNDS.map((r, i) => {
    const key = `${Math.floor(i / 2)}-${i % 2}`, format = FORMATS[key].format;
    let matches = pairings(r.round, format);
    if (withdrawal && r.round > withdrawal.round) {
      const at = matches.findIndex((m) => [...m.a, ...m.b].includes(withdrawal.place));
      // Singles go out two matches to a 4-some: the match that shared the withdrawn player's 4-some moves to the end.
      const mate = format === "Singles" ? at ^ 1 : -1;
      matches = [...matches.filter((_, i) => i !== at && i !== mate), ...(mate >= 0 ? [matches[mate]] : [])];
    }
    return { round: r.round, key, day: Math.floor(i / 2), format, pars: r.pars, courseName: r.courseName, matches };
  });
}
export const ROUNDS: PlanRound[] = planRounds();
/** After a withdrawal: the later rounds' group sizes (two 4-somes and a 3-some), by round key. */
export const groupSizesAfter = (withdrawal: Withdrawal | null, rounds: PlanRound[]): Record<string, number[]> =>
  Object.fromEntries(rounds.filter((r) => withdrawal && r.round > withdrawal.round).map((r) => [r.key, [4, 4, 3]]));

/** Tee matches the way Trip Settings saves them: slot key → match number → sides. */
export const teeMatchesFor = (rounds: PlanRound[]) =>
  Object.fromEntries(rounds.map((r) => [r.key, Object.fromEntries(r.matches.map((m, i) => [String(i), { a: m.a, b: m.b }]))]));

// A fixed 0…1 number for (who, round, hole): the same every run, on every computer.
function fixed(who: number, round: number, hole: number): number {
  let x = (who + 1) * 73856093 ^ (round + 7) * 19349663 ^ (hole + 3) * 83492791;
  x = Math.imul(x ^ (x >>> 15), 2246822519); x = Math.imul(x ^ (x >>> 13), 3266489917);
  return ((x ^ (x >>> 16)) >>> 0) / 2 ** 32;
}
const strokesFor = (handicap: number, par: number, luck: number) => Math.max(1, par + Math.max(-1, Math.min(3, Math.floor(handicap / 24 + (luck - 0.5) * 3 + 0.5))));

/** A player's own score on a hole (own-ball rounds). */
export const ownScore = (place: number, round: PlanRound, hole: number) => strokesFor(HANDICAPS[place], round.pars[hole - 1], fixed(place, round.round, hole));
/** A side's one score on a hole (Alternate Shot): the two partners' handicaps averaged, a little worse than their best ball. */
export const sideScore = (side: number[], round: PlanRound, hole: number) =>
  strokesFor(side.reduce((sum, p) => sum + HANDICAPS[p], 0) / side.length + 4, round.pars[hole - 1], fixed(100 + Math.min(...side), round.round, hole));

export const isShared = (round: PlanRound) => round.format === "Alternate Shot";
/** What each player writes down for a hole: their own ball, or their side's ball. */
export function scoreOf(place: number, round: PlanRound, hole: number): number {
  if (!isShared(round)) return ownScore(place, round, hole);
  const match = round.matches.find((m) => m.a.includes(place) || m.b.includes(place));
  return match ? sideScore(match.a.includes(place) ? match.a : match.b, round, hole) : ownScore(place, round, hole);
}
/** Putts that fit the score (always fewer than the strokes). */
export const puttsFor = (strokes: number) => (strokes <= 1 ? 0 : strokes === 2 ? 1 : 2);

// ---- The right answers --------------------------------------------------------------------------------------------

export type MatchAnswer = { round: number; index: number; a: number[]; b: number[]; lead: number; thru: number; points: [number, number]; text: string };

/** Match play, the plain way: lower score wins the hole; the match stops when a side is more holes up than are left. */
export function matchPlay(aHoles: number[], bHoles: number[]): { lead: number; thru: number } {
  let lead = 0, thru = 0;
  for (let h = 0; h < 18; h++) {
    lead += aHoles[h] < bHoles[h] ? 1 : aHoles[h] > bHoles[h] ? -1 : 0;
    thru = h + 1;
    if (Math.abs(lead) > 18 - thru) break;
  }
  return { lead, thru };
}
const resultText = (lead: number, thru: number) => lead === 0 ? "Tied" : thru === 18 ? `${Math.abs(lead)} UP` : `${Math.abs(lead)}&${18 - thru}`;

/** A side's counted score on each hole: its best ball (Fourball), its one ball (Alternate Shot), or the player's (Singles). */
const sideHoles = (side: number[], round: PlanRound) => Array.from({ length: 18 }, (_, h) => Math.min(...side.map((p) => scoreOf(p, round, h + 1))));

/** `round` must come from planRounds(withdrawal), so later rounds are already paired without the player who left. */
export function matchAnswers(round: PlanRound, withdrawal: Withdrawal | null = null): MatchAnswer[] {
  return round.matches.map((m, index) => {
    const base = { round: round.round, index, a: m.a, b: m.b };
    // The round they withdrew in: the organizer's choice decides their match, whatever was on the card.
    if (withdrawal && round.round === withdrawal.round && [...m.a, ...m.b].includes(withdrawal.place)) {
      const onA = m.a.includes(withdrawal.place);
      if (withdrawal.match === "nullify") return { ...base, lead: 0, thru: 0, points: [0, 0] as [number, number], text: "Nullified" };
      return { ...base, lead: onA ? -1 : 1, thru: 0, points: (onA ? [0, 1] : [1, 0]) as [number, number], text: "Forfeit" };
    }
    const { lead, thru } = matchPlay(sideHoles(m.a, round), sideHoles(m.b, round));
    return { ...base, lead, thru, points: (lead > 0 ? [1, 0] : lead < 0 ? [0, 1] : [0.5, 0.5]) as [number, number], text: resultText(lead, thru) };
  });
}

/** Team points after the rounds played so far. */
export function teamPoints(rounds: PlanRound[], withdrawal: Withdrawal | null = null): [number, number] {
  const all = rounds.flatMap((r) => matchAnswers(r, withdrawal));
  return [all.reduce((sum, m) => sum + m.points[0], 0), all.reduce((sum, m) => sum + m.points[1], 0)];
}

/** Each player's total to par over the rounds where everyone plays their own ball (the Individual board, Gross). */
export function individualToPar(rounds: PlanRound[], holesPlayed: (place: number, round: PlanRound) => number = () => 18): number[] {
  return HANDICAPS.map((_, place) => rounds.filter((r) => !isShared(r)).reduce((total, r) => {
    let sum = 0;
    for (let h = 1; h <= holesPlayed(place, r); h++) sum += ownScore(place, r, h) - r.pars[h - 1];
    return total + sum;
  }, 0));
}

/**
 * Skins in one round: a hole's skin goes to the one player with the lowest score; a tie for low = no skin.
 * `out` = players not playing the round (withdrawn): the skins game is among everyone else.
 */
export function skinsWon(round: PlanRound, out: ReadonlySet<number> = new Set()): number[] {
  const won = HANDICAPS.map(() => 0), playing = HANDICAPS.map((_, p) => p).filter((p) => !out.has(p));
  for (let h = 1; h <= 18; h++) {
    const scores = playing.map((p) => scoreOf(p, round, h)), low = Math.min(...scores);
    const best = playing.filter((_, i) => scores[i] === low);
    if (best.length === 1) won[best[0]]++;
  }
  return won;
}

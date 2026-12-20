import { ownBall, pastTripResults, type ImportedTrip, type PastMatch, type PastRound } from "../pastTripModel.ts";
import { courseKey, fixHole, nameKey } from "./fixCard.ts";
import { matchHoles, marginOf, marginFromText } from "./matchHoles.ts";
import type { Fix, Person, RecCard, RecMatch, RecTrip } from "./types.ts";

/** Putts the app never got but the website has (owner 2026-12-20, rule 3): trip start date, round, player → 18 putts. */
const WEBSITE_PUTTS: { start: string; round: number; player: string; putts: number[] }[] = [
  { start: "2026-01-06", round: 3, player: "Jacques Currier", putts: [3, 1, 2, 3, 1, 1, 2, 2, 2, 2, 2, 2, 1, 2, 2, 2, 1, 2] },
];

/** A past trip brought in with Import a Trip. `accounts`: player spot → account id, for spots that have one. */
export function importedRecTrip(id: string, trip: ImportedTrip, accounts: Record<string, string>, fixes: Fix[] = []): RecTrip {
  const person = new Map<string, Person>(trip.players.map((p) => [p.id, accounts[p.id] ?? p.profileId ?? nameKey(p.name)]));
  const nameOf = (spot: string) => trip.players.find((p) => p.id === spot)?.name ?? "Unknown player";
  const keyOf = (spot: string) => person.get(spot) ?? nameKey(nameOf(spot));
  const roundOf = new Map(trip.rounds.map((r) => [r.number, r]));
  const sizeOf = (r: PastRound) => (r.holes === 9 ? 9 : 18) as 9 | 18;

  // Older trips only knew hit or missed and saved every miss as "right": with no "left" anywhere, the side isn't known.
  const sidesKnown = trip.scores.some((s) => s.fairway?.includes("left"));
  const fairway = (f: "left" | "center" | "right" | null) => f && f !== "center" && !sidesKnown ? "miss" as const : f;

  const cards: RecCard[] = [];
  for (const score of trip.scores) {
    const r = roundOf.get(score.round);
    if (!r || !ownBall(r.format) || r.format === "Stableford") continue;
    const size = sizeOf(r), who = nameOf(score.player);
    const pars = Array.from({ length: size }, (_, h) => r.holePars?.[h] ?? null);
    const strokes = Array.from({ length: size }, (_, h) => score.holes?.[h] ?? null);
    const add = (values: (number | null)[]) => values.every((v) => v !== null) ? values.reduce<number>((a, v) => a + v!, 0) : null;
    const leftOut = (why: string) => fixes.push({ trip: id, round: r.number, who, hole: null, rule: "left-out", from: why, to: "" });
    if (strokes.every((s) => s === null)) { leftOut("total only, no hole scores"); continue; }
    if (add(strokes) !== null && add(strokes) !== score.total) { leftOut(`holes add to ${add(strokes)}, card says ${score.total}`); continue; }
    if (r.par !== null && add(pars) !== null && add(pars) !== r.par) { leftOut(`hole pars add to ${add(pars)}, course par is ${r.par}`); continue; }
    const on = r.stats !== false;
    const filled = WEBSITE_PUTTS.find((w) => w.start === trip.startDate && w.round === r.number && nameKey(w.player) === nameKey(who));
    cards.push({ id: `${id}:${r.number}:${keyOf(score.player)}`, trip: id, round: r.number, who: keyOf(score.player), course: r.course, courseKey: courseKey(r.course), size,
      handicap: trip.players.find((p) => p.id === score.player)?.handicap == null ? null : Math.round(trip.players.find((p) => p.id === score.player)!.handicap! * (size === 9 ? 0.5 : 1)),
      holes: strokes.map((s, h) => {
        let putts = on ? score.putts?.[h] ?? null : null;
        if (putts === null && on && filled && s !== null) {
          putts = filled.putts[h];
          fixes.push({ trip: id, round: r.number, who, hole: h + 1, rule: "website-fills-gap", from: "blank", to: String(putts) });
        }
        const green = on ? score.green?.[h] ?? null : null;
        return fixHole({ n: h + 1, par: pars[h], strokes: s, putts, fairway: on ? fairway(score.fairway?.[h] ?? null) : null, green: green === null ? null : green === "center" },
          (fix) => fixes.push({ trip: id, round: r.number, who, ...fix }));
      }) });
  }

  const recMatch = (m: PastMatch, i: number): RecMatch[] => {
    const r = roundOf.get(m.round);
    if (!r) return [];
    const sides: [Person[], Person[]] = [m.sides[0].map(keyOf), m.sides[1].map(keyOf)];
    const forfeit = m.result === "Forfeit", size = sizeOf(r);
    const own = ownBall(r.format);
    const sideScores = forfeit ? null : own
      ? ([0, 1] as const).map((s) => Array.from({ length: size }, (_, h) => bestOf(m.sides[s].map((spot) => trip.scores.find((x) => x.round === r.number && x.player === spot)?.holes?.[h] ?? null))))
      : m.sideHoles ? m.sideHoles.map((row) => row.slice(0, size)) : null;
    const holes = sideScores ? matchHoles(sideScores[0], sideScores[1]) : null;
    // Handicap strokes given (a net match): the raw scores don't say who won, so only the saved result is used.
    const agrees = holes && resultOf(holes) === m.winner;
    const shared = !own && sideScores && holes ? holes.map((_, h) => ({ par: r.holePars?.[h] ?? 0, scores: [sideScores[0][h]!, sideScores[1][h]!] as [number, number] })) : null;
    return [{ id: `${id}:${r.number}:m${i}`, trip: id, round: r.number, format: r.format, sides, winner: m.winner, forfeit,
      holes: agrees ? holes : null, margin: forfeit || m.winner === "halved" ? null : agrees ? marginOf(holes) : marginFromText(m.result),
      shared: shared && shared.every((h) => h.par > 0) ? shared : null }];
  };

  const results = pastTripResults(trip);
  const placed = trip.kind !== "team" && results.players.some((p) => p.place !== null);
  return {
    id, name: trip.name, year: Number(trip.startDate.slice(0, 4)), start: trip.startDate, over: true,
    people: trip.players.map((p) => keyOf(p.id)), sideOf: Object.fromEntries(trip.players.map((p) => [keyOf(p.id), p.team])),
    names: Object.fromEntries(trip.players.map((p) => [keyOf(p.id), p.name])),
    rounds: [...trip.rounds].sort((a, b) => a.number - b.number).map((r) => ({ number: r.number, date: r.date, course: r.course, courseKey: courseKey(r.course), format: r.format, size: sizeOf(r), own: ownBall(r.format) && r.format !== "Stableford" })),
    cards, matches: trip.matches.flatMap(recMatch),
    teams: trip.kind === "individual" || !trip.teamNames ? null : { names: trip.teamNames, totals: results.teamTotals, winner: results.teamWinner, byStrokes: !!results.byStrokes, rounds: results.teamRounds },
    places: placed ? Object.fromEntries(results.players.flatMap((p) => p.place === null ? [] : [[keyOf(p.player), p.place]]))
      : results.champion ? { [keyOf(results.champion)]: 1 } : null,
    grossTitle: trip.method === "Lowest gross total",
  };
}

const bestOf = (scores: (number | null)[]) => { const known = scores.filter((s): s is number => s !== null); return known.length ? Math.min(...known) : null; };
const resultOf = (holes: { won: number }[]) => { const sum = holes.reduce((a, h) => a + h.won, 0); return sum > 0 ? 0 : sum < 0 ? 1 : "halved"; };

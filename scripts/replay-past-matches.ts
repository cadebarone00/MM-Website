/**
 * Replays every past Maroon Masters fourball and singles match with only the trip scores known before it (owner 2026-12-29,
 * project_specs.md "Predict: closer matches, and past points count for Points Earned"). Read only; run after each trip:
 *   node_modules/.bin/tsx scripts/replay-past-matches.ts
 * Prints how the odds compare with the real results, then the PAST_POINTS lines for lib/platform/predictMatchPlay.ts.
 */
import { careerArchiveRecords } from "../lib/data/careerArchive";
import { pastTournaments } from "../lib/data/index";
import { matchRound } from "../lib/data/roundIdentity";
import { matchHoles, matchMove, matchRandom, matchShifts, matchSkill } from "../lib/platform/predictMatchPlay";
import { simulateTrip } from "../lib/platform/predictModel";
import { predictPlayers } from "../lib/platform/predictProfiles";
import type { ProfileHistoryRound } from "../lib/platform/playerRoundsRows";

const SIMS = 3000;
const mean = (l: number[]) => l.reduce((a, b) => a + b, 0) / l.length, pct = (x: number) => `${Math.round(100 * x)}%`;
// The archive has no dates: the rounds of a trip, a day apart, in February.
const dateOf = (year: number, round: number) => `${year}-02-${String(round + 10).padStart(2, "0")}`;

type Card = { player: string; year: number; round: number; par: number[]; strokes: number[] };
const byCard = new Map<string, typeof careerArchiveRecords>();
for (const x of careerArchiveRecords) if (x.score != null) { const key = `${x.year}|${x.round}|${x.player}`; byCard.set(key, [...(byCard.get(key) ?? []), x]); }
const cards: Card[] = [...byCard.values()].filter((h) => h.length === 18).map((h) => {
  const holes = [...h].sort((a, b) => a.hole - b.hole);
  return { player: h[0].player, year: h[0].year, round: Number(h[0].round), par: holes.map((x) => x.par), strokes: holes.map((x) => x.score!) };
});
const asRound = (c: Card) => ({ id: `${c.year}:${c.round}:${c.player}`, source: "legacy", tripId: String(c.year), datePlayed: dateOf(c.year, c.round), tee: null, course: { ref: null, name: "", place: "" }, holesPlayed: 18,
  holes: c.par.map((par, i) => ({ number: i + 1, par, strokes: c.strokes[i], putts: null, fairway: null, green: null })), total: c.strokes.reduce((a, b) => a + b, 0) }) as unknown as ProfileHistoryRound;
/** The lead when the match was decided (5&4 = 5), left side plus. */
function margin(left: number[][], right: number[][]): number {
  let lead = 0;
  for (let h = 0; h < 18; h++) {
    lead += Math.sign(Math.min(...right.map((x) => x[h])) - Math.min(...left.map((x) => x[h])));
    if (Math.abs(lead) > 17 - h) break;
  }
  return lead;
}

const played: { real: number; leads: number[]; left: string[]; right: string[] }[] = [];
for (const trip of pastTournaments.filter((t) => t.year > Math.min(...pastTournaments.map((x) => x.year)))) { // the first trip had nothing before it
  for (const match of trip.matches.filter((m) => m.format === "Fourball" || m.format === "Singles")) {
    const round = matchRound(trip, match), names = [...match.maroonPlayers, ...match.whitePlayers];
    const card = (p: string) => cards.find((c) => c.year === trip.year && c.round === round && c.player === p);
    if (round === null || names.some((p) => !card(p))) continue;
    // Everyone who played the round: the rookie rule goes by the whole group.
    const group = cards.filter((c) => c.year === trip.year && c.round === round).map((c) => c.player);
    const before = (c: Card) => c.year < trip.year || (c.year === trip.year && c.round < round);
    const profiles = predictPlayers(group.map((name) => ({ name, handicapIndex: null, rounds: cards.filter((c) => c.player === name && before(c)).map(asRound) })), Date.parse(`${dateOf(trip.year, round)}T12:00:00Z`), [], String(trip.year));
    const models = names.map((p) => profiles[p].model), moves = matchShifts(models.map((m) => matchSkill(m))).map((x, i) => matchMove(models[i], x)), par = card(names[0])!.par, rand = names.map((_, i) => matchRandom(round, i)), n = match.maroonPlayers.length;
    const leads: number[] = [];
    simulateTrip(models, [{ par, rating: null, slope: null }], SIMS, 11 + round, (_s, _r, holes) => {
      const inMatch = holes.map((x, i) => matchHoles(x, par, moves[i], undefined, rand[i]));
      leads.push(margin(inMatch.slice(0, n), inMatch.slice(n)));
    });
    const real = names.map((p) => card(p)!.strokes);
    played.push({ real: margin(real.slice(0, n), real.slice(n)), leads, left: match.maroonPlayers, right: match.whitePlayers });
  }
}
const half = (lead: number) => (Math.sign(lead) + 1) / 2, share = (test: (x: number) => boolean) => `${pct(mean(played.map((m) => +test(Math.abs(m.real)))))} vs ${pct(mean(played.map((m) => mean(m.leads.map((x) => +test(Math.abs(x)))))))}`;
console.log(`${played.length} matches, real vs odds`);
console.log(`average margin ${mean(played.map((m) => Math.abs(m.real))).toFixed(2)} vs ${mean(played.map((m) => mean(m.leads.map(Math.abs)))).toFixed(2)}; won by 1 or 2 ${share((x) => x === 1 || x === 2)}; by 5 or more ${share((x) => x >= 5)}`);
console.log(`winner error (lower is better, 0.25 = a coin flip with no halves): ${mean(played.map((m) => (mean(m.leads.map(half)) - half(m.real)) ** 2)).toFixed(3)}`);
const points = new Map<string, { won: number; expected: number; matches: number }>();
for (const m of played) for (const [side, sign] of [[m.left, 1], [m.right, -1]] as const) for (const p of side) {
  const x = points.get(p) ?? { won: 0, expected: 0, matches: 0 };
  points.set(p, { won: x.won + half(m.real * sign), expected: x.expected + mean(m.leads.map((l) => half(l * sign))), matches: x.matches + 1 });
}
for (const [p, x] of [...points].sort((a, b) => a[0].localeCompare(b[0]))) console.log(`  "${p}": { won: ${x.won}, expected: ${x.expected.toFixed(1)}, matches: ${x.matches} },`);

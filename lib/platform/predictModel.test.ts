import assert from "node:assert/strict";
import test from "node:test";
import type { ProfileHistoryRound } from "./playerRoundsRows";
import { profileMean, buildPlayerModel, roundWeight, chanceOfLowest, chanceOfMostBirdies, chanceToBreak, forCourse, handicapProfile, headToHead, OUTCOMES, scoreRange, simulateTrip, tiltTo, totalBirdiesLine, type CourseSetup } from "./predictModel";

const PAR = [4, 5, 3, 4, 4, 4, 3, 5, 4, 4, 4, 3, 5, 4, 4, 3, 4, 5];
const COURSE: CourseSetup = { par: PAR, rating: 72, slope: 113 };
const avg = profileMean; // strokes over par per hole, the triple-or-worse tail included

/** Rounds where every hole is par + `over[i % over.length]`. */
function rounds(count: number, over: number[]): ProfileHistoryRound[] {
  return Array.from({ length: count }, (_, n) => {
    const holes = PAR.map((par, i) => ({ number: i + 1, par, strokes: par + over[(i + n) % over.length], putts: null, fairway: null, green: null }));
    return { id: `r${n}`, holesPlayed: 18, holes, total: holes.reduce((a, h) => a + h.strokes, 0) } as unknown as ProfileHistoryRound;
  });
}

test("handicap profiles: a scratch golfer averages near par, a 20 near a bogey a hole; tilting hits its target", () => {
  assert.ok(Math.abs(avg(handicapProfile(0, 4))) < 0.25);
  assert.ok(avg(handicapProfile(20, 4)) > 0.9 && avg(handicapProfile(20, 4)) < 1.4);
  assert.ok(avg(handicapProfile(10, 3)) > avg(handicapProfile(10, 5)), "par 3s play harder than par 5s");
  assert.ok(Math.abs(avg(tiltTo(handicapProfile(10, 4), 0.8)) - 0.8) < 0.001);
});

test("a player's own history counts more as they play more", () => {
  const few = buildPlayerModel("a", "A", rounds(1, [0]), 15);
  const many = buildPlayerModel("a", "A", rounds(20, [0]), 15);
  assert.ok(avg(many.byPar[4]) < avg(few.byPar[4]), "20 rounds of all pars pull a 15-handicap's profile toward par");
  assert.ok(avg(many.byPar[4]) < 0.15);
  assert.equal(buildPlayerModel("b", "B", [], 18).holes, 0, "no rounds = handicap profile only");
});

test("same seed, same odds; a better player is more likely to post the low round; chances add up to 1", () => {
  const good = buildPlayerModel("g", "Good", rounds(15, [0, 0, 0, 1, -1, 0]), 4);
  const mid = buildPlayerModel("m", "Mid", rounds(15, [1, 0, 1, 2, 0, 1]), 14);
  const high = buildPlayerModel("h", "High", rounds(15, [1, 2, 1, 2, 1, 3]), 25);
  const sim = simulateTrip([good, mid, high], [COURSE, COURSE], 4000, 9);
  const again = simulateTrip([good, mid, high], [COURSE, COURSE], 4000, 9);
  const low = chanceOfLowest(sim, 0);
  assert.deepEqual(low, chanceOfLowest(again, 0));
  assert.ok(Math.abs(low.reduce((a, b) => a + b, 0) - 1) < 1e-9);
  assert.ok(low[0] > low[1] && low[1] > low[2]);
  assert.ok(chanceOfLowest(sim, "trip")[0] > low[0] - 0.05, "over two rounds the better player wins at least as often");
  assert.ok(chanceOfMostBirdies(sim, "trip")[0] > 0.5);
  const [a, b, tie] = headToHead(sim, 0, 2, 0);
  assert.ok(Math.abs(a + b + tie - 1) < 1e-9 && a > 0.8);
});

test("break 80, the birdie line and score ranges look like golf", () => {
  const mid = buildPlayerModel("m", "Mid", rounds(15, [1, 0, 1, 2, 0, 1]), 14);
  const sim = simulateTrip([mid], [COURSE], 4000, 3);
  const range = scoreRange(sim, 0, 0);
  assert.ok(range.expected > 80 && range.expected < 92, String(range.expected));
  assert.ok(range.low < range.expected && range.high > range.expected);
  const breaks80 = chanceToBreak(sim, 0, 0, 80);
  assert.ok(breaks80 > 0 && breaks80 < 0.35);
  assert.ok(totalBirdiesLine(sim, 0).line === 0.5, "a golfer who rarely birdies gets the lowest line");
  // A group that makes birdies gets a line near an even split.
  const birdiers = [0, 1, 2].map((i) => buildPlayerModel(`b${i}`, `B${i}`, rounds(15, [0, -1, 0, 1, 0, 0]), 6));
  const line = totalBirdiesLine(simulateTrip(birdiers, [COURSE], 4000, 5), 0);
  assert.ok(line.line > 1 && line.over > 0.3 && line.over < 0.7, JSON.stringify(line));
});

test("a harder course (higher rating / slope) means higher scores", () => {
  const mid = buildPlayerModel("m", "Mid", rounds(10, [1, 0, 1, 2, 0, 1]), 14);
  const hard = forCourse(mid, { par: PAR, rating: 75, slope: 140 });
  assert.ok(avg(hard.byPar[4]) > avg(mid.byPar[4]) + 0.2);
});

test("realism audit (owner 2026-12-03): a handicap-only player matches real scoring averages", () => {
  const par = [4, 5, 3, 4, 4, 4, 3, 5, 4, 4, 4, 3, 5, 4, 4, 3, 4, 5];
  // [index, average score, birdies, doubles or worse] per round on a par 72 rated 72 / 113 (real-golf averages).
  for (const [index, score, birdies, doubles] of [[0, 74.5, 3, 0.8], [10, 84.5, 1.4, 2.8], [20, 94.5, 0.6, 6], [30, 104.5, 0.3, 10]]) {
    const sim = simulateTrip([buildPlayerModel("x", "x", [], index)], [{ par, rating: 72, slope: 113 }], 4000, 5);
    const rounds = sim.results.map((s) => s[0][0]), mean = (f: (r: typeof rounds[number]) => number) => rounds.reduce((a, r) => a + f(r), 0) / rounds.length;
    assert.ok(Math.abs(mean((r) => r.total) - score) < 1, `${index}: score ${mean((r) => r.total)}`);
    assert.ok(Math.abs(mean((r) => r.birdies) - birdies) < 0.5, `${index}: birdies ${mean((r) => r.birdies)}`);
    assert.ok(Math.abs(mean((r) => r.doubles) - doubles) < 0.6, `${index}: doubles ${mean((r) => r.doubles)}`);
    const sd = Math.sqrt(mean((r) => (r.total - mean((x) => x.total)) ** 2));
    assert.ok(sd > 3 + index * 0.08 && sd < 4.2 + index * 0.1, `${index}: swing ±${sd}`); // wider for higher handicaps
  }
});

test("realism audit: past rounds on hard courses aren't counted twice; today's form carries on; the hardest holes play harder", () => {
  const par = [4, 5, 3, 4, 4, 4, 3, 5, 4, 4, 4, 3, 5, 4, 4, 3, 4, 5];
  // 10 rounds of 90 on a course rated 74 / 135 for a 15: that's their normal golf there, so the same course predicts ~90.
  const round = (i: number) => ({ id: `r${i}`, holes: par.map((p, h) => ({ number: h + 1, par: p, strokes: p + (h < 18 ? 1 : 0) })), holesPlayed: 18, total: 90, tee: { name: "Blue", rating: 74, slope: 135 } });
  const history = Array.from({ length: 10 }, (_, i) => round(i)) as unknown as Parameters<typeof buildPlayerModel>[2];
  const model = buildPlayerModel("x", "x", history, 15);
  const there = simulateTrip([model], [{ par, rating: 74, slope: 135 }], 3000, 2).results.map((s) => s[0][0].total);
  const avg = there.reduce((a, b) => a + b, 0) / there.length;
  assert.ok(Math.abs(avg - 90.6) < 1.5, `same course, same golf: ${avg}`);
  // A bad front 9: the back 9 runs worse than a fresh start would.
  const fresh = buildPlayerModel("y", "y", [], 10);
  const front = par.map((p, h) => h < 9 ? p + (h < 6 ? 1 : 2) : null); // +12 through 9 for a 10
  const back = (holes: (number | null)[] | undefined) => simulateTrip([fresh], [{ par, rating: null, slope: null }], 3000, 3, undefined, { holes: holes ? [[holes]] : undefined })
    .results.map((s) => s[0][0].total - s[0][0].front).reduce((a, b) => a + b, 0) / 3000;
  assert.ok(back(front) > back(undefined) + 0.3, `bad front 9 → worse back 9: ${back(front)} vs ${back(undefined)}`);
  // Stroke index: hole 1 (par 4) the hardest, hole 17 (par 4) the 17th — hole 1 averages more.
  const si = par.map((_, h) => h + 1);
  let hard = 0, easy = 0;
  simulateTrip([fresh], [{ par, rating: null, slope: null, strokeIndex: si }], 3000, 4, (_s, _r, holes) => { hard += holes[0][0]; easy += holes[0][16]; });
  assert.ok(hard / 3000 > easy / 3000 + 0.2, `hardest hole plays harder: ${hard / 3000} vs ${easy / 3000}`);
});

test("newer rounds count more (owner 2026-12-15): weight halves each year; old bad rounds fade behind new good ones", () => {
  const now = Date.parse("2026-12-15T12:00:00Z");
  assert.equal(roundWeight("2026-12-15", now), 1);
  assert.ok(Math.abs(roundWeight("2025-12-15", now) - 0.5) < 0.01, "1 year = half");
  assert.ok(Math.abs(roundWeight("2022-12-15", now) - 0.0625) < 0.01, "4 years ≈ 0.06");
  assert.equal(roundWeight(undefined, now), 1, "no date counts fully");
  const dated = (list: ProfileHistoryRound[], date: string) => list.map((r, i) => ({ ...r, id: `${date}-${i}`, datePlayed: date }));
  const oldBad = dated(rounds(10, [2, 2, 1, 2, 3, 2]), "2022-06-01"), newGood = dated(rounds(10, [0, 0, 1, 0, -1, 0]), "2026-12-01");
  const weighted = buildPlayerModel("w", "W", [...oldBad, ...newGood], 10, now);
  const flat = buildPlayerModel("f", "F", [...oldBad, ...newGood].map((r) => ({ ...r, datePlayed: undefined as unknown as string })), 10, now);
  assert.ok(avg(weighted.byPar[4]) < avg(flat.byPar[4]) - 0.2, "plays closer to the recent rounds");
  // Undated rounds: exactly as before (every round counts fully).
  assert.deepEqual(buildPlayerModel("u", "U", rounds(6, [1, 0, 2]), 12, now), buildPlayerModel("u", "U", rounds(6, [1, 0, 2]), 12));
});

test("blow-up risk is per player: a player with frequent big rounds gets a higher chance", () => {
  const round = (day: number, extra: number) => ({ datePlayed: `2026-0${1 + (day % 9)}-1${day % 9}`, holesPlayed: 18, total: 0, tee: null,
    holes: Array.from({ length: 18 }, (_, h) => ({ par: 4, strokes: 5 + (h < extra ? 1 : 0) })) });
  const fix = (r: ReturnType<typeof round>) => ({ ...r, total: r.holes.reduce((a, h) => a + h.strokes, 0) });
  const steady = Array.from({ length: 16 }, (_, i) => fix(round(i, i % 3)));
  const wild = Array.from({ length: 16 }, (_, i) => fix(round(i, i % 4 === 0 ? 12 : i % 3)));
  const asOf = Date.parse("2026-12-15");
  const a = buildPlayerModel("a", "A", steady as never, 18, asOf), b = buildPlayerModel("b", "B", wild as never, 18, asOf);
  assert.ok((b.blowUpChance ?? 0) > (a.blowUpChance ?? 0), `${b.blowUpChance} > ${a.blowUpChance}`);
  assert.ok((a.blowUpChance ?? 1) <= 0.08);
});

test("a round's own course profile changes that round's scores only (owner 2026-12-17)", async () => {
  const { buildPlayerModel, simulateTrip } = await import("./predictModel");
  const par = Array.from({ length: 18 }, () => 4);
  const round = (course: string, over: number) => ({ id: course + over, datePlayed: "2026-12-01", source: "app", holesPlayed: 18, total: 72 + 18 * over, tee: null,
    course: { ref: null, name: course, place: "" }, holes: par.map((p, h) => ({ number: h + 1, par: p, strokes: p + over })) }) as never;
  const history = [round("X", 2), round("X", 2), round("Y", 0), round("Y", 0), round("Y", 0), round("Y", 0)];
  const asOf = Date.parse("2026-12-02T12:00:00Z");
  const main = buildPlayerModel("a", "a", history, 10, asOf);
  const model = { ...main, atRound: [buildPlayerModel("a", "a", history, 10, asOf, { course: { ref: null, name: "X" } }), null] };
  const course = { par, rating: null, slope: null };
  const sim = simulateTrip([model], [course, course], 2000, 5);
  const avg = (r: number) => sim.results.reduce((a, s) => a + s[0][r].total, 0) / sim.sims;
  assert.ok(avg(0) > avg(1) + 1, `harder at X (${avg(0).toFixed(1)}) than an unplayed course (${avg(1).toFixed(1)})`);
});

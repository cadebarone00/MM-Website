import assert from "node:assert/strict";
import test from "node:test";
import { courseInsights, playerStats, standoutPlays, tripStatBoards, type TripRound } from "./tripInsights";

const PAR = [4, 5, 3, 4, 4, 4, 3, 5, 4, 4, 4, 3, 5, 4, 4, 3, 4, 5];
function round(profileId: string, course: string, over: number[], extra: Partial<TripRound["holes"][number]> = {}): TripRound {
  const holes = PAR.map((par, i) => ({ number: i + 1, par, strokes: par + (over[i] ?? 0), putts: 2, fairway: par === 3 ? null : "center" as const, green: "center" as const, ...extra }));
  return { profileId, course: { ref: null, name: course, place: "" }, holes, total: holes.reduce((a, h) => a + h.strokes, 0), holesPlayed: 18 };
}
const name = (id: string) => id.toUpperCase();

test("course view: courses ranked hardest first; hardest / easiest / most birdied hole; 3-hole stretches", () => {
  const hard = Array(18).fill(1); hard[16] = 3;
  const rounds = [round("a", "Easy CC", [-1, 0, 0]), round("b", "Easy CC", [-1, 0, 0]), round("a", "Hard GC", hard), round("b", "Hard GC", hard)];
  const c = courseInsights(rounds, name);
  assert.deepEqual(c.courses.map((x) => x.course), ["Hard GC", "Easy CC"]);
  assert.deepEqual([c.hardestHole?.course, c.hardestHole?.hole], ["Hard GC", 17]);
  assert.deepEqual([c.mostBirdied?.course, c.mostBirdied?.hole, c.mostBirdied?.birdies], ["Easy CC", 1, 2]);
  assert.deepEqual([c.hardestStretch?.from, c.hardestStretch?.to], [15, 17]);
  assert.equal(c.easiestStretch?.course, "Easy CC");
  assert.equal(c.bestRound?.toPar, -1);
});

test("individual view: bounce back, fall off, par types and putts rank best first", () => {
  // A: bogey then birdie three times (bounce back 100%); B: birdie then bogey three times (fall off 100%).
  const a = round("a", "X", [1, -1, 1, -1, 1, -1]), b = round("b", "X", [-1, 1, -1, 1, -1, 1], { putts: 3 });
  const stats = playerStats([a, b], name);
  const get = (id: string) => stats.find((s) => s.id === id)!;
  assert.deepEqual(get("bounceBack").ranking[0], { name: "A", value: 100 });
  assert.deepEqual(get("fallOff").ranking.at(-1), { name: "B", value: 100 });
  assert.equal(get("putts").ranking[0].name, "A");
  assert.ok(get("par4").ranking.length === 2);
});

test("not enough chances: a stat with too few holes is left out rather than showing 100% from one hole", () => {
  const stats = playerStats([round("a", "X", [1, -1])], name);
  assert.equal(stats.find((s) => s.id === "bounceBack"), undefined);
});

test("tap a Course tile (owner 2026-12-17): everyone's play of that hole / stretch, best first; best round knows its round", () => {
  const rounds = [round("a", "Easy CC", [0, 1, -1]), round("b", "Easy CC", [-1, 0, 2]), round("c", "Other GC", [])];
  assert.deepEqual(standoutPlays(rounds, name, "Easy CC", 1), [{ name: "B", strokes: [3], toPar: -1 }, { name: "A", strokes: [4], toPar: 0 }]);
  assert.deepEqual(standoutPlays(rounds, name, "Easy CC", 1, 3), [{ name: "A", strokes: [4, 6, 2], toPar: 0 }, { name: "B", strokes: [3, 5, 5], toPar: 1 }]);
  const c = courseInsights(rounds, name);
  assert.equal(rounds[c.bestRound!.index].profileId, "a");
  assert.equal(rounds[c.worstRound!.index].profileId, "b");
});

// Live trip Stats (owner 2027-01-02): full leaderboards.
test("every hole is listed hardest first with plays", () => {
  const c = courseInsights([round("a", "X", [1]), round("b", "X", [0, 1])], name);
  assert.equal(c.holes.length, 18);
  assert.ok(c.holes[0].avgToPar >= c.holes[17].avgToPar);
  assert.equal(c.holes[0].plays, 2);
  assert.ok(c.stretches.length > 0 && c.stretches[0].avgToPar >= c.stretches.at(-1)!.avgToPar);
});

test("pars total ranks everyone most to fewest", () => {
  const boards = tripStatBoards([round("a", "X", []), round("b", "X", [1, 1])], name);
  const pars = boards.find((s) => s.id === "parsTotal")!;
  assert.equal(pars.group, "Totals");
  assert.deepEqual(pars.ranking, [{ profileId: "a", name: "A", value: 18, live: false }, { profileId: "b", name: "B", value: 16, live: false }]);
});

test("a live round marks its player live", () => {
  const ben = { ...round("b", "X", []), live: true as const };
  const pars = tripStatBoards([round("a", "X", []), ben], name).find((s) => s.id === "parsTotal")!;
  assert.equal(pars.ranking.find((r) => r.profileId === "b")!.live, true);
  assert.equal(pars.ranking.find((r) => r.profileId === "a")!.live, false);
});

test("zero counts stay on the board", () => {
  const eagles = tripStatBoards([round("a", "X", []), round("b", "X", [])], name).find((s) => s.id === "eaglesTotal")!;
  assert.deepEqual(eagles.ranking.map((r) => r.value), [0, 0]);
});

test("rounds board lists every full 18 best first", () => {
  const c = courseInsights([round("a", "X", [2]), round("b", "X", [-1]), round("c", "X", [1])], name);
  assert.deepEqual(c.rounds.map((r) => r.toPar), [-1, 1, 2]);
  assert.equal(c.rounds[0].live, false);
});

test("every group has its stats, in order", () => {
  const boards = tripStatBoards([round("a", "X", [-1, 0, 1], { putts: 1 })], name);
  assert.deepEqual([...new Set(boards.map((b) => b.group))], ["Totals", "Streaks", "One Round", "Rates"]);
  assert.equal(boards.find((b) => b.id === "low18")!.ranking[0].value, 72);
  assert.equal(boards.find((b) => b.id === "onePuttStreak")!.ranking[0].value, 18);
});

// Final review fixes (2027-01-02).
const only = (r: TripRound, keep: number[]): TripRound => ({ ...r, holes: r.holes.filter((h) => keep.includes(h.number)) });
test("a skipped hole ends a streak", () => {
  const r = only(round("a", "X", [-1, -1, -1, -1, -1]), [1, 2, 4, 5]);
  assert.equal(tripStatBoards([r], name).find((b) => b.id === "birdieStreak")!.ranking[0].value, 2);
});
test("streaks follow play order on a shotgun start", () => {
  const over = Array(18).fill(0); over[17] = -1; over[0] = -1; over[1] = -1;
  const r = { ...round("a", "X", over), startHole: 10 };
  assert.equal(tripStatBoards([r], name).find((b) => b.id === "birdieStreak")!.ranking[0].value, 3);
});
test("a round with no pars is left out of courses and rounds", () => {
  const r = round("a", "X", []);
  const noPars = { ...r, holes: r.holes.map((h) => ({ ...h, par: 0 })) };
  const c = courseInsights([noPars], name);
  assert.deepEqual([c.courses.length, c.rounds.length, c.worstRound], [0, 0, null]);
});
test("a round with no course name still lists its holes", () => {
  assert.equal(courseInsights([round("a", "", [])], name).holes.length, 18);
});

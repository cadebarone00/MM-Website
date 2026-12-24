import { test } from "node:test";
import assert from "node:assert/strict";
import { dueAlerts, onPaceFor, type AlertHole, type Baseline } from "./roundAlerts.ts";

/** A par-72 card (all par 4s) with these strokes on holes 1, 2, … (the rest unplayed). */
const card = (strokes: number[], pars: (number | null)[] = Array(18).fill(4)): AlertHole[] =>
  pars.map((par, i) => ({ hole: i + 1, par, strokes: strokes[i] ?? null }));
/** n holes at par, then these. */
const pars = (n: number, then: number[] = []) => [...Array(n).fill(4), ...then];
const base = (over: Partial<Baseline> = {}): Baseline => ({ averageToPar: 7, scoringAverage: 79, best: 71, eighteens: 12, ...over });
const run = (strokes: number[], sent = new Set<string>(), over: Partial<Parameters<typeof dueAlerts>[0]> = {}) =>
  dueAlerts({ name: "Cam", holes: card(strokes), newest: strokes.length, baseline: base(), sent, strugglingOff: false, ...over });
const events = (alerts: { event: string }[]) => alerts.map((a) => a.event);
/** Play hole by hole, claiming what's due (like the server), and return each hole's events. */
function play(strokes: number[], from: number, baseline = base(), sent = new Set<string>()) {
  const out: Record<number, string[]> = {};
  for (let n = from; n <= strokes.length; n++) {
    const due = dueAlerts({ name: "Cam", holes: card(strokes.slice(0, n)), newest: n, baseline, sent, strugglingOff: false });
    due.forEach((a) => sent.add(a.event));
    out[n] = events(due);
  }
  return out;
}

// −5 thru 7 = five birdies and two pars.
const minus5thru7 = [3, 3, 3, 3, 3, 4, 4];

test("pace: the owner's par 72 example", () => {
  assert.equal(onPaceFor(card(minus5thru7)), 59);
  assert.equal(onPaceFor(card([...minus5thru7, 4])), 61);
  assert.equal(onPaceFor(card([...minus5thru7, 4, 3, 3, 3])), 59);
  assert.equal(onPaceFor(card([3, 3, 3, 3, 3])), null); // under 6 holes
  assert.equal(onPaceFor(card(minus5thru7, [...Array(17).fill(4), null])), null); // a par missing
  assert.equal(onPaceFor(card(minus5thru7, Array(9).fill(4))), null); // 9-hole card
});

test("59 Watch, holes 6 to 13: one start, then quiet even if they drop off and come back", () => {
  const holes = play([...minus5thru7, 4, 3, 3, 3], 7);
  assert.ok(holes[7].includes("w59:start"));
  assert.ok(!holes[8].some((e) => e.startsWith("w59")));
  assert.ok(!holes[11].some((e) => e.startsWith("w59")));
});

test("59 Watch, last five holes: updates, a late start, a close call, then done", () => {
  // −9 thru 13 (on watch since early), birdie 14 → update at 14.
  const early = [3, 3, 3, 3, 3, 3, 3, 3, 3, 4, 4, 4, 4];
  const sent = new Set(["w59:start"]);
  assert.ok(events(run([...early, 3], sent)).includes("w59:h14"));
  // First on watch at 15 → the start alert. −9 thru 14 is on pace for 60; an eagle on 15 makes it 59.
  const late = [3, 3, 3, 3, 3, 3, 3, 3, 3, 4, 4, 4, 4, 4];
  assert.equal(onPaceFor(card(late)), 60);
  assert.ok(events(run([...late, 2])).includes("w59:start"));
  // On at 16, bogey 17 → close call; on again at 18 → nothing.
  const on16 = [3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 4, 4, 4, 4];
  assert.ok(onPaceFor(card(on16))! <= 59);
  const closed = run([...on16, 5], new Set(["w59:start"]));
  assert.ok(events(closed).includes("w59:close"));
  assert.ok(!events(run([...on16, 5, 2], new Set(["w59:start", "w59:close"]))).some((e) => e.startsWith("w59")));
});

test("dropping off before 14 sends no close call", () => {
  const due = run([...minus5thru7, 4], new Set(["w59:start"]));
  assert.ok(!events(due).includes("w59:close"));
});

test("PR Watch: needs 5 rounds; 59 wins when both are on", () => {
  // Best 71. −2 thru 10 → pace 70 < 71.
  const pr = [3, 3, 4, 4, 4, 4, 4, 4, 4, 4];
  assert.equal(onPaceFor(card(pr)), 68);
  assert.ok(events(run(pr)).includes("pr:start"));
  assert.ok(!events(run(pr, new Set(), { baseline: base({ eighteens: 4 }) })).includes("pr:start"));
  const both = run(minus5thru7);
  assert.ok(events(both).includes("w59:start"));
  assert.ok(!events(both).includes("pr:start"));
});

test("big plays: birdie streaks, eagles, aces and albatrosses", () => {
  // Streaks start at 3 in a row (owner 2026-12-24: same as the trip Highlights), one alert per extra birdie.
  assert.deepEqual(run(pars(5, [3, 3])).filter((a) => a.kind === "birdieStreak"), []);
  assert.deepEqual(run(pars(5, [3, 3, 3])).filter((a) => a.kind === "birdieStreak").map((a) => [a.event, a.values.Streak]), [["birdies:8", "3"]]);
  assert.deepEqual(run(pars(5, [3, 3, 3, 3])).filter((a) => a.kind === "birdieStreak").map((a) => a.values.Streak), ["4"]);
  const par5 = card(pars(11, [3]), [...Array(11).fill(4), 5, ...Array(6).fill(4)]);
  assert.deepEqual(events(dueAlerts({ name: "Cam", holes: par5, newest: 12, baseline: base(), sent: new Set(), strugglingOff: false }).filter((a) => a.kind === "eagle")), ["eagle:12"]);
  assert.equal(run(pars(7, [1])).find((a) => a.kind === "holeInOne")?.event, "ace:8");
  // An albatross is its own kind (its own Highlights wording); a 1 is always a hole in one.
  assert.equal(run(pars(7, [1])).find((a) => a.event === "ace:8")?.kind, "holeInOne");
  const albatross = card(pars(11, [2]), [...Array(11).fill(4), 5, ...Array(6).fill(4)]);
  assert.ok(dueAlerts({ name: "Cam", holes: albatross, newest: 12, baseline: base(), sent: new Set(), strugglingOff: false }).some((a) => a.kind === "albatross"));
});

test("the turn: 38 (+2) style, followers only", () => {
  const turn = run(pars(7, [5, 5]), new Set(["struggling", "hot"]));
  const alert = turn.find((a) => a.kind === "turn");
  assert.equal(alert?.values.Score, "38 (+2)");
  assert.equal(alert?.audience, "followers");
});

test("hot and struggling: against their average, once each, never struggling late or when switched off", () => {
  // Scoring average +7 to par. +6 thru 7 → struggling.
  const rough = [5, 5, 5, 5, 5, 5, 4];
  assert.ok(events(run(rough)).includes("struggling"));
  assert.ok(!events(run(rough, new Set(["struggling"]))).includes("struggling"));
  assert.ok(!events(run(rough, new Set(), { strugglingOff: true })).includes("struggling"));
  assert.ok(!events(run(rough, new Set(), { baseline: base({ eighteens: 4 }) })).includes("struggling"));
  const lateRough = [...Array(15).fill(5), 5];
  assert.ok(!events(run(lateRough)).includes("struggling"));
  // −1 thru 10 → hot (best set low so PR Watch stays out of it).
  assert.ok(events(run([3, 4, 4, 4, 4, 4, 4, 4, 4, 4], new Set(["turn"]), { baseline: base({ best: 60 }) })).includes("hot"));
  // Owner 2026-12-24 (no doubles): not while a PR Watch is on.
  assert.ok(!events(run([3, 4, 4, 4, 4, 4, 4, 4, 4, 4], new Set(["turn", "pr:start"]), { baseline: base({ best: 60 }) })).includes("hot"));
});

test("a batch save only looks at the newest hole", () => {
  // Birdies on 3 and 4 were saved earlier in the same batch as holes 5 to 9.
  const due = run([4, 4, 3, 3, 4, 4, 4, 4, 4]);
  assert.ok(!due.some((a) => a.kind === "birdieStreak"));
});

test("unknown pars or a 9-hole card: no pace alerts", () => {
  const nine = dueAlerts({ name: "Cam", holes: card(minus5thru7, Array(9).fill(4)), newest: 7, baseline: base(), sent: new Set(), strugglingOff: false });
  assert.ok(!nine.some((a) => a.event.startsWith("w59") || a.event === "turn" || a.event === "hot"));
});

test("watches go to everyone, the rest to followers", () => {
  const due = run([...minus5thru7.slice(0, 6), 3]);
  assert.equal(due.find((a) => a.event === "w59:start")?.audience, "everyone");
  assert.ok(due.filter((a) => !a.event.startsWith("w59")).every((a) => a.audience === "followers"));
});

test("shotgun start on 10: big plays on holes 1-9 count, streaks run in the order played", () => {
  // Played 10-18 at par, then birdies on 1 and 2 (holes 1, 2 are the 10th and 11th played).
  const strokes: (number | null)[] = Array(18).fill(null);
  for (let h = 10; h <= 18; h++) strokes[h - 1] = 4;
  strokes[17] = 3; strokes[0] = 3; strokes[1] = 3; // birdie 18, 1, 2 → three straight across the wrap
  const holes = card(strokes as number[]);
  const due = dueAlerts({ name: "Cam", holes, newest: 2, baseline: base(), sent: new Set(), strugglingOff: false });
  assert.equal(due.find((a) => a.kind === "birdieStreak")?.values.Streak, "3");
  strokes[2] = 1; // ace on 3 (a par 4 here)
  assert.ok(dueAlerts({ name: "Cam", holes: card(strokes as number[]), newest: 3, baseline: base(), sent: new Set(), strugglingOff: false }).some((a) => a.kind === "holeInOne"));
});

test("the turn waits for a quiet hole and still uses the first nine played", () => {
  // Hole 9 brings a birdie streak, so the turn waits; hole 10 is quiet → the turn at the nine's score.
  const nine = [4, 4, 4, 4, 4, 4, 4, 3, 3];
  const sent = new Set<string>();
  run(nine, sent).forEach((a) => sent.add(a.event));
  assert.ok(!sent.has("turn"));
  const turn = run([...nine, 4], sent).find((a) => a.kind === "turn");
  assert.equal(turn?.values.Score, "34 (−2)");
});

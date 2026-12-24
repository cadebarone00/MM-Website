import { test } from "node:test";
import assert from "node:assert/strict";
import type { TripRoundScoring } from "../../platform/tripScoring.ts";
import { detectTripMoments } from "./tripMoments.ts";
import { buildScoring, PARS_72, type FixturePlayer } from "./scoringFixture.ts";

const ids = ["a", "b", "c", "d", "e", "f"];
const players = (n: number): FixturePlayer[] => ids.slice(0, n).map((id, i, all) => ({ id, name: id.toUpperCase(), attester: all[(i + 1) % all.length] }));
const names = new Map(ids.map((id) => [id, id.toUpperCase()]));
/** Strokes to par per hole (0 = par); holes past `through` not played. */
const card = (toPar: number[], through = toPar.length) => PARS_72.map((p, i) => (i < through ? p + (toPar[i] ?? 0) : null));
const even = (n = 18) => Array(n).fill(0);
const run = (rounds: { n: number; scoring: TripRoundScoring; pars?: number[] | null }[], finalRound = 3) =>
  detectTripMoments({ tripId: "t", rounds: rounds.map((r) => ({ roundNumber: r.n, scoring: r.scoring, pars: r.pars === undefined ? PARS_72 : r.pars })), finalRound, names });
const what = (moments: ReturnType<typeof run>) => moments.map((m) => `${m.ruleId}:${m.values.Player ?? "-"}@${m.hole}`);
/** Split one fixture group into groups of `size` (group 1, 2, …). */
function grouped(scoring: TripRoundScoring, size: number): TripRoundScoring {
  const all = scoring.groups[0].players;
  const groups = Array.from({ length: Math.ceil(all.length / size) }, (_, g) => ({ id: `group-${g + 1}`, groupNumber: g + 1, lockedAt: null, players: all.slice(g * size, g * size + size) }));
  return { ...scoring, groups };
}

test("bad runs and good runs: 4 bogeys, 9 pars, bounce-back birdie, a birdie streak that ends", () => {
  const scoring = buildScoring(players(3), {
    a: card([1, 1, 2, 1, 0]),
    b: card(even(9)),
    c: card([2, -1, -1, -1, 0]),
  }, { roundNumber: 1 });
  const r = what(run([{ n: 1, scoring }]));
  assert.ok(r.includes("HL-005:A@4"), r.join());
  assert.ok(r.includes("HL-006:B@9"), r.join());
  assert.ok(r.includes("HL-010:C@2"), r.join());
  assert.ok(r.includes("HL-048:C@5"), "streak of 3 ends on the par");
  const bounce = run([{ n: 1, scoring }]).find((m) => m.ruleId === "HL-010");
  assert.equal(bounce?.values.Score, "double bogey");
});

test("bogey-free: a nine, a whole round, and 18 pars counts for both", () => {
  const scoring = buildScoring(players(3), {
    a: card([...even(9), 1, ...even(8)]),
    b: card([-1, ...even(17)]),
    c: card(even(18)),
  }, { roundNumber: 1 });
  const r = what(run([{ n: 1, scoring }]));
  assert.ok(r.includes("HL-007:A@9") && !r.includes("HL-008:A@18"), r.join());
  assert.ok(r.includes("HL-008:B@18") && !r.some((x) => x.startsWith("HL-007:B")), "a clean round, not two nines");
  assert.ok(r.includes("HL-008:C@18") && r.includes("HL-051:C@18"), r.join());
});

test("firsts and milestones: trip starts, first birdie and eagle, final round, final group, trip finished", () => {
  const r1 = buildScoring(players(2), { a: card([0, -1, -2]), b: card([0, 0, 0]) }, { roundNumber: 1, roundId: "r1" });
  const r3base = buildScoring(players(4), { a: card(even(18)), b: card(even(18)), c: card(even(17)), d: card(even(17)) }, { roundNumber: 3, roundId: "r3" });
  const shift = (t: string) => new Date(Date.parse(t) + 86_400_000).toISOString();
  const r3 = grouped({ ...r3base, entries: r3base.entries.map((e) => ({ ...e, clientUpdatedAt: shift(e.clientUpdatedAt) })) }, 2);
  const m = run([{ n: 1, scoring: r1 }, { n: 3, scoring: r3 }]);
  const r = what(m);
  assert.equal(m[0].ruleId, "HL-040", r.join());
  assert.ok(r.includes("HL-046:A@2") && r.includes("HL-047:A@3"), r.join());
  assert.ok(r.includes("HL-043:-@0"), "final round begins");
  assert.ok(r.includes("HL-044:-@18"), "group 2 has all played hole 17");
  assert.ok(!r.includes("HL-045:-@0"), "no cards submitted yet");
  const submitted = { ...r3, groups: r3.groups.map((g) => ({ ...g, players: g.players.map((p, i) => ({ ...p, submittedAt: `2030-01-0${2 + i}T00:00:00.000Z` })) })) };
  const done = what(run([{ n: 1, scoring: r1 }, { n: 3, scoring: submitted }]));
  assert.ok(done.includes("HL-045:-@0") && done.includes("HL-041:A@0"), done.join());
});

test("shared birdies: 3 in one group, or 3 across groups; most birdies when the round is done", () => {
  const same = grouped(buildScoring(players(4), { a: card([-1]), b: card([-1]), c: card([-1]), d: card([0]) }, { roundNumber: 1 }), 4);
  const s = run([{ n: 1, scoring: same }]).find((x) => x.ruleId === "HL-049");
  assert.equal(s?.values["Player 3"], "C");
  const apart = grouped(buildScoring(players(4), { a: card([-1]), b: card([0]), c: card([-1]), d: card([-1]) }, { roundNumber: 1 }), 2);
  const a = run([{ n: 1, scoring: apart }]);
  assert.ok(a.some((x) => x.ruleId === "HL-053") && !a.some((x) => x.ruleId === "HL-049"), what(a).join());
  const full = buildScoring(players(2), { a: card([-1, 0, -1, ...even(15)]), b: card([-1, ...even(17)]) }, { roundNumber: 1 });
  const most = run([{ n: 1, scoring: full }]).find((x) => x.ruleId === "HL-052");
  assert.equal(most?.values.Player, "A");
  assert.equal(most?.values.Count, "2");
});

test("no pars: only milestones, no score-to-par moments", () => {
  const scoring = buildScoring(players(2), { a: card([-1, -1, -1]), b: card([0]) }, { roundNumber: 1 });
  assert.deepEqual(what(run([{ n: 1, scoring, pars: null }])), ["HL-040:-@0"]);
});

test("end to end with the built-in sheet: first birdie of the trip becomes a real notification", async () => {
  const { runShadow } = await import("./shadow.ts");
  const { BUILT_IN_HIGHLIGHTS } = await import("../builtIn.ts");
  const { competitionProfile, setupFor } = await import("../engine/competition.ts");
  const scoring = buildScoring(players(3), { a: card([-1]), b: card([0]), c: card([0]) }, { roundNumber: 1 });
  const report = runShadow({
    detection: { tripId: "t", scoring: buildScoring([], {}), pars: null, course: null, trip: { tripId: "t", rounds: [{ roundNumber: 1, scoring, pars: PARS_72 }], finalRound: 2, names } },
    config: BUILT_IN_HIGHLIGHTS!, configVersion: null, competition: competitionProfile(setupFor("individual-only", false)),
    members: ["a", "b", "c"].map((id) => ({ id, name: id.toUpperCase() })),
  });
  for (const rule of ["HL-046"]) {
    const delivered = report.rows.filter((r) => r.moment.ruleId === rule && r.outcome === "delivered");
    assert.ok(delivered.length > 0, `${rule}: ${JSON.stringify(report.rows.filter((r) => r.moment.ruleId === rule).map((r) => r.reason))}`);
    assert.doesNotMatch(`${delivered[0].alert!.title} ${delivered[0].alert!.body}`, /\{/);
  }
  // Owner 2026-12-24 (no doubles): "Trip begins" is retired, Round is live says it.
  assert.equal(report.moments.filter((m) => m.ruleId === "HL-040").length, 0, "HL-040 retired");
});

test("no doubles (owner 2026-12-24): the trip's last card sends no Trip finished / champion Big Moment", async () => {
  const { runShadow } = await import("./shadow.ts");
  const { BUILT_IN_HIGHLIGHTS } = await import("../builtIn.ts");
  const { competitionProfile, setupFor } = await import("../engine/competition.ts");
  const base = buildScoring(players(3), { a: card(Array(18).fill(-1)), b: card(even(18)), c: card(even(18)) }, { roundNumber: 1 });
  const scoring = { ...base, groups: base.groups.map((g) => ({ ...g, players: g.players.map((p) => ({ ...p, submittedAt: new Date().toISOString() })) })) };
  // The detector itself still finds "Trip finished" (that's how the engine knows the trip is done).
  assert.ok(detectTripMoments({ tripId: "t", rounds: [{ roundNumber: 1, scoring, pars: PARS_72 }], finalRound: 1, names }).some((m) => m.ruleId === "HL-045"));
  const report = runShadow({
    detection: { tripId: "t", scoring: buildScoring([], {}), pars: null, course: null, trip: { tripId: "t", rounds: [{ roundNumber: 1, scoring, pars: PARS_72 }], finalRound: 1, names } },
    config: BUILT_IN_HIGHLIGHTS!, configVersion: null, competition: competitionProfile(setupFor("individual-only", false)),
    members: ["a", "b", "c"].map((id) => ({ id, name: id.toUpperCase() })),
  });
  for (const rule of ["HL-040", "HL-042", "HL-043", "HL-045", "HL-027", "HL-039"]) assert.equal(report.moments.filter((m) => m.ruleId === rule).length, 0, rule);
});

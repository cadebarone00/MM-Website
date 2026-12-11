import { test } from "node:test";
import assert from "node:assert/strict";
import { ALL_STATS, NO_STATS, personalRound, playOrder, roundStats, type PersonalRoundSetup, type ScoringCourse } from "./personalRound.ts";
import { cardDone, holeStatsDone, nextHoleLabel, submitCard } from "./roundScoring.ts";
import { buildRoundSetup, emptyRoundSetupForm, reviewLines, roundSetupFormFromPresets, usualTeeIndex, type RoundSetupForm } from "./roundSetupForm.ts";
import { DEFAULT_GOLF_PRESETS, DEFAULT_PREFERENCES, golfPresetsFrom, preferenceChangeFromBody, preferencesFromRow } from "../profile/preferences.ts";

// Round setup as one settings page + Golf Settings presets (project_specs.md, 2026-11-28).
const PAR = [4, 4, 3, 4, 5, 4, 4, 3, 4, 4, 4, 3, 4, 5, 4, 4, 3, 4];
const course = { ref: "c1", name: "Eagle Pointe", place: "Mont Belvieu, TX", par: PAR, tees: [{ name: "White Tees", rating: 69, slope: 118 }, { name: "Blue Tees", rating: 71.2, slope: 125 }] } as ScoringCourse;
const form = (part: Partial<RoundSetupForm> = {}): RoundSetupForm => ({ ...emptyRoundSetupForm("2026-11-28"), course, ...part });

test("playing order: 18 from hole 10 goes 10→18 then 1→9; everything else is number order", () => {
  assert.deepEqual(playOrder([0, 18], 10).map((h) => h + 1), [10, 11, 12, 13, 14, 15, 16, 17, 18, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
  assert.deepEqual(playOrder([0, 18], 1), Array.from({ length: 18 }, (_, i) => i));
  assert.deepEqual(playOrder([0, 18], undefined)[0], 0, "older rounds start on 1");
  assert.deepEqual(playOrder([9, 18], 10), [9, 10, 11, 12, 13, 14, 15, 16, 17], "Back 9 is already 10→18");
  const order = playOrder([0, 18], 10);
  assert.equal(nextHoleLabel(17, [0, 18], order), "Next hole", "hole 18 isn't the last when starting on 10");
  assert.equal(nextHoleLabel(8, [0, 18], order), "Scorecard", "hole 9 is the last");
  assert.equal(nextHoleLabel(17, [0, 18]), "Scorecard", "no order = as before");
});

test("stats: off = none, on without picks = all four (older rounds), or just the round's picks", () => {
  assert.deepEqual(roundStats({ stats: false }), NO_STATS);
  assert.deepEqual(roundStats({ stats: true }), ALL_STATS);
  assert.deepEqual(roundStats({ stats: true, statsTracked: { ...NO_STATS, putts: true } }), { ...NO_STATS, putts: true });
});

test("a hole is done when only the tracked stats are in; putts-only never needs fairway or green", () => {
  const empty = { par: PAR, putts: Array(18).fill(null), fairways: Array(18).fill(null), greens: Array(18).fill(null) };
  assert.equal(holeStatsDone({ ...empty, hole: 0, stats: true }), false);
  assert.equal(holeStatsDone({ ...empty, hole: 0, stats: { ...NO_STATS, penalties: true } }), true, "penalties are never required");
  const putts = Array(18).fill(2);
  assert.equal(cardDone({ ...empty, putts, range: [0, 18], stats: { ...NO_STATS, putts: true } }), true);
  assert.equal(cardDone({ ...empty, putts, range: [0, 18], stats: { ...NO_STATS, putts: true, greens: true } }), false);
  assert.equal(cardDone({ ...empty, putts, range: [0, 18], stats: false }), true);
});

test("saved card and saved round drop the stats the round doesn't track", () => {
  const stats = { ...NO_STATS, putts: true };
  const card = submitCard({ par: PAR, holes: "18", strokes: Array(18).fill(5), putts: Array(18).fill(2), fairways: Array(18).fill("center"), greens: Array(18).fill("center"), stats });
  assert.equal(card.putts[0], 2);
  assert.equal(card.fairways[0], null);
  assert.equal(card.greens[0], null);
  const setup: PersonalRoundSetup = { course, tee: course.tees[0], holes: "18", stats: true, statsTracked: stats, countForHandicap: true, datePlayed: "2026-11-28" };
  const round = personalRound("p1", setup, { ...card, fairways: Array(18).fill("center"), greens: Array(18).fill("center") }, "2026-11-28T15:00:00Z");
  assert.equal(round.holes[0].putts, 2);
  assert.equal(round.holes[0].fairway ?? null, null);
  assert.equal(round.holes[0].green ?? null, null);
});

test("the setup sends startHole only for 18 from 10, and statsTracked only when not all four", () => {
  const plain = buildRoundSetup(form({ startHole: 1, statsTracked: { ...ALL_STATS } })).setup!;
  assert.equal("startHole" in plain, false);
  assert.equal("statsTracked" in plain, false);
  assert.equal(plain.stats, true);
  const ten = buildRoundSetup(form({ startHole: 10 })).setup!;
  assert.equal(ten.startHole, 10);
  assert.equal(buildRoundSetup(form({ startHole: 10, holes: "front" })).setup!.startHole, undefined, "a 9 follows its nine");
  const some = buildRoundSetup(form({ statsTracked: { ...NO_STATS, putts: true, greens: true } })).setup!;
  assert.deepEqual(some.statsTracked, { ...NO_STATS, putts: true, greens: true });
  assert.equal(some.playerStats, true);
  const none = buildRoundSetup(form({ statsTracked: { ...NO_STATS } })).setup!;
  assert.equal(none.stats, false, "every stat off = strokes only");
  assert.equal(none.playerStats, undefined);
  assert.ok(reviewLines(form({ startHole: 10 }), buildRoundSetup(form({ startHole: 10 })))[1].value.includes("Start on 10"));
  // The website's form has neither field: same round as before.
  const web = buildRoundSetup({ ...emptyRoundSetupForm("2026-11-28"), course }).setup!;
  assert.equal(web.stats, true);
  assert.equal("statsTracked" in web || "startHole" in web, false);
});

test("presets fill in only stats + comments (always 18 holes from hole 1, counts, no game); the usual tee colour matches the course's tee name", () => {
  const golf = { ...DEFAULT_GOLF_PRESETS, holes: "18" as const, startHole: 10 as const, gameId: "skins" as const, net: true, allowance: 90 as const, greenies: true, countForHandicap: false, stats: { ...NO_STATS, putts: true } };
  const f = roundSetupFormFromPresets("2026-11-28", golf);
  assert.deepEqual([f.holes, f.startHole, f.gameId, f.net, f.allowance, f.greenies.on, f.longest.on, f.countForHandicap, f.stats], ["18", 1, "", false, 100, false, false, true, true]);
  assert.deepEqual(f.statsTracked, { ...NO_STATS, putts: true });
  assert.equal(roundSetupFormFromPresets("2026-11-28", { ...golf, stats: { ...NO_STATS } }).stats, false);
  assert.equal(usualTeeIndex(course.tees, "Blue"), 1);
  assert.equal(usualTeeIndex(course.tees, "Gold"), 0, "no match = the first tee");
  assert.equal(usualTeeIndex(course.tees, ""), 0);
});

test("Golf Settings presets: defaults, odd saved values fall back, and only a { golf } object saves", () => {
  assert.deepEqual(DEFAULT_PREFERENCES.golf, DEFAULT_GOLF_PRESETS);
  assert.deepEqual(preferencesFromRow({ golf_presets: {} }).golf, DEFAULT_GOLF_PRESETS, "an empty column = the defaults");
  const odd = golfPresetsFrom({ holes: "27", startHole: 5, gameId: "poker", allowance: 75, net: "yes", stats: { putts: false, bogus: true } });
  assert.deepEqual(odd, { ...DEFAULT_GOLF_PRESETS, stats: { ...ALL_STATS, putts: false } });
  const saved = preferencesFromRow({ golf_presets: { holes: "back", startHole: 10, gameId: "nassau", net: true, allowance: 80 } }).golf;
  assert.deepEqual([saved.holes, saved.startHole, saved.gameId, saved.net, saved.allowance], ["back", 10, "nassau", true, 80]);
  const ok = preferenceChangeFromBody({ golf: { holes: "front", extra: "dropped" } });
  assert.ok(ok.ok && "golf" in ok.change && ok.change.golf.holes === "front" && !("extra" in ok.change.golf));
  assert.equal(preferenceChangeFromBody({ golf: "18" }).ok, false);
});

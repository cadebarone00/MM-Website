import test from "node:test";
import assert from "node:assert/strict";
import { infoFromOdds } from "../../../lib/platform/tripCardInfo.ts";
import { COMPETITIONS, PHASES, sampleTripCard, TEAM_FORMATS } from "../components/trips/tripCardSamples.ts";
import { cardLines, cardMeta, ordinal } from "./tripCardLayout.ts";

const mixes = COMPETITIONS.flatMap(([competition]) => TEAM_FORMATS.flatMap((teamFormat) => [true, false].flatMap((predict) =>
  PHASES.flatMap(([phase]) => [true, false].map((ready) => ({ competition, teamFormat, predict, phase, ready }))))));

test("every Building blocks mix gives a sensible card", () => {
  assert.equal(mixes.length, 4 * 4 * 2 * 3 * 2);
  for (const mix of mixes) {
    const { trip, info } = sampleTripCard(mix);
    const lines = cardLines(info, mix.phase);
    const where = JSON.stringify(mix);
    const text = JSON.stringify(lines);
    // No competition: just the name / where rows.
    if (mix.competition === "none") { assert.deepEqual(lines, [], where); continue; }
    assert.ok(lines.length > 0, where);
    // % bars only with Predict on.
    if (!mix.predict) assert.ok(!lines.some((l) => l.kind === "odds"), where);
    // A finished trip has no next match / round.
    if (mix.phase === "past") assert.ok(!lines.some((l) => l.kind === "label"), where);
    // Nothing set yet: honest words, never made-up names.
    if (!mix.ready) {
      assert.ok(!/Maroon"|White"|Cade|Barone/.test(text), where);
      if (mix.competition !== "individual") assert.match(text, /not picked yet/, where);
    }
    // Team names as typed (2 Teams), teammates' last names (Pairs / 3-Ball / 4-Ball).
    if (mix.ready && mix.competition !== "individual" && mix.teamFormat === "2 Teams") assert.match(text, /"left":"Maroon".*"right":"White"/, where);
    if (mix.ready && mix.competition !== "individual" && mix.teamFormat !== "2 Teams") assert.match(text, /Barone \/ Latto/, where);
    assert.ok(cardMeta(trip.destination, info).startsWith("Kiawah Island, SC"), where);
  }
});

test("row 2 under the trip name is just where it is (no format, no \"You 3rd\")", () => {
  const { trip, info } = sampleTripCard({ competition: "both", teamFormat: "2 Teams", predict: true, phase: "live", ready: true });
  assert.equal(cardMeta(trip.destination, info), "Kiawah Island, SC");
});

test("today's saved odds (Predict on, 2 teams) still fill the card; anything else = just the top rows", () => {
  const info = infoFromOdds({ teamNames: ["Maroon", "White"], myTeam: 0, team: [0.6, 0.05, 0.35], points: [3, 2], record: { won: 3, lost: 2, halved: 0 }, format: "Singles",
    next: { round: 2, course: "Ocean Course", format: "Singles", mine: ["Cade Barone"], theirs: ["Mike Chen"], chances: [0.55, 0.1, 0.35] } });
  assert.deepEqual(cardLines(info, "live").map((l) => l.kind), ["pair", "odds", "label", "versus", "bar"]);
  assert.equal(infoFromOdds(undefined), undefined);
  assert.equal(infoFromOdds({ off: true }), undefined);
  assert.deepEqual(cardLines(undefined, "live"), []);
});

test("ordinals", () => {
  assert.deepEqual([1, 2, 3, 4, 11, 12, 13, 21, 22, 101].map(ordinal), ["1st", "2nd", "3rd", "4th", "11th", "12th", "13th", "21st", "22nd", "101st"]);
});

test("individual: leader (red when under par) on the left, my place on the right", () => {
  const { info } = sampleTripCard({ competition: "individual", teamFormat: "2 Teams", predict: false, phase: "live", ready: true });
  assert.deepEqual(cardLines(info, "live")[0], { kind: "pair", left: "Leader Collin R.", leftNote: " −4", underPar: true, right: "3rd of 12" });
  const even = { ...info, individual: { ...info.individual!, leader: { name: "Collin R.", score: "E" } } };
  assert.equal((cardLines(even, "live")[0] as { underPar?: boolean }).underPar, false);
});

test("a pairs match stacks each side's names; team odds use the middle-out line", () => {
  const { info } = sampleTripCard({ competition: "team", teamFormat: "2 Teams", predict: true, phase: "live", ready: true });
  const lines = cardLines(info, "live");
  assert.deepEqual(lines[1], { kind: "odds", left: "5.5", right: "3.5", chance: 0.61, rightChance: null, label: "chance my team wins the trip", twoSided: true, big: true });
  // My match is a snapshot of its match box (owner 2026-12-24): the format centered over it (no "Next Match", round or
  // match number), each side's names as the box has them (a pair stacked), "vs" between them, then the match's own
  // prediction bar (Predict on).
  assert.deepEqual(lines[2], { kind: "label", text: "Fourball", center: true });
  assert.deepEqual(lines[3], { kind: "versus", left: ["Cade Barone", "Cam Latto"], middle: "vs", right: ["Mike Chen", "Jake Parker"] });
  assert.deepEqual(lines[4], { kind: "bar", chance: 0.58, rightChance: null, label: "chance I win my match" });
  const singles = { ...info, next: { label: "Next Match", format: "Singles", mine: ["Cade Barone"], theirs: ["Mike Chen"], chance: 0.4 } };
  assert.deepEqual(cardLines(singles, "live")[2], { kind: "label", text: "Singles", center: true });
  assert.deepEqual(cardLines(singles, "live")[3], { kind: "versus", left: "Cade Barone", middle: "vs", right: "Mike Chen" });
  assert.equal(cardLines({ ...singles, predict: false }, "live").some((l) => l.kind === "bar"), false, "Predict off: no prediction bar");
  // Once the server sends them: the tee time beside the format; the live score in place of "vs", pointing at (and in
  // the colour of) the side that's up. All square points at nobody.
  const live = { ...singles, next: { ...singles.next, teeTime: "8:10 AM", score: "2 UP", leader: "mine" as const } };
  assert.deepEqual(cardLines(live, "live")[2], { kind: "label", text: "Singles  8:10 AM", center: true });
  assert.deepEqual(cardLines(live, "live")[3], { kind: "versus", left: "Cade Barone", middle: "2 UP", right: "Mike Chen", lead: "left" });
  assert.equal((cardLines({ ...live, next: { ...live.next, leader: "theirs" as const } }, "live")[3] as { lead?: string }).lead, "right");
  assert.equal("lead" in cardLines({ ...live, next: { ...live.next, score: "AS", leader: null } }, "live")[3], false);
  assert.deepEqual(cardLines({ ...info, next: null }, "live").slice(2), [{ kind: "label", text: "My Match", center: true }, { kind: "note", text: "Matches not set yet" }]);
  // Against a whole field (individual, my team in Pairs / 3-Ball / 4-Ball): the plain bar.
  const field = sampleTripCard({ competition: "team", teamFormat: "3-Ball", predict: true, phase: "live", ready: true }).info;
  assert.equal((cardLines(field, "live")[1] as { twoSided: boolean }).twoSided, false);
});

test("2 Teams trip from its settings: not picked → typed names + grey 50% → real odds; match waits for mine", async () => {
  const { cardInfoFor } = await import("../../../lib/platform/tripCardInfo.ts");
  const base = { localCompetitionType: { individual: null, team: "2 Teams" }, teamColors: ["maroon", "white"] };
  // No team names yet: the Building blocks "not set yet" card.
  const none = cardInfoFor(base, undefined)!;
  assert.deepEqual(cardLines(none, "upcoming").map((l) => l.kind === "pair" ? l.left : l.kind === "note" ? l.text : l.kind),
    ["Teams not picked yet", "odds", "label", "Matches not set yet"]);
  // Both names typed: the names, 0 – 0, grey 50% (no record before a match), still no match.
  const named = cardInfoFor({ ...base, teamNames: ["Maroon", "White"] }, undefined)!;
  const lines = cardLines(named, "upcoming");
  assert.deepEqual(lines[0], { kind: "pair", left: "Maroon", right: "White" });
  assert.deepEqual(lines[1], { kind: "odds", left: "0", right: "0", chance: null, rightChance: null, label: "chance my team wins the trip", twoSided: true, big: true });
  assert.deepEqual(lines[3], { kind: "note", text: "Matches not set yet" });
  // No saved card yet but Predict prices Team Winner (owner 2026-12-09): that %, team 1 first; Predict off = no bar at all.
  assert.equal((cardLines(cardInfoFor({ ...base, teamNames: ["Maroon", "White"] }, undefined, [0.93, 0, 0.07])!, "upcoming")[1] as { chance: number | null }).chance, 0.93);
  assert.ok(!cardLines(cardInfoFor({ ...base, teamNames: ["Maroon", "White"], predictSettings: { on: false, off: [] } }, undefined, [0.93, 0, 0.07])!, "upcoming")
    .some((l) => l.kind === "odds"));
  // Players on teams + matches set: the saved odds, mine first (colors flip with me on team 2).
  const odds = { teamNames: ["White", "Maroon"] as [string, string], myTeam: 1 as const, team: [0.58, 0.04, 0.38] as [number, number, number], points: [2, 1] as [number, number],
    record: { won: 2, lost: 1, halved: 0 }, format: "Singles", next: null };
  const real = cardInfoFor({ ...base, teamNames: ["Maroon", "White"] }, odds)!;
  assert.deepEqual(real.teamColors, ["white", "maroon"]);
  assert.equal((cardLines(real, "live")[1] as { chance: number | null }).chance, 0.58);
  assert.equal((cardLines(real, "live")[1] as { rightChance: number | null }).rightChance, 0.38);
  assert.deepEqual(cardLines(real, "live")[3], { kind: "note", text: "Matches not set yet" });
  // Predict off: names and points, never a %.
  const off = cardInfoFor({ ...base, teamNames: ["Maroon", "White"], predictSettings: { on: false } }, { off: true })!;
  assert.ok(!cardLines(off, "live").some((l) => l.kind === "odds"));
  // No competition: just the top rows.
  assert.deepEqual(cardLines(cardInfoFor({}, undefined), "live"), []);
});

test("Proj beside each team's points when Predict has a projection (owner 2026-12-21)", () => {
  const info = infoFromOdds({ teamNames: ["Maroon", "Gold"], myTeam: 0, team: [0.6, 0.05, 0.35], next: null, points: [5.5, 3.5], record: { won: 1, lost: 0, halved: 0 }, format: null, projected: [17.5, 16.5] });
  const odds = cardLines(info ? { ...info, twoTeams: { ...info.twoTeams!, projected: [17.5, 16.5] } } : undefined, "live").find((l) => l.kind === "odds");
  assert.deepEqual(odds && "proj" in odds ? odds.proj : null, ["Proj 17.5", "Proj 16.5"]);
});

import assert from "node:assert/strict";
import test from "node:test";
import type { PersonalRoundSetup } from "@/lib/platform/personalRound";
import { dayWords, firstNameOf, greeting, playStartRoundData, sampleStartRoundData } from "./startRoundData.ts";
import { SAMPLE_SCORING_COURSE as course } from "./scoringSamples.ts";

/** Start Round page (owner 2026-12-07): every round begins here; the marking section only with attesting on. */
const setup = (part: Partial<PersonalRoundSetup> = {}): PersonalRoundSetup => ({
  course, tee: { name: "Blue", rating: 71.8, slope: 129 }, holes: "18", stats: true, countForHandicap: true, datePlayed: "2026-12-07",
  players: [{ profileId: "cam", name: "Cam Latto", handicap: 8, tee: { name: "White", rating: 69.9, slope: 123 } }], scoreType: "away", ...part,
});
const me = { id: "cade", name: "Cade Barone", host: true };

test("words: dates as typed, first names", () => {
  assert.equal(dayWords("2026-12-07"), "Dec 7, 2026");
  assert.equal(firstNameOf("Cade Barone"), "Cade");
  assert.equal(firstNameOf(""), "there");
});

test("a Play round without attesting: Hi Cade, the course, chips, my card, no marking section", () => {
  const data = playStartRoundData({ setup: setup(), me });
  assert.equal(data.firstName, "Cade");
  assert.equal(data.kind, "play");
  assert.equal(data.snapshot.title, course.name);
  assert.deepEqual(data.snapshot.chips, ["Stroke Play", "18 Holes", "Away"]);
  assert.equal(data.snapshot.lines[1].text, "2 playing");
  assert.equal(data.round.type, "stroke");
  if (data.round.type === "stroke") assert.equal(data.round.tee?.yards, course.tees[0].yards, "my tee's yards from the course");
  assert.deepEqual([data.me.teeTime, data.me.hole, data.me.line], ["Now", "1", "Host · Blue tees"]);
  assert.equal(data.marking, null);
});

test("attesting on: an Attesting chip and the player I'm marking with their own tee", () => {
  const data = playStartRoundData({ setup: setup(), me, partner: { id: "cam", name: "Cam Latto" } });
  assert.ok(data.snapshot.chips.includes("Attesting"));
  assert.equal(data.marking?.name, "Cam Latto");
  assert.equal(data.marking?.line, "Your attest partner · White tees");
});

test("a joining friend sees their own tee, and the host's tee on the host's card", () => {
  const data = playStartRoundData({ setup: setup(), me: { id: "cam", name: "Cam Latto", host: false }, partner: { id: "cade", name: "Cade Barone", host: true } });
  assert.equal(data.firstName, "Cam");
  assert.equal(data.me.line, "White tees");
  assert.equal(data.marking?.line, "Your attest partner · Blue tees");
});

test("the group (owner 2026-12-12): Scorekeeper on top, Individual puts me last, attesting shows only me + who I mark", () => {
  const guests = [{ id: "g1", name: "Sam Reed", handicap: null }];
  const names = (ps: { name: string }[] | undefined) => ps?.map((p) => p.name);
  // I'm the scorekeeper: me under the title, everyone else below.
  const mine = playStartRoundData({ setup: setup({ scoring: "keeper", guests }), me }).group;
  assert.equal(mine?.scorekeeper?.name, "Cade Barone");
  assert.deepEqual(names(mine?.players), ["Cam Latto", "Sam Reed"]);
  // A friend keeps score: the host under the title, me on top of the rest.
  const theirs = playStartRoundData({ setup: setup({ scoring: "keeper", guests }), me: { id: "cam", name: "Cam Latto", host: false }, host: { id: "cade", name: "Cade Barone" } }).group;
  assert.equal(theirs?.scorekeeper?.name, "Cade Barone");
  assert.deepEqual(names(theirs?.players), ["Cam Latto", "Sam Reed"]);
  // Individual: everyone else, then me at the bottom.
  const solo = playStartRoundData({ setup: setup({ scoring: "everyone", guests }), me }).group;
  assert.equal(solo?.scorekeeper, null);
  assert.deepEqual(names(solo?.players), ["Cam Latto", "Sam Reed", "Cade Barone"]);
  // Attesting: no group list (my card + Marking For).
  assert.equal(playStartRoundData({ setup: setup({ scoring: "everyone" }), me, partner: { id: "cam", name: "Cam Latto" } }).group, null);
  // Just me: no Scorekeeper title.
  assert.equal(playStartRoundData({ setup: setup({ players: [] }), me }).group?.scorekeeper, null);
});

test("starting hole: 10 on a back nine or an 18 started on 10", () => {
  assert.equal(playStartRoundData({ setup: setup({ holes: "back" }), me }).me.hole, "10");
  assert.equal(playStartRoundData({ setup: setup({ startHole: 10 }), me }).me.hole, "10");
  assert.equal(playStartRoundData({ setup: setup({ holes: "front" }), me }).snapshot.chips[1], "Front 9");
});

test("samples: every kind, stroke or match, attesting on or off", () => {
  for (const kind of ["play", "trip", "tourney", "league"] as const) {
    const on = sampleStartRoundData(kind, "2v2", true), off = sampleStartRoundData(kind, "stroke", false), single = sampleStartRoundData(kind, "1v1", true);
    assert.equal(on.round.type, "match");
    if (on.round.type === "match" && single.round.type === "match") assert.deepEqual([on.round.sides[0].players.length, single.round.sides[0].players.length], [2, 1]);
    assert.equal(off.round.type, "stroke");
    assert.ok(on.marking && on.snapshot.chips.includes("Attesting"));
    assert.ok(!off.marking && !off.snapshot.chips.includes("Attesting"));
  }
});

test("greeting: Good Morning until 11:59am, Good Afternoon from noon to 11:59pm", () => {
  const at = (h: number, m = 0) => new Date(2026, 11, 8, h, m);
  assert.equal(greeting(at(0, 0)), "Good Morning");
  assert.equal(greeting(at(11, 59)), "Good Morning");
  assert.equal(greeting(at(12, 0)), "Good Afternoon");
  assert.equal(greeting(at(23, 59)), "Good Afternoon");
});

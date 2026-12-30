import assert from "node:assert/strict";
import test from "node:test";
import type { GolfCourse } from "./golfGps/domain";
import { holeRange, holeYardsFor, personalRound, playOrder, scoringCourse, validStartHole, type PersonalRoundSetup } from "./personalRound";

const PAR = [4, 5, 3, 4, 4, 4, 3, 5, 4, 4, 4, 3, 5, 4, 4, 3, 4, 5];
const course = (holes = PAR) => ({
  name: "Test Links", address: { city: "Austin", state: "TX" },
  holes: holes.map((par, i) => ({ number: i + 1, par })),
  teeSets: [{ id: "b", name: "Blue", ratings: [{ gender: "women", courseRating: 75, slopeRating: 130 }, { gender: "men", courseRating: 71.2, slopeRating: 125 }] }, { id: "r", name: "Red" }],
}) as unknown as GolfCourse;
const card = { strokes: PAR.map((p) => p + 1), putts: PAR.map(() => 2), fairways: PAR.map(() => "center" as const), greens: PAR.map(() => "left" as const) };
const setup = (overrides: Partial<PersonalRoundSetup> = {}): PersonalRoundSetup => {
  const c = scoringCourse("og-1", course())!;
  return { course: c, tee: c.tees[0], holes: "18", stats: true, countForHandicap: true, datePlayed: "2026-10-07", ...overrides };
};

test("scoringCourse takes pars in hole order and the men's rating for each tee", () => {
  const c = scoringCourse("og-1", course())!;
  assert.deepEqual(c.par, PAR);
  assert.equal(c.strokeIndex?.length, 18);
  assert.equal(c.place, "Austin, TX");
  assert.deepEqual(c.tees, [{ name: "Blue", rating: 71.2, slope: 125 }, { name: "Red", rating: null, slope: null }]);
  // A 9-hole course is scored as holes 1–9 (owner 2026-12-09); any other count still can't be.
  assert.deepEqual(scoringCourse("og-2", course(PAR.slice(0, 9)))?.par, PAR.slice(0, 9));
  assert.equal(scoringCourse("og-3", course(PAR.slice(0, 12))), null, "a 12-hole course can't be scored here yet");
});

test("scoringCourse gives each tee its yards per hole (by tee set id, else by name); none when the course has none", () => {
  const withYards = { ...course(), holes: PAR.map((par, i) => ({ number: i + 1, par, tees: [
    { id: `b${i}`, teeSetId: "b", name: "Blue", yardage: 300 + i },
    ...(i === 0 ? [] : [{ id: `r${i}`, name: "Red", yardage: 200 + i }]),
  ] })) } as unknown as GolfCourse;
  const c = scoringCourse("og-1", withYards)!;
  assert.deepEqual(c.tees[0].holeYards, PAR.map((_, i) => 300 + i));
  assert.deepEqual(c.tees[1].holeYards, PAR.map((_, i) => i === 0 ? null : 200 + i), "hole 1 has no Red yardage");
  assert.equal(scoringCourse("og-1", course())!.tees[0].holeYards, undefined);
});

test("holeYardsFor uses the person's own tee, else the host's; null without yardages", () => {
  const c = scoringCourse("og-1", course())!;
  const blue = PAR.map(() => 400), red = PAR.map(() => 250);
  const s = setup({
    course: { ...c, tees: [{ ...c.tees[0], holeYards: blue }, { ...c.tees[1], holeYards: red }] }, tee: c.tees[0],
    players: [{ name: "Al", profileId: "p1", handicap: null, tee: c.tees[1] }, { name: "Bo", profileId: "p2", handicap: null }],
    guests: [{ id: "g1", name: "Cy", handicap: null, tee: c.tees[1] }],
  });
  assert.deepEqual(holeYardsFor(s, "p1"), red);
  assert.deepEqual(holeYardsFor(s, "g1"), red);
  assert.deepEqual(holeYardsFor(s, "p2"), blue, "no tee of their own = host's tee");
  assert.deepEqual(holeYardsFor(s, null), blue);
  assert.equal(holeYardsFor(setup(), "me"), null, "no yardages on file");
  assert.equal(holeYardsFor(setup({ tee: null }), null), null);
});

test("holeRange picks the right nine", () => {
  assert.deepEqual(holeRange("18"), [0, 18]);
  assert.deepEqual(holeRange("front"), [0, 9]);
  assert.deepEqual(holeRange("back"), [9, 18]);
});

test("an 18-hole round with a rated tee counts; a practice round doesn't", () => {
  const counted = personalRound("p1", setup(), card, "t1");
  assert.equal(counted.source, "personal");
  assert.equal(counted.total, 72 + 18);
  assert.equal(counted.countsForHandicap, true);
  assert.equal(counted.id, "personal:p1:t1");
  const practice = personalRound("p1", setup({ countForHandicap: false }), card, "t1");
  assert.equal(practice.countsForHandicap, false);
  assert.equal(practice.differential, null);
  assert.equal(practice.notCountedReason, "Practice round");
});

test("a back nine keeps hole numbers 10–18; stats off saves strokes only", () => {
  const round = personalRound("p1", setup({ holes: "back", stats: false }), card, "t2");
  assert.equal(round.holesPlayed, 9);
  assert.deepEqual(round.holes.map((h) => h.number), [10, 11, 12, 13, 14, 15, 16, 17, 18]);
  assert.ok(round.holes.every((h) => h.putts === null && h.fairway === null && h.green === null));
  assert.equal(round.countsForHandicap, false);
});

test("no tee rating = saved but not counted", () => {
  const round = personalRound("p1", setup({ tee: null }), card, "t3");
  assert.equal(round.countsForHandicap, false);
  assert.equal(round.notCountedReason, "No course rating for this tee");
});

test("a game's name is the format; team formats never count", () => {
  assert.equal(personalRound("p1", setup({ game: { id: "wolf", net: false, birdiesDouble: false } }), card, "t4").format, "Wolf");
  assert.equal(personalRound("p1", setup({ game: { id: "scramble", net: false, birdiesDouble: false } }), card, "t5").countsForHandicap, false);
});

test("Round Setup score type (Home / Away / Competition) is saved on the round, even a practice round", () => {
  assert.equal(personalRound("p1", setup({ scoreType: "away" }), card, "t3").scoreType, "away");
  assert.equal(personalRound("p1", setup({ scoreType: "competition", countForHandicap: false }), card, "t3").scoreType, "competition");
  assert.equal(personalRound("p1", setup({ scoreType: "junk" as never }), card, "t3").scoreType, undefined);
  assert.equal("scoreType" in personalRound("p1", setup(), card, "t3"), false);
});

const ALL_HOLES = [...Array(18).keys()];
test("playOrder: any start hole on 18", () => {
  assert.deepEqual(playOrder([0, 18], undefined), ALL_HOLES);
  assert.deepEqual(playOrder([0, 18], 1), ALL_HOLES);
  assert.deepEqual(playOrder([0, 18], 10).slice(0, 3), [9, 10, 11]);
  assert.equal(playOrder([0, 18], 10).at(-1), 8);
  assert.deepEqual(playOrder([0, 18], 7), [6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 0, 1, 2, 3, 4, 5]);
  assert.deepEqual(playOrder([0, 18], 18), [17, ...Array(17).keys()]);
});
test("playOrder: a 9-hole round ignores the start hole", () => {
  assert.deepEqual(playOrder([0, 9], 7), [0, 1, 2, 3, 4, 5, 6, 7, 8]);
  assert.deepEqual(playOrder([9, 18], 10), [9, 10, 11, 12, 13, 14, 15, 16, 17]);
});
test("playOrder: a bad start hole plays 1 to 18", () => {
  assert.deepEqual(playOrder([0, 18], 0), ALL_HOLES);
  assert.deepEqual(playOrder([0, 18], 19), ALL_HOLES);
});
test("validStartHole", () => {
  assert.equal(validStartHole(7), true); assert.equal(validStartHole(18), true);
  assert.equal(validStartHole(0), false); assert.equal(validStartHole(1.5), false); assert.equal(validStartHole("7"), false);
});

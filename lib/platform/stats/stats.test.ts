import { test } from "node:test";
import assert from "node:assert/strict";
import { pickCards, statsFor, wholePercent } from "./count.ts";
import { STAT_DEFINITIONS } from "./definitions.ts";
import { greenFits, holeStop, puttsFit, puttsMisfitMessage, readHole } from "./hole.ts";
import { cardFromSavedRound, cardsFromTripRound, type TripRoundCards } from "./readers.ts";
import type { StatCard, StatHole, StatNote } from "./types.ts";

const PARS = [4, 4, 3, 5, 4, 4, 3, 4, 5, 4, 4, 3, 5, 4, 4, 3, 4, 5]; // 72, four par 3s, 14 fairway holes
const hole = (n: number, strokes: number | null, extra: Partial<StatHole> = {}): StatHole => ({ n, par: PARS[n - 1], strokes, putts: null, fairway: null, gir: null, ...extra });
const card = (id: string, holes: StatHole[], extra: Partial<StatCard> = {}): StatCard => ({ id, who: "cade", source: "trip", trip: "t1", round: 1, date: "2027-01-06", size: 18, submitted: true, holes, ...extra });
/** Every hole a par, 2 putts, fairway and green hit; `change` overrides single holes. */
const level = (change: Record<number, Partial<StatHole>> = {}) => PARS.map((par, i) => hole(i + 1, par, { putts: 2, fairway: par > 3 ? "center" : null, gir: true, ...change[i + 1] }));

test("putts fit only when they are lower than the score", () => {
  assert.equal(puttsFit(4, 2), true);
  assert.equal(puttsFit(1, 0), true);   // hole-in-one
  assert.equal(puttsFit(3, 0), true);   // chip-in
  assert.equal(puttsFit(2, 2), false);
  assert.equal(puttsFit(2, 3), false);
  assert.equal(puttsFit(4, -1), false);
  assert.equal(puttsMisfitMessage(2, 2), "Score & Putts are not possible");
});

test("a green ticked hit must fit the score and putts; a green ticked missed is always allowed (owner 2026-12-30)", () => {
  assert.equal(greenFits(4, 4, 2, true), true);    // on in 2, two putts
  assert.equal(greenFits(5, 4, 1, true), true);    // par 5, on in 3, one putt
  assert.equal(greenFits(3, 1, 0, true), true);    // hole-in-one
  assert.equal(greenFits(4, 5, 2, true), false);   // on in 3 is not a green in regulation
  assert.equal(greenFits(4, 4, 1, true), false);   // on in 3, one putt: a great par, not a green hit
  assert.equal(greenFits(4, 4, 2, false), true);   // putted from the fringe: the tick stands
  assert.equal(greenFits(4, 5, null, true), true); // no putts, nothing to check
  assert.equal(greenFits(null, 5, 2, true), true); // no par, nothing to check
  assert.equal(holeStop({ par: 4, strokes: 4, putts: 4, greenHit: true }), "Score & Putts are not possible");
  assert.equal(holeStop({ par: 4, strokes: 5, putts: 2, greenHit: true }), "Green & Putts are not possible");
  assert.equal(holeStop({ par: 4, strokes: 5, putts: 2, greenHit: false }), null);
});

test("reading a hole corrects nothing: the ticked green counts, misfit putts are not entered and are reported", () => {
  // Owner 2026-12-30 (S1): par 4, score 4, 1 putt, green ticked = a green hit, whatever the math says.
  assert.equal(readHole({ n: 1, par: 4, strokes: 4, putts: 1, fairway: "center", green: "center" }).gir, true);
  assert.equal(readHole({ n: 1, par: 4, strokes: 4, putts: 2, fairway: "center", green: "left" }).gir, false);
  const said: string[] = [];
  const misfit = readHole({ n: 7, par: 3, strokes: 2, putts: 2, fairway: null, green: true }, (detail) => said.push(detail));
  assert.equal(misfit.putts, null);
  assert.equal(misfit.strokes, 2);
  assert.deepEqual(said, ["Score & Putts are not possible"]);
});

test("reading a hole: no fairway on a par 3 or an unknown par, up / down is a miss, no score means nothing counts", () => {
  assert.equal(readHole({ n: 3, par: 3, strokes: 3, putts: 2, fairway: "center", green: true }).fairway, null);
  assert.equal(readHole({ n: 1, par: 0, strokes: 4, putts: 2, fairway: "center", green: true }).fairway, null);
  assert.equal(readHole({ n: 1, par: 0, strokes: 4, putts: 2, fairway: "center", green: true }).par, null);
  assert.equal(readHole({ n: 1, par: 4, strokes: 4, putts: 2, fairway: "down", green: true }).fairway, "miss");
  assert.deepEqual(readHole({ n: 1, par: 4, strokes: null, putts: 2, fairway: "center", green: true }), { n: 1, par: 4, strokes: null, putts: null, fairway: null, gir: null });
});

test("a level-par card: every number", () => {
  const stats = statsFor([card("a", level())]);
  assert.deepEqual([stats.cards, stats.eighteens, stats.scoringAvg, stats.low18, stats.holes, stats.strokes, stats.toPar], [1, 1, 72, 72, 18, 72, 0]);
  assert.deepEqual(stats.mix, { eagles: 0, birdies: 0, pars: 18, bogeys: 0, doubles: 0 });
  assert.deepEqual(stats.putts, { holes: 18, total: 36, perHole: 2, onePutts: 0, threePutts: 0, perRound: 36, threePuttsPerRound: 0, perGreenHit: 2 });
  assert.deepEqual([stats.bounceBack, stats.fallOff, stats.perRound], [null, null, { rounds: 1, toPar: 0, birdiesOrBetter: 0 }]);
  assert.deepEqual(stats.fairways, { holes: 14, hit: 14, left: 0, right: 0 });
  assert.deepEqual(stats.greens, { holes: 18, hit: 18 });
  assert.equal(stats.scrambling, null);
  assert.deepEqual(stats.byPar, [{ par: 3, holes: 4, strokes: 12 }, { par: 4, holes: 10, strokes: 40 }, { par: 5, holes: 4, strokes: 20 }]);
});

test("S3: an eagle is not a birdie; Birdies or Better is the two together (owner 2026-12-30)", () => {
  const stats = statsFor([card("a", level({ 4: { strokes: 3 }, 1: { strokes: 3 }, 2: { strokes: 3 } }))]); // eagle on the par 5, two birdies
  assert.equal(stats.mix.birdies, 2);       // "Birdies"
  assert.equal(stats.mix.eagles, 1);        // "Eagles"
  assert.equal(stats.birdiesOrBetter, 3);   // "Birdies or Better"
  assert.equal(STAT_DEFINITIONS.birdiesOrBetter.label, "Birdies or Better");
});

test("S4: birdie, birdie, birdie, eagle, birdie is a 5-hole streak, 6 under; a par ends it; it never crosses into the next card", () => {
  // Holes 1-5 are par 4, 4, 3, 5, 4: birdie, birdie, birdie, eagle, birdie. Hole 18 (par 5) birdie, then the next card opens with a birdie.
  const owner = statsFor([card("a", level({ 1: { strokes: 3 }, 2: { strokes: 3 }, 3: { strokes: 2 }, 4: { strokes: 3 }, 5: { strokes: 3 }, 18: { strokes: 4 } })), card("b", level({ 1: { strokes: 3 } }), { round: 2 })]);
  assert.deepEqual(owner.birdieStreak, { holes: 5, underPar: 6 });
  assert.deepEqual(statsFor([card("a", level({ 1: { strokes: 3 }, 2: { strokes: 4 }, 3: { strokes: 2 } }))]).birdieStreak, { holes: 1, underPar: 1 });
  assert.deepEqual(statsFor([card("a", level())]).birdieStreak, { holes: 0, underPar: 0 });
});

test("S5: a card counts once it is submitted; cards in progress only when a live screen asks", () => {
  const open = card("a", level(), { submitted: false });
  assert.equal(statsFor([open]).cards, 0);
  assert.equal(statsFor([open], { includeInProgress: true }).cards, 1);
});

test("S7 and S13: putts per round uses full 18s only; a 9-hole round still counts in the hole stats", () => {
  const nine = card("n", level().slice(0, 9).map((h) => ({ ...h, putts: h.n <= 5 ? 2 : 1 })), { size: 9, round: 2 }); // 14 putts
  const stats = statsFor([card("a", level()), nine]);
  assert.equal(stats.putts?.perRound, 36);
  assert.equal(stats.putts?.holes, 27);
  assert.equal(stats.putts?.total, 50);
  assert.deepEqual([stats.cards, stats.eighteens, stats.scoringAvg], [2, 1, 72]);
});

test("S8: putts per green hit divides by greens hit only", () => {
  const stats = statsFor([card("a", level({ 1: { gir: false, putts: 1 }, 2: { gir: false, putts: 1 } }))]);
  assert.equal(stats.putts?.perHole, 34 / 18);
  assert.equal(stats.putts?.perGreenHit, 2);
  assert.deepEqual(stats.scrambling, { chances: 2, made: 2 });
});

test("S9 and no pars: a card with a scored hole of unknown par is left out and reported, never scored against a made-up par", () => {
  const noPars = card("x", level().map((h) => ({ ...h, par: null, fairway: null })));
  const stats = statsFor([card("a", level()), noPars]);
  assert.equal(stats.cards, 1);
  assert.deepEqual(stats.leftOut, [{ card: "x", who: "cade", hole: null, rule: "no-pars", detail: "the round has no pars" }]);
});

test("a par-3 course and a total-only round: the first is not a real 18, the second counts for scoring average only", () => {
  const par3 = card("p", Array.from({ length: 18 }, (_, i) => ({ n: i + 1, par: 3, strokes: 3, putts: 2, fairway: null, gir: true })));
  const totalOnly = card("t", [], { total: 80, source: "old" });
  const stats = statsFor([par3, totalOnly]);
  assert.deepEqual([stats.cards, stats.eighteens, stats.scoringAvg, stats.holes], [2, 1, 80, 18]);
});

test("nothing recorded is null, not 0", () => {
  const stats = statsFor([card("a", PARS.map((par, i) => hole(i + 1, par)))]);
  assert.deepEqual([stats.putts, stats.fairways, stats.greens, stats.scrambling], [null, null, null, null]);
  assert.equal(statsFor([]).scoringAvg, null);
  assert.equal(wholePercent(0, 0), null);
  assert.equal(wholePercent(7, 14), 50);
});

test("scope is only which cards go in", () => {
  const cards = [card("a", level()), card("b", level(), { round: 2, date: "2027-01-07" }), card("c", level(), { who: "cam" }), card("d", level(), { trip: "t2" })];
  assert.deepEqual(pickCards(cards, { trip: "t1", who: "cade" }).map((c) => c.id), ["a", "b"]);
  assert.deepEqual(pickCards(cards, { date: "2027-01-07" }).map((c) => c.id), ["b"]);
  assert.deepEqual(pickCards(cards, { trip: "t1", round: 1 }).map((c) => c.id), ["a", "c"]);
  assert.equal(pickCards(cards, {}).length, 4);
});

test("S10: an old Maroon round that recorded hits counts its blanks as misses; one that recorded none did not track the stat", () => {
  const holes = PARS.map((par, i) => ({ number: i + 1, par, strokes: par, putts: null, fairway: i === 0 ? "center" : null, green: null }));
  const tracked = statsFor([cardFromSavedRound({ id: "r", source: "legacy", datePlayed: "2025-01-10", holesPlayed: 18, total: 72, holes }, "cade")]);
  assert.deepEqual(tracked.fairways, { holes: 14, hit: 1, left: 0, right: 0 });
  assert.equal(tracked.greens, null);
  const same = statsFor([cardFromSavedRound({ id: "r", source: "personal", datePlayed: "2025-01-10", holesPlayed: 18, total: 72, holes }, "cade")]);
  assert.deepEqual(same.fairways, { holes: 1, hit: 1, left: 0, right: 0 });
});

const tripRound = (submittedAt: string | null, startHole = 1): TripRoundCards => ({
  roundNumber: 1, pars: { pars: PARS }, groups: [{ startHole, players: [{ profileId: "cade", submittedAt }, { profileId: "cam", submittedAt: null }] }],
  entries: [
    ...PARS.map((par, i) => ({ hole: i + 1, scoredProfileId: "cade", enteredByProfileId: "cade", strokes: par, putts: 2, fairway: "center", green: "center" })),
    ...PARS.map((par, i) => ({ hole: i + 1, scoredProfileId: "cade", enteredByProfileId: "cam", strokes: par + 1, putts: 3, fairway: "left", green: "left" })), // Cam's attest copy
  ],
});

test("a trip round: each player's own entries only, in the order played, submitted or not; shared-ball rounds have no cards", () => {
  const cards = cardsFromTripRound("t1", tripRound("2027-01-06T20:00:00Z", 10), { date: "2027-01-06", ownBall: true });
  assert.equal(cards.length, 1); // Cam entered nothing for himself
  assert.deepEqual([cards[0].who, cards[0].submitted, cards[0].holes[0].n, cards[0].holes[17].n], ["cade", true, 10, 9]);
  assert.equal(statsFor(cards).strokes, 72);
  assert.equal(cardsFromTripRound("t1", tripRound(null), { date: null, ownBall: true })[0].submitted, false);
  assert.deepEqual(cardsFromTripRound("t1", tripRound("x"), { date: null, ownBall: false }), []);
});

test("a trip round with misfit putts or no pars: reported, not guessed", () => {
  const notes: StatNote[] = [];
  const round = tripRound("x");
  round.entries[2] = { ...round.entries[2], strokes: 2, putts: 2 };
  const cards = cardsFromTripRound("t1", round, { date: null, ownBall: true }, notes);
  assert.equal(cards[0].holes[2].putts, null);
  assert.deepEqual(notes, [{ card: "t1:1:cade", who: "cade", hole: 3, rule: "putts-do-not-fit", detail: "Score & Putts are not possible" }]);
  const stats = statsFor(cardsFromTripRound("t1", { ...tripRound("x"), pars: null }, { date: null, ownBall: true }));
  assert.deepEqual([stats.cards, stats.leftOut.length], [0, 1]);
});

test("bounce back, fall off and per-round numbers; a live round's Today counts the round being played", () => {
  // Bogey on 1, birdie on 2 (a bounce back), then bogey on 3 (a fall off), par the rest.
  const one = card("a", level({ 1: { strokes: 5 }, 2: { strokes: 3 }, 3: { strokes: 4, putts: 3 } }));
  const stats = statsFor([one]);
  assert.deepEqual(stats.bounceBack, { chances: 2, made: 1 }); // after the bogeys on 1 and 3
  assert.deepEqual(stats.fallOff, { chances: 1, made: 1 });    // after the birdie on 2
  assert.deepEqual(stats.perRound, { rounds: 1, toPar: 1, birdiesOrBetter: 1 });
  assert.equal(stats.putts?.threePuttsPerRound, 1);
  const live = card("b", level().slice(0, 6), { submitted: false });
  assert.equal(statsFor([live], { includeInProgress: true }).perRound, null);                       // six holes is not a round
  assert.equal(statsFor([live], { includeInProgress: true, roundInProgress: true }).perRound?.rounds, 1); // unless it is the round being played
});

// Live trip Stats (owner 2027-01-02, docs/superpowers/specs/2027-01-02-live-trip-stats-leaderboards-design.md).
test("par streak and one-putt streak run inside one card and stop at a blank", () => {
  assert.equal(statsFor([card("a", level({ 5: { strokes: 5 } }))]).parStreak, 13);
  const gap = [1, 2, 3, 4, 5].map((n) => hole(n, PARS[n - 1])).concat([hole(6, null), hole(7, PARS[6]), hole(8, PARS[7])]);
  assert.equal(statsFor([card("a", gap)]).parStreak, 5);
  assert.equal(statsFor([card("a", level({ 3: { putts: 1 }, 4: { putts: 1 }, 5: { putts: 1 } }))]).onePuttStreak, 3);
});

test("one-round bests", () => {
  const s = statsFor([card("a", level()), card("b", level({ 1: { strokes: 3 }, 2: { strokes: 6 } }))]);
  assert.equal(s.low18, 72);
  assert.deepEqual(s.bests, { high18: 73, front9: 36, back9: 36, birdiesInRound: 1, fewestPutts: 36, fairwaysInRound: 14, greensInRound: 18 });
});

test("front and back nine go by hole number on a shotgun card", () => {
  const order = [10, 11, 12, 13, 14, 15, 16, 17, 18, 1, 2, 3, 4, 5, 6, 7, 8, 9];
  const s = statsFor([card("a", order.map((n) => hole(n, PARS[n - 1])))]);
  assert.equal(s.bests.front9, 36);
  assert.equal(s.bests.back9, 36);
});

test("a half card sets no 18-hole bests", () => {
  const s = statsFor([card("a", [1, 2, 3, 4, 5].map((n) => hole(n, PARS[n - 1], { putts: 2 })))]);
  assert.equal(s.bests.high18, null);
  assert.equal(s.bests.front9, null);
  assert.equal(s.bests.fewestPutts, null);
  assert.equal(s.bests.birdiesInRound, 0);
  assert.equal(s.parStreak, 5);
});

test("nothing counted = null bests and zero streaks", () => {
  const s = statsFor([]);
  assert.deepEqual(s.bests, { high18: null, front9: null, back9: null, birdiesInRound: null, fewestPutts: null, fairwaysInRound: null, greensInRound: null });
  assert.equal(s.parStreak, 0);
  assert.equal(s.onePuttStreak, 0);
});

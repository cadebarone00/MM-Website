import assert from "node:assert/strict";
import test from "node:test";
import type { GolfMatchPreview } from "./golfTripPreviewFixture";
import { initialsOf, skinsCards, skinsCount, skinsRoundsFrom, skinsTotals } from "./tripSkins";

const PAR = [4, 5, 3, 4, 4, 4, 3, 5, 4, 4, 4, 3, 5, 4, 4, 3, 4, 5];
const row = (name: string, holes: (number | null)[]) => ({ position: "1", golfer: { name, hcp: 0, thru: "", score: "", teeTime: "", course: "" }, total: "", thru: "", today: "", netTotal: "", netToday: "", holes });
const field = (rows: ReturnType<typeof row>[], skins: GolfMatchPreview["skins"]): GolfMatchPreview => ({ round: 1, roundCount: 1, course: "", roundDate: "", format: "", handicap: false, par: PAR, matches: [], skins,
  sides: [{ name: "A", winPct: 50, fairwayPct: "", greenPct: "", putts: "", score: "" }, { name: "B", winPct: 50, fairwayPct: "", greenPct: "", putts: "", score: "" }], leaderboard: rows });

test("one player alone with the low score wins the skin; a tie for low gives no skin; unfinished holes don't count", () => {
  const pars = (edits: Record<number, number>, upTo = 18) => PAR.map((p, h) => h >= upTo ? null : edits[h] ?? p);
  const m = field([row("Cam", pars({ 4: 3, 5: 3 })), row("Drew", pars({ 5: 3 })), row("Cade", pars({}, 17)), row("Luke", pars({ 17: 4 }))], [{ round: 1, players: null }]);
  // Hole 5: only Cam birdies → skin. Hole 6: Cam and Drew birdie → no skin. Hole 18: Cade hasn't finished → not yet.
  assert.deepEqual(Object.fromEntries(skinsCount(m)!), { Cam: 1, Drew: 0, Cade: 0, Luke: 0 });
});

test("only the round's skins players count; rounds without skins show nothing", () => {
  const m = field([row("Cam", PAR.map((p) => p)), row("Drew", PAR.map((p, h) => h === 0 ? 3 : p)), row("Cade", PAR.map((p, h) => h === 0 ? 2 : p))], [{ round: 1, players: ["Cam", "Drew"] }]);
  assert.deepEqual(Object.fromEntries(skinsCount(m)!), { Cam: 0, Drew: 1 }, "Cade's eagle doesn't count; he isn't in skins");
  assert.equal(skinsCount(field([], [{ round: 2, players: null }])), null);
});

test("settings: skins off = none; rounds on unless switched off; players are roster positions", () => {
  const rounds = [{ number: 1, dayNumber: 1 }, { number: 2, dayNumber: 2 }, { number: 3, dayNumber: 2 }];
  assert.deepEqual(skinsRoundsFrom(rounds, { skinsOn: false }, []), []);
  const on = skinsRoundsFrom(rounds, { skinsOn: true, skinsRounds: { "1-0": false }, skinsPlayers: { "1-1": { $set: [0, 2] } } }, ["Cam", "Drew", "Cade"]);
  assert.deepEqual(on, [{ round: 1, players: null, net: false }, { round: 3, players: ["Cam", "Cade"], net: false }]);
});

test("net skins: the round's strokes come off before the low score is found; the leaderboard's own hcp is never used", () => {
  const scratch = { ...row("Cam", PAR.map((p) => p)) };
  const eighteen = { ...row("Drew", PAR.map((p) => p)), golfer: { ...row("Drew", []).golfer, hcp: 18 } };
  const m = (net: boolean) => field([scratch, eighteen], [{ round: 1, players: null, net, strokes: { Cam: Array(18).fill(0), Drew: Array(18).fill(1) } }]);
  assert.deepEqual(Object.fromEntries(skinsCount(m(false))!), { Cam: 0, Drew: 0 }, "gross: every hole halved");
  assert.deepEqual(Object.fromEntries(skinsCount(m(true))!), { Cam: 0, Drew: 18 }, "net: Drew's stroke on every hole wins it");
});

test("Games skins cards: each hole's winner per round, past rounds from saved standings, trip totals", () => {
  const m = { ...field([row("Cam Latto", PAR.map((p, h) => h === 2 ? 2 : p)), row("Drew", PAR.map((p) => p))], [{ round: 1, players: null }, { round: 2, players: null }, { round: 3, players: null }]), round: 2,
    roundStandings: [{ round: 1, par: PAR, leaderboard: [row("Cam Latto", PAR.map((p) => p)), row("Drew", PAR.map((p, h) => h === 0 ? 3 : h === 1 ? 4 : p))] }] };
  const cards = skinsCards(m);
  assert.deepEqual(cards.map((c) => [c.round, c.scored]), [[1, true], [2, true], [3, false]]);
  assert.equal(cards[0].winners[0], "Drew");
  assert.equal(cards[0].winners[1], "Drew");
  assert.equal(cards[1].winners[2], "Cam Latto");
  assert.equal(cards[1].winners[3], null, "tie = no skin");
  assert.deepEqual(skinsTotals(cards), [{ name: "Drew", skins: 2 }, { name: "Cam Latto", skins: 1 }]);
  assert.equal(initialsOf("Cam Latto"), "CL");
  assert.equal(initialsOf("J. Parker"), "JP");
  assert.equal(initialsOf("Drew"), "DR");
});

test("net skins: the round's strokes (by name) come off; skins never works a handicap out itself", () => {
  const one = Array(18).fill(1), none = Array(18).fill(0);
  const m = field([row("Cam", PAR.map((p) => p)), row("Drew", PAR.map((p) => p))], [{ round: 1, players: null, net: true, strokes: { Cam: none, Drew: one } }]);
  assert.deepEqual(Object.fromEntries(skinsCount(m)!), { Cam: 0, Drew: 18 });
  // A stroke on 17 only: that is the hole the skin is won on, not hole 1.
  const on17 = none.map((_, h) => (h === 16 ? 1 : 0));
  const hard = field([row("Cam", PAR.map((p) => p)), row("Drew", PAR.map((p) => p))], [{ round: 1, players: null, net: true, strokes: { Cam: none, Drew: on17 } }]);
  assert.deepEqual(skinsCards(hard)[0].winners.flatMap((w, h) => (w ? [[h + 1, w]] : [])), [[17, "Drew"]]);
  // No strokes with the round (a course with no hole handicaps): net skins play gross.
  const gross = field([row("Cam", PAR.map((p) => p)), row("Drew", PAR.map((p) => p))], [{ round: 1, players: null, net: true }]);
  assert.deepEqual(Object.fromEntries(skinsCount(gross)!), { Cam: 0, Drew: 0 });
});

test("a real trip: an earlier round's skins stay with that round after the page moves to a later one (owner 2026-12-31)", () => {
  const birdieOn = (hole: number) => PAR.map((p, h) => (h === hole ? p - 1 : p));
  // The page is on round 2 (nobody has scored yet). Round 1 was played yesterday: Cam alone birdied hole 3.
  const m: GolfMatchPreview = { ...field([row("Cam", PAR.map(() => null)), row("Drew", PAR.map(() => null))], [{ round: 1, players: null }, { round: 2, players: null }]), round: 2,
    skinsBoards: [{ round: 1, par: PAR, leaderboard: [row("Cam", birdieOn(2)), row("Drew", PAR)] }] };
  const cards = skinsCards(m);
  assert.equal(cards[0].scored, true, "round 1 is still there");
  assert.equal(cards[0].winners[2], "Cam");
  assert.deepEqual(cards[0].par, PAR);
  assert.equal(cards[1].scored, false, "round 2 hasn't started");
  assert.deepEqual(skinsTotals(cards), [{ name: "Cam", skins: 1 }]);
});

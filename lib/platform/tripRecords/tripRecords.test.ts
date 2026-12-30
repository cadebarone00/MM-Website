import assert from "node:assert/strict";
import { test } from "node:test";
import type { SavedGolfTrip } from "../golfTripCreate.ts";
import type { ImportedTrip } from "../pastTripModel.ts";
import { tripResults, type ResultsInput } from "../tripResults/index.ts";
import { card as scoreCard, rules } from "../tripResults/fixtures.test-helpers.ts";
import { fixHole, courseKey } from "./fixCard.ts";
import { importedRecTrip } from "./fromImported.ts";
import { liveRecTrip } from "./fromLive.ts";
import { marginFromText, marginOf, matchHoles } from "./matchHoles.ts";
import { samePeople } from "./people.ts";
import { tripRecords } from "./records.ts";
import type { RecCard, RecHole, RecMatch, RecTrip } from "./types.ts";

// Par 72: 4 5 4 3 4 4 5 3 4 (36), twice. Every answer below was worked out by hand.
const NINE = [4, 5, 4, 3, 4, 4, 5, 3, 4], PARS = [...NINE, ...NINE];
/** A card from scores to par; `start` = first hole played (shotgun). null = hole not entered. */
const card = (who: string, round: number, toPar: (number | null)[], extra: { start?: number; size?: 9 | 18; putts?: number; trip?: string } = {}): RecCard => {
  const { start = 1, size = 18, trip = "t1" } = extra;
  const holes = Array.from({ length: size }, (_, i): RecHole => { const n = (start - 1 + i) % size + 1, d = toPar[n - 1]; return { n, par: PARS[n - 1], strokes: d === null ? null : PARS[n - 1] + d, putts: extra.putts ?? null, fairway: null, gir: null }; });
  return { id: `${trip}:${round}:${who}`, trip, round, who, course: "Home", courseKey: "home", size, holes, handicap: null };
};
const trip = (over: Partial<RecTrip> = {}): RecTrip => ({ id: "t1", name: "Test", year: 2024, start: "2024-01-01", over: true, people: ["a", "b", "c", "d"], sideOf: { a: 0, b: 0, c: 1, d: 1 },
  rounds: [1, 2].map((number) => ({ number, date: null, course: "Home", courseKey: "home", format: "Stroke Play", size: 18, own: true })),
  cards: [], matches: [], teams: null, places: null, grossTitle: false, names: { a: "Al", b: "Bo", c: "Cy", d: "Di" }, ...over });
const rec = (trips: RecTrip | RecTrip[], id: string) => { const r = tripRecords([trips].flat()).find((x) => x.id === id); assert.ok(r, id); return r; };
const short = (trips: RecTrip | RecTrip[], id: string) => rec(trips, id).rows.map((r) => `${r.who.join("+")} ${r.text}`);
const flat = (n = 0) => Array<number>(18).fill(n);
const at = (base: number, changes: Record<number, number>) => flat(base).map((v, i) => changes[i + 1] ?? v);

test("reading a hole (owner 2026-12-30): nothing is corrected; the ticked green counts; putts that are not possible are not counted", () => {
  const notes: string[] = [], note = (f: { rule: string }) => notes.push(f.rule);
  assert.equal(fixHole({ n: 1, par: 3, strokes: 2, putts: 2, fairway: null, green: true }, note).putts, null);
  assert.equal(fixHole({ n: 1, par: 3, strokes: 1, putts: 1, fairway: null, green: true }, note).putts, null); // a hole in one has 0 putts
  assert.deepEqual(notes, ["putts-not-possible", "putts-not-possible"]);
  assert.equal(fixHole({ n: 1, par: 4, strokes: 4, putts: 2, fairway: "left", green: false }, note).gir, false); // ticked miss (fringe putts) stays a miss
  assert.equal(fixHole({ n: 1, par: 4, strokes: 4, putts: 1, fairway: "left", green: true }, note).gir, true);   // the ticked box counts
  assert.equal(fixHole({ n: 1, par: 4, strokes: 4, putts: null, fairway: null, green: true }, note).gir, true); // no putts: as marked
  assert.equal(fixHole({ n: 1, par: 4, strokes: 4, putts: 2, fairway: null, green: null }, note).gir, null); // greens not tracked
  assert.equal(fixHole({ n: 1, par: 3, strokes: 3, putts: 2, fairway: "center", green: null }, note).fairway, null); // no fairway on a par 3
  assert.deepEqual(fixHole({ n: 1, par: 4, strokes: null, putts: 2, fairway: "left", green: true }, note), { n: 1, par: 4, strokes: null, putts: null, fairway: null, gir: null });
});

test("match finish: early, on 18, halved, a missing hole", () => {
  const win = matchHoles([3, 3, 3, 4, 4, 4], [4, 4, 4, 4, 4, 4])!; // 3 up with 3 left is dormie; 3 & 2 after the 4th
  assert.deepEqual(marginOf(win), { up: 3, left: 2 });
  assert.deepEqual(marginOf(matchHoles([4, 3], [4, 4])!), { up: 1, left: 0 });
  assert.equal(marginOf(matchHoles([4, 4], [4, 4])!), null);
  assert.equal(matchHoles([4, null], [4, 4]), null);
  assert.deepEqual([marginFromText("3&2"), marginFromText("1 UP"), marginFromText("Halved")], [{ up: 3, left: 2 }, { up: 1, left: 0 }, null]);
});

test("round records: ties share, a missing hole and a 9-hole round stay out", () => {
  const t = trip({ cards: [card("a", 1, flat()), card("b", 1, at(0, { 1: 1, 18: -1 })), card("c", 1, flat(1)), card("d", 1, [null, ...flat(-1).slice(1)]), card("d", 2, flat().slice(0, 9), { size: 9 })] });
  assert.deepEqual(short(t, "round.low"), ["a 72", "b 72", "c 90"]);
  assert.deepEqual(short(t, "round.nineHole"), ["d 36 (E)"]);
  assert.deepEqual(short(t, "round.front"), ["a 36", "b 37", "c 45"]);
  assert.deepEqual(short(t, "round.comeback"), ["b 37 to 35"]);
  assert.deepEqual(short(t, "round.birdies").slice(0, 1), ["b 1"]); // d's 17 birdies are on a card missing a hole
  assert.equal(rec(t, "hole.low3").rows[0].value, 2); // but those holes still count as holes
  assert.deepEqual(short(t, "feat.break80"), ["a 72", "b 72"]);
  assert.equal(rec(t, "feat.ace").total, 0); // unclaimed, still listed
});

test("streaks cross the turn, follow a shotgun start and stop at a missing hole", () => {
  const birds = at(0, { 8: -1, 9: -1, 10: -1, 11: -1 });
  assert.deepEqual(rec(trip({ cards: [card("a", 1, birds)] }), "streak.birdies").rows[0].holes, [8, 9, 10, 11]);
  // Holes 17, 18, 1, 2 in a row only for someone who started on 10.
  const wrap = at(0, { 17: -1, 18: -1, 1: -1, 2: -1 });
  assert.deepEqual(rec(trip({ cards: [card("a", 1, wrap, { start: 10 })] }), "streak.birdies").rows[0].holes, [17, 18, 1, 2]);
  assert.equal(rec(trip({ cards: [card("a", 1, wrap)] }), "streak.birdies").rows[0].value, 2);
  const gap: (number | null)[] = [...birds]; gap[8] = null;
  assert.deepEqual(rec(trip({ cards: [card("a", 1, gap)] }), "streak.birdies").rows[0].holes, [10, 11]);
  // Best start = the first 3 played, not holes 1 to 3.
  assert.deepEqual(rec(trip({ cards: [card("a", 1, at(0, { 10: -1 }), { start: 10 })] }), "round.start").rows[0].holes, [10, 11, 12]);
});

test("a whole-trip streak runs on into the next round", () => {
  const t = trip({ cards: [card("a", 1, at(0, { 17: -1, 18: -1 })), card("a", 2, at(0, { 1: -1 }))] });
  assert.equal(rec(t, "streak.birdies").rows[0].value, 2);
  assert.equal(rec(t, "streak.birdiesTrip").rows[0].value, 3);
  assert.deepEqual(rec(t, "streak.birdiesTrip").rows[0].span, [{ round: 1, hole: 17 }, { round: 2, hole: 1 }]);
});

test("stats not tracked are left out, never zero", () => {
  const t = trip({ cards: [card("a", 1, flat(), { putts: 2 }), card("b", 1, flat())] });
  assert.deepEqual(short(t, "putt.fewest"), ["a 36"]);
  assert.deepEqual(rec(t, "tee.greens").rows, []);
});

const match = (round: number, a: string[], b: string[], winner: 0 | 1 | "halved", margin: RecMatch["margin"], forfeit = false): RecMatch =>
  ({ id: `m${round}${a}${b}`, trip: "t1", round, format: a.length > 1 ? "Fourball" : "Singles", sides: [a, b], winner, forfeit, holes: null, margin, shared: null });

test("matches: a forfeit is a win, never a biggest win or a rivalry", () => {
  const t = trip({ matches: [match(1, ["a"], ["c"], 0, null, true), match(2, ["a"], ["c"], 1, { up: 3, left: 2 }), match(1, ["b"], ["d"], "halved", null)] });
  assert.deepEqual(short(t, "match.wins"), ["a 1", "c 1"]);
  assert.deepEqual(short(t, "match.biggestWin"), ["c 3 & 2"]);
  assert.deepEqual(rec(t, "match.halves").rows.map((r) => r.who[0]).sort(), ["b", "d"]);
  assert.equal(rec(t, "rival.most").rows.every((r) => r.value === 1), true);
});

test("a pair needs two matches together", () => {
  const one = match(1, ["a", "b"], ["c", "d"], 0, { up: 2, left: 1 });
  assert.deepEqual(rec(trip({ matches: [one] }), "pair.best").rows, []);
  assert.deepEqual(rec(trip({ matches: [one, { ...one, id: "x", round: 2 }] }), "pair.best").rows.map((r) => [r.who.join("+"), r.value]), [["a+b", 1], ["c+d", 0]]);
});

test("a trip still being played sets round records but no titles or trip totals", () => {
  const now = trip({ id: "t2", year: 2025, start: "2025-01-01", over: false, places: { a: 1 }, cards: [card("a", 1, flat(-1), { trip: "t2" })] });
  assert.deepEqual(short(now, "round.low"), ["a 54"]);
  for (const id of ["trip.toPar", "career.titles", "career.last", "trip.margin"]) assert.equal(rec(now, id).total, 0, id);
});

test("back-to-back titles and every record id used once", () => {
  const y = (id: string, year: number, places: Record<string, number>) => trip({ id, year, start: `${year}-01-01`, places });
  assert.equal(rec([y("t1", 2024, { a: 1 }), y("t2", 2025, { a: 1 })], "feat.backToBack").total, 1);
  assert.equal(rec([y("t1", 2024, { a: 1 }), y("t2", 2025, { b: 1 }), y("t3", 2026, { a: 1 })], "feat.backToBack").total, 0);
  const ids = tripRecords([trip()]).map((r) => r.id);
  assert.equal(new Set(ids).size, ids.length);
  assert.deepEqual(tripRecords([]).filter((r) => r.rows.length), []);
});

test("the same person by exact full name; never guessed", () => {
  const name = trip({ id: "t2", people: ["name:al smith", "name:al"], names: { "name:al smith": "Al Smith", "name:al": "Al" }, sideOf: { "name:al smith": 0, "name:al": 1 } });
  const [, merged] = samePeople([trip({ people: ["id1"], names: { id1: "Al Smith" }, sideOf: { id1: 0 } }), name]);
  assert.deepEqual(merged.people, ["id1", "name:al"]);
  assert.equal(courseKey("Mission Hills Country Club – Arnold Palmer Course"), courseKey("Mission Hills CC - Arnold Palmer"));
});

const imported = (over: Partial<ImportedTrip> = {}): ImportedTrip => ({
  name: "Old Trip", startDate: "2023-05-01", endDate: "2023-05-02", kind: "team", teamNames: ["Red", "Blue"], method: "Match play points",
  players: [{ id: "p1", name: "Al", team: 0 }, { id: "p2", name: "Cy", team: 1 }],
  rounds: [{ number: 1, course: "Home", date: "2023-05-01", format: "Singles", par: 72, holePars: PARS, points: 1 }],
  scores: [{ round: 1, player: "p1", total: 72, holes: PARS }, { round: 1, player: "p2", total: 73, holes: [5, ...PARS.slice(1)] }],
  matches: [{ round: 1, sides: [["p1"], ["p2"]], winner: 0, result: "1 up" }], ...over } as unknown as ImportedTrip);

test("imported trips: a card that doesn't add up is left out and reported", () => {
  const good = importedRecTrip("i1", imported(), {});
  assert.equal(good.cards.length, 2);
  assert.deepEqual(good.matches[0].margin, { up: 1, left: 0 });
  const fixes: Parameters<typeof importedRecTrip>[3] = [], bad = imported();
  bad.scores[1].total = 70;
  assert.deepEqual(importedRecTrip("i1", bad, {}, fixes).cards.map((c) => c.who), ["name:al"]);
  assert.equal(fixes[0].rule, "left-out");
});

// ---- Trips built in the app
const saved = { trip: { id: "L", name: "Live 2027", start_date: "2027-01-05", end_date: "2027-01-06" },
  members: [{ profileId: "a", displayName: "Al" }, { profileId: null, withdrawnProfileId: "c", displayName: "Cy" }, { profileId: null, displayName: "Not joined" }],
  rounds: [{ roundNumber: 1, playDate: "2027-01-05", courseName: "Home" }] } as unknown as SavedGolfTrip;
const live = (scores: Record<string, (number | null)[]>, submitted: string[], startHole?: number, putts?: number) => {
  const scoring = scoreCard(1, scores, startHole);
  for (const p of scoring.groups[0].players) p.submittedAt = submitted.includes(p.profileId) ? "2027-01-05T20:00:00Z" : null;
  if (putts !== undefined) for (const e of scoring.entries) e.putts = putts;
  scoring.pars = { pars: PARS, courseName: "Home" } as typeof scoring.pars;
  const input: ResultsInput = { players: ["a", "c"], teams: [["a"], ["c"]], rounds: [rules({ par: PARS })], matches: { 1: [{ a: ["a"], b: ["c"] }] }, scores: { 1: scoring }, strokes: {}, teamWin: "Points", individual: "Stroke Play", liveRound: null } as unknown as ResultsInput;
  return liveRecTrip(saved, input, tripResults(input), ["Red", "Blue"], false);
};

test("live trip: only submitted cards count, and a match once everyone in it has", () => {
  const half = live({ a: PARS, c: PARS.map((p) => p + 1) }, ["a"]);
  assert.deepEqual([half.cards.map((c) => c.who), half.matches.length], [["a"], 0]);
  const both = live({ a: PARS, c: PARS.map((p) => p + 1) }, ["a", "c"]);
  assert.equal(both.cards.length, 2);
  assert.deepEqual([both.matches[0].winner, both.matches[0].margin], [0, { up: 10, left: 8 }]);
  assert.deepEqual(both.people, ["a", "c"]); // a withdrawn player keeps their records; someone who never joined isn't counted
  assert.equal(short(both, "feat.win10and8").length, 1);
});

test("live trip: shotgun order, putts that are not possible, and half-played cards", () => {
  const t = live({ a: PARS, c: PARS }, ["a", "c"], 10, 4);
  assert.deepEqual([t.cards[0].holes[0].n, t.cards[0].holes[17].n], [10, 9]);
  assert.equal(t.cards[0].holes.find((h) => h.n === 4)!.putts, null); // 4 putts on a 3: not counted, never changed to a guess
  const halfway = live({ a: [...PARS.slice(0, 9), ...Array(9).fill(null)], c: PARS }, []);
  assert.deepEqual([halfway.cards, halfway.matches], [[], []]);
});

// ---- Opposites (docs/superpowers/specs/2026-12-23-records-opposites-design.md): worked out by hand
test("round opposites: worst first", () => {
  const t = trip({ cards: [card("a", 1, flat()), card("b", 1, at(0, { 1: 1, 18: -1 })), card("c", 1, flat(1)),
    card("d", 2, flat().slice(0, 9), { size: 9 }), card("d", 3, flat(1).slice(0, 9), { size: 9 })] });
  assert.deepEqual(short(t, "round.toParHigh"), ["c +18", "a E", "b E"]);
  assert.deepEqual(short(t, "round.frontHigh"), ["c 45", "b 37", "a 36"]);
  assert.deepEqual(short(t, "round.backHigh"), ["c 45", "a 36", "b 35"]);
  assert.deepEqual(short(t, "round.nineHoleHigh"), ["d 45 (+9)", "d 36 (E)"]);
  assert.deepEqual(short(t, "round.fewestBirdies"), ["a 0", "c 0", "b 1"]);
  assert.deepEqual(short(t, "round.fewestPars"), ["c 0", "b 16", "a 18"]);
  assert.deepEqual(short(t, "round.startWorst"), ["c +3", "b +1", "a E"]);
  assert.deepEqual(short(t, "round.finishWorst"), ["c +3", "a E", "b -1"]);
  assert.deepEqual(rec(t, "round.stretch3Worst").rows.map((r) => [r.who[0], r.text, r.holes]), [["c", "+3", [1, 2, 3]], ["b", "+1", [1, 2, 3]], ["a", "E", [1, 2, 3]]]);
  assert.deepEqual(short(t, "round.stretch6Worst")[0], "c +6");
  assert.deepEqual(short(t, "round.par3sWorst"), ["c +4", "a E", "b E"]);
  assert.deepEqual(short(t, "round.par5sWorst"), ["c +4", "a E", "b E"]);
});

test("hole opposites", () => {
  const t = trip({ cards: [card("a", 1, at(0, { 1: -2, 4: 2 })), card("a", 2, at(0, { 1: -2 })), card("b", 1, flat()), card("b", 2, flat())] });
  assert.equal(short(t, "hole.high3")[0], "a 5");
  assert.equal(rec(t, "hole.high4").rows[0].value, 4);
  assert.deepEqual(short(t, "hole.bestToPar"), ["a -2", "a -2"]);
  const worst = rec(t, "hole.ownedWorst").rows[0];
  assert.deepEqual([worst.who, worst.text, worst.holes], [["a"], "+1.00", [4]]); // a played the 4th at +2 and E
});

test("streak opposites stop where their partners stop", () => {
  const c = card("c", 1, flat());
  c.holes.forEach((h, i) => { h.fairway = i < 5 ? "left" : "center"; h.gir = i < 15; });
  const t = trip({ cards: [card("a", 1, at(0, { 3: 2, 4: 2, 5: 2 })), card("b", 1, flat(), { putts: 3 }), c] });
  assert.deepEqual(rec(t, "streak.doubles").rows[0].holes, [3, 4, 5]);
  assert.equal(rec(t, "streak.doublesTrip").rows[0].value, 3);
  assert.equal(rec(t, "streak.noBirdie").rows[0].value, 18);
  assert.deepEqual(short(t, "streak.threePutts"), ["b 18"]);
  assert.deepEqual(short(t, "streak.threePuttsTrip"), ["b 18"]);
  assert.deepEqual(rec(t, "streak.fairwaysMissed").rows[0].holes, [1, 2, 3, 5]); // the par 3 4th is skipped
  assert.deepEqual(rec(t, "streak.greensMissed").rows[0].holes, [16, 17, 18]);
  assert.equal(rec(t, "streak.greensMissedTrip").rows[0].value, 3);
});

test("tee and putting opposites keep their partners' minimums", () => {
  const tracked = (r: number) => { const c = card("a", r, flat(), { putts: 2 }); let fw = 0; c.holes.forEach((h, i) => { if (h.par! > 3) h.fairway = fw++ < 7 ? "center" : "left"; h.gir = i < 9; }); return c; };
  const t = trip({ cards: [1, 2, 3].flatMap((r) => [tracked(r), card("b", r, flat(), { putts: 1 })]) });
  assert.deepEqual(short(t, "putt.avgTripWorst"), ["a 36.0", "b 18.0"]);
  assert.deepEqual(short(t, "putt.avgWorst"), ["a 36.0", "b 18.0"]);
  assert.deepEqual(rec(trip({ cards: [card("a", 1, flat(), { putts: 2 })] }), "putt.avgWorst").rows, []); // under 3 rounds
  assert.deepEqual(short(t, "tee.fairwayPctTripWorst"), ["a 50%"]);
  assert.deepEqual(short(t, "tee.greenPctTripWorst"), ["a 50%"]);
  assert.deepEqual(short(t, "tee.fairwayPctWorst"), ["a 50%"]); // 42 drives: over the 40 needed
  assert.deepEqual(short(t, "tee.greenPctWorst"), ["a 50%"]); // 54 greens: just enough
  assert.deepEqual(rec(trip({ cards: [tracked(1), tracked(2)] }), "tee.greenPctWorst").rows, []); // 36 greens: not enough
  assert.ok(rec(t, "tee.scramblePctWorst"));
  assert.ok(rec(t, "putt.onGreensWorst"));
});

const rounds3 = (format = "Stroke Play") => [1, 2, 3].map((number) => ({ number, date: null, course: "Home", courseKey: "home", format, size: 18 as const, own: true }));
test("one-trip opposites: finishers only", () => {
  const t = trip({ rounds: rounds3(), cards: [1, 2, 3].flatMap((r) => [card("a", r, at(0, { 1: -1 })), card("b", r, r === 3 ? flat(3) : flat())]) });
  assert.deepEqual(short(t, "trip.toParHigh"), ["b +54", "a -3"]);
  assert.deepEqual(short(t, "trip.fewestBirdies"), ["b 0", "a 3"]);
  assert.deepEqual(short(t, "trip.fewestPars"), ["b 36", "a 51"]);
  assert.deepEqual(short(t, "trip.unsteady"), ["b E to +54", "a -1 to -1"]);
  assert.equal(rec(trip({ ...t, over: false }), "trip.fewestBirdies").total, 0); // a trip still being played
});

test("match opposites: worst first", () => {
  const m = (r: number, w: 0 | 1 | "halved", margin: RecMatch["margin"]) => match(r, ["a"], ["c"], w, margin);
  const blown = { ...m(2, 1, { up: 1, left: 0 }), holes: ([1, 1, -1, -1, -1, -1] as const).map((won, i) => ({ n: i + 1, won })) }; // a went 2 up and lost
  const t = trip({ rounds: rounds3("Singles"), matches: [m(1, "halved", null), blown, m(3, 0, { up: 1, left: 0 })] });
  assert.deepEqual(short(t, "streak.winless"), ["a 2"]);
  assert.deepEqual(short(t, "match.lostOn18"), ["a 1", "c 1"]);
  assert.deepEqual(short(t, "match.blownLead"), ["a 2 Up"]);
  assert.deepEqual(short(t, "trip.fewestMatchPoints"), ["a 1.5", "c 1.5"]);
  assert.deepEqual(short(t, "trip.matchRecordWorst"), ["a 1-1-1", "c 1-1-1"]);
  assert.deepEqual(short(t, "match.singlesWorst"), ["a 1-1-1", "c 1-1-1"]);
  const five = trip({ matches: [1, 2, 3, 4, 5].map((r) => match(r, ["a"], ["c"], r === 1 ? 0 : 1, { up: 1, left: 0 })) });
  assert.deepEqual(rec(five, "match.pctWorst").rows.map((r) => [r.who[0], r.value]), [["a", 0.2], ["c", 0.8]]);
});

test("career opposites", () => {
  const year = (id: string, y: number, a: number) => trip({ id, year: y, start: `${y}-01-01`, cards: [1, 2, 3].flatMap((r) => [card("a", r, at(0, { 1: a }), { trip: id }), card("b", r, at(0, { 1: 2, 2: 2 }), { trip: id })]) });
  const t = [year("t1", 2024, 1), year("t2", 2025, 3)];
  assert.deepEqual(short(t, "career.declined"), ["a 2.0 Shots"]);
  assert.deepEqual(short(t, "career.averageWorst"), ["b 76.0", "a 74.0"]);
  assert.deepEqual(short(t, "career.toParWorst"), ["b +4.0", "a +2.0"]);
  assert.deepEqual(short(t, "career.doubleRate"), ["b 2.00", "a 0.50"]);
  assert.deepEqual(short(t, "career.par4Worst"), ["a 4.20", "b 4.20"]); // 10 par 4s a card: b one 6 a card, a a 5 then a 7
});

test("team, course and field opposites", () => {
  const four = trip({ cards: [card("a", 1, flat()), card("b", 1, flat()), card("c", 1, flat(1)), card("d", 1, flat(1))], matches: [match(1, ["a", "b"], ["c", "d"], 0, { up: 10, left: 8 })] });
  assert.deepEqual(short(four, "team.bestBallHigh"), ["c+d 90 (+18)", "a+b 72 (E)"]);
  const field = trip({ cards: [card("a", 1, at(0, { 1: 2 })), card("b", 1, at(0, { 1: 2, 2: 3 })), card("c", 1, flat()), card("d", 1, flat())] });
  assert.deepEqual(rec(field, "field.doubles").rows.map((r) => r.text), ["3"]);
  const home = trip({ cards: [card("a", 1, at(0, { 1: 2 })), card("a", 2, at(0, { 1: 2, 2: 2 })), card("b", 1, flat()), card("b", 2, flat())] });
  assert.deepEqual(rec(home, "course.ownedWorst").rows.map((r) => [r.who[0], r.text]), [["a", "+3.00"], ["b", "E"]]);
  assert.ok(rec(four, "team.altShotHigh"));
});

test("losing-team years: a trip the player missed or with no teams breaks the run", () => {
  const teams = (winner: 0 | 1) => ({ names: ["Red", "Blue"] as [string, string], totals: [1, 2] as [number, number], winner, byStrokes: false, rounds: [] });
  const y = (id: string, year: number, over: Partial<RecTrip>) => trip({ id, year, start: `${year}-01-01`, teams: teams(1), ...over });
  const t = [y("t1", 2023, {}), y("t2", 2024, {}), y("t3", 2025, { people: ["b", "c", "d"], sideOf: { b: 0, c: 1, d: 1 } }), y("t4", 2026, { teams: null }), y("t5", 2027, {})];
  assert.deepEqual(short(t, "streak.teamYearsLost"), ["b 3", "a 2"]); // a sat out 2025; nobody "lost" 2026
  assert.deepEqual(short(t, "streak.teamYears"), ["c 3", "d 3"]);
});

test("the other worst records, by hand", () => {
  const t = trip({ cards: [card("a", 1, at(0, { 1: 1, 2: 2, 4: 1 })), card("b", 1, flat())] });
  assert.deepEqual(short(t, "round.par4sWorst"), ["a +1", "b E"]);
  assert.deepEqual(short(t, "hole.high5")[0], "a 7");
  const net = trip({ cards: [{ ...card("a", 1, flat()), handicap: 10 }, { ...card("b", 1, flat(1)), handicap: 20 }] });
  assert.deepEqual(short(net, "round.netHigh"), ["b 70", "a 62"]);
  const career = trip({ cards: [1, 2].flatMap((r) => [card("a", r, at(0, { 4: 1, 2: 1 })), card("b", r, flat())]) });
  assert.deepEqual(rec(career, "career.par3Worst").rows, []); // 8 par 3s each: under the 12 needed
  const four = trip({ matches: [1, 2].map((r) => match(r, ["a", "b"], ["c", "d"], 1, { up: 1, left: 0 })) });
  assert.deepEqual(rec(four, "match.fourballWorst").rows.map((r) => [r.who[0], r.text]), [["a", "0-2"], ["b", "0-2"], ["c", "2-0"], ["d", "2-0"]]);
});

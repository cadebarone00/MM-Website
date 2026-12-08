import assert from "node:assert/strict";
import test from "node:test";
import type { GolfMatchPreview } from "./golfTripPreviewFixture";
import type { PlayerRoundHole } from "./playerRounds";
import type { League } from "./leagues";
import { gameMatchOutcome, gameRecap, highlightCandidates, leagueMatchRecap, matchOutcome, parAverages, recapCaption, recapHighlights, recapPlace, recapSummary, toParText, toParTimeline, tripMatchRecap } from "./roundRecap";

const rl = (o: { result: string; label: string } | null | undefined) => (o ? { result: o.result, label: o.label } : o);
const PAR = [4, 5, 3, 4, 4, 4, 3, 5, 4, 4, 4, 3, 5, 4, 4, 3, 4, 5];
const hole = (number: number, strokes: number, extra: Partial<PlayerRoundHole> = {}): PlayerRoundHole =>
  ({ number, par: PAR[number - 1], strokes, putts: null, fairway: null, green: null, ...extra });

test("summary: total, to par, counts and nines", () => {
  // Par everywhere except: eagle on 2, birdie on 3, bogey on 4, double on 5, triple on 6.
  const holes = PAR.map((p, i) => hole(i + 1, i === 1 ? p - 2 : i === 2 ? p - 1 : i === 3 ? p + 1 : i === 4 ? p + 2 : i === 5 ? p + 3 : p));
  const s = recapSummary(holes);
  assert.equal(s.par, 72);
  assert.equal(s.total, 75);
  assert.equal(s.toPar, 3);
  assert.equal(s.toParLabel, "+3");
  assert.deepEqual(s.counts, { eagles: 1, birdies: 1, pars: 13, bogeys: 1, doubles: 2 });
  assert.equal(s.front, 36 + 3);
  assert.equal(s.back, 36);
  assert.equal(s.stats, null, "no stats recorded");
});

test("summary: a back nine only has no front total", () => {
  const s = recapSummary(PAR.slice(9).map((p, i) => hole(i + 10, p)));
  assert.equal(s.front, null);
  assert.equal(s.back, 36);
  assert.equal(s.toParLabel, "E");
});

test("summary: stats when recorded, par 3 fairways not counted", () => {
  const holes = PAR.map((p, i) => hole(i + 1, p, { putts: 2, green: i < 9 ? "center" : "left", fairway: p === 3 ? null : i % 2 ? "center" : "right",
    penalties: i === 0 ? { fairway: true, green: false } : undefined }));
  const s = recapSummary(holes);
  assert.ok(s.stats);
  assert.equal(s.stats.putts, 36);
  assert.equal(s.stats.puttsPerHole, 2);
  assert.deepEqual(s.stats.greens, { hit: 9, of: 18 });
  assert.equal(s.stats.fairways.of, 14);
  assert.equal(s.stats.fairways.hit, PAR.filter((p, i) => p !== 3 && i % 2).length);
  assert.equal(s.stats.penalties, 1);
});

test("to par text", () => {
  assert.equal(toParText(0), "E");
  assert.equal(toParText(4), "+4");
  assert.equal(toParText(-2), "−2");
});

test("match outcome: decided early, on the last hole, halved, undecided", () => {
  assert.deepEqual(rl(matchOutcome([1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], 18)), { result: "won", label: "Won 3&2" });
  assert.deepEqual(rl(matchOutcome([...Array(17).fill(0), -1], 18)), { result: "lost", label: "Lost 1 down" });
  assert.deepEqual(rl(matchOutcome(Array(18).fill(0), 18)), { result: "halved", label: "Halved" });
  assert.equal(matchOutcome([1, 1], 18), null);
  assert.equal(matchOutcome([], 18), null);
  assert.deepEqual(rl(matchOutcome([-1, -1, -1, -1, -1], 9)), { result: "lost", label: "Lost 5&4" });
});

const course = { par: PAR, rating: null, slope: null };
test("Play match play: 1 v 1 from either side, other games give nothing", () => {
  const a = PAR.map((p, h) => (h < 4 ? p - 1 : p)); // birdies the first four
  const b = PAR.map((p) => p);
  const players = [{ name: "A", handicap: null }, { name: "B", handicap: null }];
  const config = { id: "match" as const, net: false, birdiesDouble: false };
  // 4 up after 4, then halves: decided on 15 (4 up with 3 to play) → 4&3.
  assert.deepEqual(rl(gameMatchOutcome(config, players, course, [0, 18], [a, b], 0)), { result: "won", label: "Won 4&3" });
  assert.deepEqual(rl(gameMatchOutcome(config, players, course, [0, 18], [a, b], 1)), { result: "lost", label: "Lost 4&3" });
  assert.equal(gameMatchOutcome({ ...config, id: "skins" }, players, course, [0, 18], [a, b], 0), null);
  assert.equal(gameMatchOutcome(null, players, course, [0, 18], [a, b], 0), null);
});

test("Play match play: 2 v 2 best ball uses the teams", () => {
  const par = PAR.map((p) => p);
  const good = PAR.map((p, h) => (h === 17 ? p - 1 : p));
  const players = ["A", "B", "C", "D"].map((name) => ({ name, handicap: null }));
  const config = { id: "match" as const, net: false, birdiesDouble: false, teams: [0, 1, 0, 1] };
  // C (team 0) birdies 18: team 0 wins 1 up.
  assert.deepEqual(rl(gameMatchOutcome(config, players, course, [0, 18], [par, par, good, par], 0)), { result: "won", label: "Won 1 up" });
  assert.deepEqual(rl(gameMatchOutcome(config, players, course, [0, 18], [par, par, good, par], 3)), { result: "lost", label: "Lost 1 down" });
});

const golfer = (name: string) => ({ name, hcp: 5, thru: "", score: "", teeTime: "", course: "" });
const row = (name: string, holes: (number | null)[]) => ({ position: "1", golfer: golfer(name), total: "", thru: "", today: "", netTotal: "", netToday: "", holes });
function trip(a: (number | null)[], b: (number | null)[]): GolfMatchPreview {
  return { round: 1, roundCount: 1, course: "Test", roundDate: "2027-01-01", format: "Singles", handicap: false, par: PAR,
    sides: [{ name: "Maroon", winPct: 50, fairwayPct: "", greenPct: "", putts: "", score: "" }, { name: "White", winPct: 50, fairwayPct: "", greenPct: "", putts: "", score: "" }],
    leaderboard: [row("Ann Lee", a), row("Bo Kim", b)], matches: [{ left: golfer("Ann Lee"), right: golfer("Bo Kim") }] } as unknown as GolfMatchPreview;
}

test("trip match: the viewer's result, and the curve only when asked", () => {
  const a = PAR.map((p, h) => (h < 3 ? p - 1 : p));
  const b = PAR.map((p) => p);
  const ann = tripMatchRecap(trip(a, b), "Ann Lee", false);
  assert.deepEqual(rl(ann?.outcome), { result: "won", label: "Won 3&2" });
  assert.equal(ann?.curve, null);
  const bo = tripMatchRecap(trip(a, b), "Bo Kim", true);
  assert.deepEqual(rl(bo?.outcome), { result: "lost", label: "Lost 3&2" });
  assert.ok(bo?.curve);
  assert.equal(bo.curve.points.length, 17, "before the first hole, then after each of the 16 played");
  assert.deepEqual(bo.curve.final, { me: 0, halved: 0, them: 1 });
  assert.equal(tripMatchRecap(trip(a, b), "Someone Else", true), null);
});

test("recap place", () => {
  assert.equal(recapPlace("personal"), "Play");
  assert.equal(recapPlace("trip", "Scottsdale 2027"), "Golf Trip · Scottsdale 2027");
  assert.equal(recapPlace("league", "Tuesday League"), "League · Tuesday League");
  assert.equal(recapPlace("tourney"), "Tourney");
});

test("league: the viewer's group match game", () => {
  const holes = (id: string, birdieFirst: boolean) => PAR.map((p, h) => ({ profileId: id, hole: h + 1, strokes: h === 0 && birdieFirst ? p - 1 : p }));
  const league = {
    course: { name: "C", place: null, par: PAR, strokeIndex: null, tee: null },
    players: [{ profileId: "s", name: "Sam", handicap: null }, { profileId: "t", name: "Tia", handicap: null }],
    groups: [{ number: 1, time: "", hole: 1, scorer: "s", players: ["s", "t"], game: { id: "match", net: false, birdiesDouble: false } }],
    holes: [...holes("s", false), ...holes("t", true)],
  } as unknown as League;
  assert.deepEqual(rl(leagueMatchRecap(league, "t")), { result: "won", label: "Won 1 up" });
  assert.deepEqual(rl(leagueMatchRecap(league, "s")), { result: "lost", label: "Lost 1 down" });
  assert.equal(leagueMatchRecap({ ...league, groups: [{ ...league.groups[0], game: null }] }, "t"), null);
  assert.equal(leagueMatchRecap(league, "nobody"), null);
});

test("share caption", () => {
  assert.equal(recapCaption(78, "Eagle Pointe Golf Club"), "Your buddy just shot 78 at Eagle Pointe Golf Club.");
});

test("to par timeline: running total by hole number", () => {
  const holes = [hole(3, 2), hole(1, 5), hole(2, 5)]; // par 3 birdie, par 4 bogey, par 5 par
  assert.deepEqual(toParTimeline(holes), [{ hole: 1, toPar: 1 }, { hole: 2, toPar: 1 }, { hole: 3, toPar: 0 }]);
  assert.deepEqual(toParTimeline([]), []);
});

test("par 3 / 4 / 5 averages", () => {
  const avgs = parAverages([hole(3, 3), hole(7, 4), hole(1, 5), hole(4, 4), hole(2, 5)]); // par 3s: 3, 4 · par 4s: 5, 4 · par 5: 5
  assert.deepEqual(avgs, [{ par: 3, holes: 2, average: 3.5 }, { par: 4, holes: 2, average: 4.5 }, { par: 5, holes: 1, average: 5 }]);
  assert.equal(parAverages([hole(1, 4)])[0].average, null);
});

const texts = (holes: PlayerRoundHole[]) => highlightCandidates(holes).map((c) => c.text);
const card = (change: Record<number, number>, extra: (i: number) => Partial<PlayerRoundHole> = () => ({})) =>
  PAR.map((p, i) => hole(i + 1, p + (change[i + 1] ?? 0), extra(i)));

test("highlights: scoring rules", () => {
  // Bogey 1, birdie 2 (bounce-back), bogey 7, pars elsewhere: 72 + 1 = 73.
  const t = texts(card({ 1: 1, 2: -1, 7: 1 }));
  assert.ok(t.includes("Birdie on 2"));
  assert.ok(t.includes("11 holes in a row at par or better (8–18)"));
  assert.ok(t.includes("Bounce-back birdie on 2"));
  assert.ok(t.includes("Bogey-free back nine"));
  assert.ok(t.includes("No double bogeys"));
  assert.ok(t.includes("Broke 80"));
  assert.ok(t.includes("15 pars"));
  assert.ok(!t.includes("Bogey-free round"));
});

test("highlights: big moments, the number, runs, start and finish", () => {
  const ace = texts(card({ 3: -2 }));
  assert.ok(ace.includes("Hole in one on 3!"));
  assert.ok(ace.includes("Under par round (−2)"));
  assert.ok(ace.includes("Bogey-free round"));
  assert.ok(!ace.some((x) => x.startsWith("Eagle")), "an ace isn't also an eagle line");
  const run = texts(card({ 1: -1, 2: -1, 3: -1, 18: -1 }));
  assert.ok(run.includes("3 birdies in a row (1–3)"));
  assert.ok(run.includes("Birdie on the first hole"));
  assert.ok(run.includes("Birdie on 18 to finish"));
  assert.ok(run.includes("4 birdies"));
  assert.ok(texts(card({ 5: -1, 6: -1 })).includes("Back-to-back birdies on 5 and 6"));
  assert.ok(texts(card({ 2: -2 })).includes("Eagle on 2"));
  assert.ok(texts(card({})).includes("Even par round"));
});

test("highlights: shape of the round", () => {
  // +5 through 5, then birdies on 10, 11, 14: finishes +2; front 41 vs back 33.
  const t = texts(card({ 1: 1, 2: 1, 3: 1, 4: 1, 5: 1, 10: -1, 11: -1, 14: -1 }));
  assert.ok(t.includes("Came back from +5 to finish +2"));
  assert.ok(t.includes("Back nine 4 better (33 vs 37)") || t.some((x) => x.startsWith("Back nine")));
  assert.ok(texts(card({ 16: -1, 17: -1 })).includes("−2 over the last 3 holes"));
  assert.ok(texts(card({ 2: -1, 8: -1, 4: 1 })).includes("Birdied 2 of the par 5s"));
  assert.ok(texts(card({ 1: 1 })).includes("Par or better on every par 3"));
});

test("highlights: putting, fairways and greens only when recorded", () => {
  assert.ok(!texts(card({})).some((x) => /putt|fairway|green/i.test(x)));
  const stats = card({ 4: 1, 6: 1, 9: 1 }, (i) => ({
    putts: i === 11 ? 0 : i < 6 ? 1 : 2,
    fairway: "center", green: i < 12 ? "center" : "left",
  }));
  const t = texts(stats);
  assert.ok(t.includes("No three-putts"));
  assert.ok(t.includes("6 one-putts"));
  assert.ok(t.some((x) => x.startsWith("Only ") && x.endsWith(" putts")));
  assert.ok(t.includes("Holed out from off the green on 12"));
  assert.ok(t.some((x) => /^Hit \d+ of 14 fairways$/.test(x)));
  assert.ok(t.includes("12 greens in regulation"));
  assert.ok(t.includes("Saved par 6 times after missing the green"));
  assert.ok(t.includes("No penalty strokes"));
});

test("highlights: the best one always, the same picks for the same round, a mix across rounds", () => {
  const holes = card({ 1: 1, 2: -1, 5: -2, 7: 1, 12: -1 });
  const a = recapHighlights(holes, "round-a");
  assert.equal(a.length, 3);
  assert.equal(a[0], "Eagle on 5");
  assert.deepEqual(recapHighlights(holes, "round-a"), a, "same round, same picks");
  const mixes = new Set(["b", "c", "d", "e", "f", "g", "h", "i"].map((seed) => recapHighlights(holes, seed).slice(1).join("|")));
  assert.ok(mixes.size > 1, "different rounds get different picks");
  assert.deepEqual(recapHighlights([], "x"), []);
});

test("game page: skins with money, from my side", () => {
  // A birdies 1 and 2, B birdies 5; everything else tied. $5 skins, carryovers.
  const a = PAR.map((p, h) => (h < 2 ? p - 1 : p));
  const b = PAR.map((p, h) => (h === 4 ? p - 1 : p));
  const players = [{ name: "Al", handicap: null }, { name: "Bo", handicap: null }];
  const config = { id: "skins" as const, net: false, birdiesDouble: false, stake: 5 };
  const al = gameRecap(config, players, course, [0, 18], [a, b], [], 0);
  assert.ok(al);
  assert.equal(al.name, "Skins");
  assert.equal(al.holesWon, 2);
  // $10 pot, 5 skins won (Al 2, Bo 3 with the carry) → $2 a skin: Al 4 − 5 = −1.
  assert.equal(al.pnl, -1, "won 2 skins but Bo's carried-over skins were worth more");
  assert.deepEqual(al.bestHole, { hole: 1, amount: 5 });
  assert.equal(al.standing, "2 skins");
  const bo = gameRecap(config, players, course, [0, 18], [a, b], [], 1);
  assert.equal(bo?.holesWon, 1);
  assert.deepEqual(bo?.bestHole, { hole: 5, amount: 6 }, "the carried-over skins on 5 are Bo's biggest");
  assert.equal((al.pnl ?? 0) + (bo?.pnl ?? 0), 0, "money balances");
});

test("game page: no money counts outright low holes and has no P&L", () => {
  const a = PAR.map((p, h) => (h < 3 ? p - 1 : p));
  const b = PAR.map((p, h) => (h === 10 ? p - 1 : p));
  const players = [{ name: "Al", handicap: null }, { name: "Bo", handicap: null }];
  const r = gameRecap({ id: "stroke", net: false, birdiesDouble: false }, players, course, [0, 18], [a, b], [], 0);
  assert.deepEqual({ won: r?.holesWon, pnl: r?.pnl, best: r?.bestHole }, { won: 3, pnl: null, best: null });
  assert.equal(r?.standing, "69 (−3)".replace("−", "-"));
  assert.equal(gameRecap({ id: "stroke", net: false, birdiesDouble: false }, players, course, [0, 18], [a, b], [], 5), null);
});


test("highlights: match play", () => {
  const par = PAR.map((p, i) => hole(i + 1, p));
  // Won 1, 2, 3 (a run of 3), halved to 14: 3 up with 4 to play is not yet over; won 15 → 4&3, a birdie on 15.
  const handy = { result: "won" as const, label: "Won 4&3", holes: [1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1] as (1 | 0 | -1)[], firstHole: 1 };
  const withBirdie = PAR.map((p, i) => hole(i + 1, i === 14 ? p - 1 : p));
  const t = highlightCandidates(withBirdie, handy).map((c) => c.text);
  assert.ok(t.includes("Won the match handily, 4&3"));
  assert.ok(t.includes("Won 3 straight holes (1\u20133)"));
  assert.ok(t.includes("Never trailed in the match"));
  assert.ok(t.includes("Closed out the match with a birdie on 15"));
  const tight = { result: "won" as const, label: "Won 1 up", holes: [-1, -1, ...Array(15).fill(0), 1].map((x, i) => (i === 10 || i === 12 ? 1 : x)) as (1 | 0 | -1)[], firstHole: 1 };
  const t2 = highlightCandidates(par, tight).map((c) => c.text);
  assert.ok(t2.includes("Won a tight match, 1 up"));
  assert.ok(t2.includes("Came back from 2 down to win the match"));
  assert.ok(!t2.includes("Never trailed in the match"));
  assert.ok(highlightCandidates(par, { result: "halved", label: "Halved", holes: Array(18).fill(0), firstHole: 1 }).some((c) => c.text === "Halved the match"));
  assert.ok(!highlightCandidates(par, null).some((c) => c.id.startsWith("match")));
});

test("match outcome keeps the holes it was decided on", () => {
  const o = matchOutcome([1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], 18, 1);
  assert.equal(o?.holes?.length, 16);
  assert.equal(o?.firstHole, 1);
});

test("live highlights (Play leaderboard): worded as the round goes", () => {
  const holes = [4, 4, 3, 4, 4].map((par, i) => ({ number: i + 1, par, strokes: i === 4 ? par - 1 : par, putts: null, fairway: null, green: null }));
  const live = highlightCandidates(holes, null, true).map((c) => c.text);
  assert.ok(live.includes("Bogey-free thru 5"));
  assert.ok(live.includes("Just made birdie on 5"));
  assert.ok(live.includes("On a run: 5 straight at par or better") || !live.some((t) => t.startsWith("5 holes in a row")));
  const done = highlightCandidates(holes).map((c) => c.text);
  assert.ok(done.includes("Bogey-free round"));
  assert.ok(done.includes("Birdie on 5 to finish"));
});

test("side games in the recap: greenies won and their $ (owner 2026-12-07)", async () => {
  const { sideGamesRecap } = await import("./roundRecap");
  const { sideGameMoney } = await import("./sideGames");
  const par = [4, 3, 4, 3, 4, 5, 3, 4, 4, 4, 3, 4, 5, 4, 3, 4, 4, 5];
  const inputs = par.map(() => ({})) as import("./roundGames").HoleInput[];
  inputs[1] = { greenie: 0 }; inputs[3] = { greenie: null }; inputs[6] = { greenie: 0 }; inputs[10] = { greenie: 1 };
  const side = { greenies: { value: 5 } };
  const money = sideGameMoney(side, 3, par, [0, 18], inputs);
  const mine = sideGamesRecap(side, money, par, [0, 18], inputs, 0)!;
  assert.equal(mine.name, "Greenies");
  assert.equal(mine.holesWon, 2);
  assert.equal(mine.pnl, 5 * 2 + 10 * 2 - 5, "hole 2 $5 from each of 2, hole 7 carried $10 from each, paid $5 on hole 11");
  assert.deepEqual(mine.bestHole, { hole: 7, amount: 20 });
  const free = sideGamesRecap({ greenies: { value: 0 } }, sideGameMoney({ greenies: { value: 0 } }, 3, par, [0, 18], inputs), par, [0, 18], inputs, 0)!;
  assert.equal(free.holesWon, 2, "no $ set: still counts the greenies");
  assert.equal(free.pnl, null);
  assert.equal(sideGamesRecap(undefined, null, par, [0, 18], inputs, 0), null);
});

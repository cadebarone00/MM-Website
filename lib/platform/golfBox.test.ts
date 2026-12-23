import { test } from "node:test";
import assert from "node:assert/strict";
import type { GolfLeaderboardEntry, GolfMatchPairing, GolfMatchPreview } from "./golfTripPreviewFixture.ts";
import { golfBox, type GolfBoxInput } from "./golfBox.ts";

const golfer = (name: string, thru = "") => ({ name, hcp: 0, thru, score: "", teeTime: "", course: "North" });
const row = (name: string, thru: string, today: string): GolfLeaderboardEntry =>
  ({ position: "1", golfer: golfer(name, thru), total: today, thru, today, netTotal: today, netToday: today, holes: Array(18).fill(null) });
const pairing = (round: number, left: string[], right: string[], over: Partial<GolfMatchPairing> = {}, thru = ""): GolfMatchPairing => ({
  round, left: { golfers: left.map((n) => golfer(n, thru)), thru }, right: { golfers: right.map((n) => golfer(n, thru)), thru },
  gross: null, net: null, ...over });

// A 4-day trip, one round a day (round n on Apr 21 + n), a Fourball team match + a Stroke Play individual comp.
const ROUNDS = [1, 2, 3, 4].map((n) => ({ number: n, date: `2027-04-2${1 + n}`, course: `Course ${n}` }));
const values = (over: Record<string, unknown> = {}) => ({ dayCount: 4, roundsPerDay: { 0: 1, 1: 1, 2: 1, 3: 1 },
  localCompetitionType: { individual: "Stroke Play", team: "2 Teams" }, compFormats: { "1-0": { format: "Fourball" } }, compRounds: {}, ...over });
const input = (over: Partial<GolfBoxInput> & { matches?: GolfMatchPairing[]; leaderboard?: GolfLeaderboardEntry[] } = {}): GolfBoxInput => {
  const { matches = [pairing(2, ["Cade Barone", "Cam Latto"], ["Jake Miller", "Ty Smith"])], leaderboard = [], ...rest } = over;
  return { today: "2027-04-23", viewerName: "Cade Barone", structure: { team: true, individual: true }, rounds: ROUNDS,
    myTees: [{ round: 2, time: "15:30" }, { round: 3, time: "09:00" }], started: false,
    match: { round: 2, scoring: "Gross", matches, leaderboard, par: Array(18).fill(4), sides: [] } as unknown as GolfMatchPreview,
    values: values(), basis: { startDate: "2027-04-22", endDate: "2027-04-25", rounds: [] }, ...rest };
};

test("two comps same round: match then indi, one tee time", () => {
  const box = golfBox(input());
  assert.equal(box.state, "today");
  assert.equal(box.round, 2);
  assert.equal(box.course, "Course 2");
  assert.equal(box.teeTime, "15:30");
  assert.equal(box.phase, "before");
  assert.deepEqual(box.sections.map((s) => s.kind), ["match", "indi"]);
  const [m, indi] = box.sections;
  assert.ok(m.kind === "match" && indi.kind === "indi");
  // Like the Golf tab match box (owner 2026-12-16): team 1 left, team 2 right, MATCH n, no score before it starts.
  assert.equal(m.number, 1);
  assert.deepEqual([m.view.left.names, m.view.right.names], [["Cade Barone", "Cam Latto"], ["Jake Miller", "Ty Smith"]]);
  assert.equal(m.view.status.kind, "tee");
  assert.deepEqual([indi.round, indi.format], ["Round 2/4", "Stroke Play"]);
});

test("stableford indi names itself", () => {
  const box = golfBox(input({ values: values({ localCompetitionType: { individual: "Stableford", team: null } }), matches: [] }));
  assert.deepEqual(box.sections.map((s) => s.kind), ["indi"]);
  assert.equal(box.sections[0].kind === "indi" && box.sections[0].format, "Stableford");
});

test("round taken out of the competition: no sections, not counted", () => {
  const out = values({ compRounds: { "0-0": false } });
  const today = golfBox(input({ values: out }));
  assert.equal((today.sections.find((s) => s.kind === "indi") as { round: string }).round, "Round 1/3");
  const outRound = golfBox(input({ values: values({ compRounds: { "1-0": false } }) }));
  assert.equal(outRound.round, 2);
  assert.deepEqual(outRound.sections, []);
});

test("live: THRU in the middle, the score on the leading side", () => {
  const box = golfBox(input({ started: true, matches: [pairing(2, ["Cade Barone", "Cam Latto"], ["Jake Miller", "Ty Smith"], { gross: { leader: "left", up: 2 } }, "Thru 11")],
    leaderboard: [row("Cade Barone", "11", "-3")] }));
  assert.equal(box.phase, "live");
  const m = box.sections[0];
  assert.ok(m.kind === "match");
  assert.equal(m.view.status.kind, "thru");
  assert.equal(m.view.leader, "left");
  assert.ok(m.view.left.score && !m.view.right.score);
});

test("no match picked yet: awaiting Match Selection with its time", () => {
  const box = golfBox(input({ matches: [], values: values({ matchChoices: undefined }) }));
  assert.equal(box.sections[0].kind, "awaiting");
});

test("a team format with no matches (Counting Scores) is not awaiting", () => {
  const box = golfBox(input({ matches: [], values: values({ compFormats: { "1-0": { format: "Counting Scores", count: 4 } } }) }));
  assert.equal(box.sections[0].kind, "team");
});

test("not playing today: next round", () => {
  const box = golfBox(input({ myTees: [{ round: 3, time: "09:00" }], matches: [] }));
  assert.equal(box.state, "next");
  assert.equal(box.round, 3);
  assert.equal(box.date, "2027-04-24");
  assert.equal(box.teeTime, "09:00");
});

test("nothing left", () => {
  const box = golfBox(input({ today: "2027-04-26", myTees: [], matches: [] }));
  assert.equal(box.state, "none");
  assert.deepEqual(box.sections, []);
});

test("tee time not set", () => {
  assert.equal(golfBox(input({ myTees: [{ round: 2, time: null }] })).teeTime, null);
});

test("no viewer: none", () => {
  assert.equal(golfBox(input({ viewerName: null })).state, "none");
});

test("no dots", () => {
  assert.ok(!JSON.stringify(golfBox(input())).includes("·"));
});

test("seated in a live group but not on the tee sheet: still today's round (review fix)", () => {
  const box = golfBox(input({ myTees: [], matches: [], seatedRound: 2 }));
  assert.equal(box.state, "today");
  assert.equal(box.round, 2);
});

test("team comp with no pairing shows my team (review fix)", () => {
  const box = golfBox(input({ matches: [], myTeam: "Team Gold", values: values({ compFormats: { "1-0": { format: "Counting Scores", count: 4 } } }) }));
  const team = box.sections.find((s) => s.kind === "team");
  assert.ok(team && team.kind === "team");
  assert.equal(team.team, "Team Gold");
});

// Round Moments: Post Round hold, Between Rounds note, waiting on my own card.
test("waiting: the next round is turned on while my card is out", () => {
  const box = golfBox(input({ started: true, matches: [pairing(2, ["Cade Barone", "Cam Latto"], ["Jake Miller", "Ty Smith"], { gross: { leader: "left", up: 2 } }, "Thru 11")],
    leaderboard: [row("Cade Barone", "11", "-3")], moments: { nowMs: Date.parse("2027-04-23T12:00:00"), myRound: { number: 2, submittedAt: null }, turnedOn: [2, 3] } }));
  assert.equal(box.phase, "live");
  assert.equal(box.note, "Round 3 is live. It opens when you submit Round 2.");
  const mine = golfBox(input({ started: true, matches: [pairing(2, ["Cade Barone", "Cam Latto"], ["Jake Miller", "Ty Smith"], { gross: { leader: "left", up: 2 } }, "Thru 11")],
    leaderboard: [row("Cade Barone", "11", "-3")], moments: { nowMs: 0, myRound: { number: 2, submittedAt: null }, turnedOn: [2] } }));
  assert.equal(mine.note, null, "next round not on yet");
});

test("two rounds today: Post Round holds 60 min after I submit, then Up next with the tee time", () => {
  const rounds = [...ROUNDS.slice(0, 2), { number: 3, date: "2027-04-23", course: "Course 3" }, ROUNDS[3]];
  const done = { started: true, rounds, matches: [] as GolfMatchPairing[], leaderboard: [row("Cade Barone", "F", "-1")], myTees: [{ round: 2, time: "08:00" }, { round: 3, time: "13:40" }] };
  const at = (local: string) => golfBox(input({ ...done, moments: { nowMs: Date.parse(local), myRound: { number: 2, submittedAt: new Date(Date.parse("2027-04-23T12:00:00")).toISOString() }, turnedOn: [2] } }));
  const hold = at("2027-04-23T12:30:00");
  assert.deepEqual([hold.round, hold.phase, hold.note], [2, "final", null], "Post Round");
  const after = at("2027-04-23T13:05:00");
  assert.deepEqual([after.round, after.phase, after.note], [3, "before", "Up next at 1:40 PM"], "Between Rounds");
});

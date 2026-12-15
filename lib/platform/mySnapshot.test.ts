import { test } from "node:test";
import assert from "node:assert/strict";
import type { GolfLeaderboardEntry, GolfMatchPairing, GolfMatchPreview } from "./golfTripPreviewFixture.ts";
import { mySnapshot, type MySnapshotInput } from "./mySnapshot.ts";

const golfer = (name: string, thru = "") => ({ name, hcp: 0, thru, score: "", teeTime: "", course: "North" });
const row = (name: string, thru: string, today: string, netToday = today): GolfLeaderboardEntry =>
  ({ position: "1", golfer: golfer(name, thru), total: today, thru, today, netTotal: netToday, netToday, holes: Array(18).fill(null) });
const pairing = (round: number, left: string[], right: string[], over: Partial<GolfMatchPairing> = {}, thru = ""): GolfMatchPairing => ({
  round, left: { golfers: left.map((n) => golfer(n, thru)), thru }, right: { golfers: right.map((n) => golfer(n, thru)), thru },
  gross: null, net: null, ...over });
const input = (over: Partial<MySnapshotInput> & { matches?: GolfMatchPairing[]; leaderboard?: GolfLeaderboardEntry[]; round?: number; scoring?: "Gross" | "Net" | "Both" } = {}): MySnapshotInput => {
  const { matches = [], leaderboard = [], round = 2, scoring = "Gross", ...rest } = over;
  return { today: "2027-04-23", viewerName: "Cade Barone", structure: { team: true, individual: false },
    rounds: [{ number: 2, date: "2027-04-23", course: "Pine Needles", format: "Singles" }], myTees: [{ round: 2, time: "13:30" }],
    match: { round, scoring, matches, leaderboard } as unknown as GolfMatchPreview, ...rest };
};

test("a match going: me 2 UP thru 11, opponent named, the course, my side", () => {
  const snap = mySnapshot(input({ matches: [pairing(2, ["Cade Barone"], ["Nate Poe"], { gross: { leader: "left", up: 2 } }, "Thru 11")] }))!;
  assert.deepEqual([snap.kind, snap.phase, snap.main, snap.sub, snap.me, snap.them, snap.course, snap.lead, snap.mySide, snap.matchIndex],
    ["match", "live", "2 UP", "THRU 11", "Cade Barone", "Nate Poe", "Pine Needles", "me", 0, 0]);
  assert.equal(snap.label, "Round 2 · Singles");
});

test("a match going: I'm the right side and behind → 1 DOWN, lead them, my side 1", () => {
  const snap = mySnapshot(input({ matches: [pairing(2, ["Nate Poe"], ["Cade Barone"], { gross: { leader: "left", up: 1 } }, "Thru 6")] }))!;
  assert.deepEqual([snap.main, snap.lead, snap.mySide, snap.me, snap.them], ["1 DOWN", "them", 1, "Cade Barone", "Nate Poe"]);
});

test("all square thru 5", () => {
  const snap = mySnapshot(input({ matches: [pairing(2, ["Cade Barone"], ["Nate Poe"], { gross: { leader: null, up: 0 } }, "Thru 5")] }))!;
  assert.deepEqual([snap.main, snap.sub, snap.lead], ["ALL SQUARE", "THRU 5", null]);
});

test("a finished match: WON / LOST / HALVED with the result", () => {
  const won = mySnapshot(input({ matches: [pairing(2, ["Cade Barone"], ["Nate Poe"], { gross: { leader: "left", up: 3 }, result: "3&2" }, "F")] }))!;
  assert.deepEqual([won.phase, won.main, won.sub, won.lead], ["final", "WON", "3&2", "me"]);
  const lost = mySnapshot(input({ matches: [pairing(2, ["Cade Barone"], ["Nate Poe"], { gross: { leader: "right", up: 1 }, result: "1 UP" }, "F")] }))!;
  assert.deepEqual([lost.main, lost.sub, lost.lead], ["LOST", "1 UP", "them"]);
  const halved = mySnapshot(input({ matches: [pairing(2, ["Cade Barone"], ["Nate Poe"], { gross: { leader: null, up: 0 }, result: "AS" }, "F")] }))!;
  assert.deepEqual([halved.main, halved.sub, halved.lead], ["HALVED", "", null]);
});

test("a match not started: my tee time, then TEE TIME", () => {
  const snap = mySnapshot(input({ matches: [pairing(2, ["Cade Barone"], ["Nate Poe"])] }))!;
  assert.deepEqual([snap.phase, snap.main, snap.sub, snap.me, snap.them], ["before", "1:30 PM", "TEE TIME", "Cade Barone", "Nate Poe"]);
});

test("a pairs match: first names joined with &; the 2nd match is index 1", () => {
  const snap = mySnapshot(input({ matches: [pairing(2, ["Al Gray", "Bo Hill"], ["Cy Ray", "Di Fox"]), pairing(2, ["Cade Barone", "Cam Latto"], ["Nate Poe", "Sam Roe"])],
    rounds: [{ number: 2, date: "2027-04-23", course: "Pine Needles", format: "Fourball" }] }))!;
  assert.deepEqual([snap.me, snap.them, snap.matchIndex], ["Cade & Cam", "Nate & Sam", 1]);
});

test("net scoring uses the net standing", () => {
  const snap = mySnapshot(input({ scoring: "Net", matches: [pairing(2, ["Cade Barone"], ["Nate Poe"], { gross: { leader: "right", up: 1 }, net: { leader: "left", up: 2 } }, "Thru 9")] }))!;
  assert.equal(snap.main, "2 UP");
});

test("individual competition only: my name, thru and my score to par", () => {
  const base = { structure: { team: false, individual: true } };
  const live = mySnapshot(input({ ...base, leaderboard: [row("Cade Barone", "Thru 7", "−2")] }))!;
  assert.deepEqual([live.kind, live.phase, live.main, live.sub, live.me, live.them, live.matchIndex], ["individual", "live", "−2", "THRU 7", "Cade Barone", null, null]);
  const even = mySnapshot(input({ ...base, leaderboard: [row("Cade Barone", "Thru 3", "E")] }))!;
  assert.equal(even.main, "E");
  const before = mySnapshot(input({ ...base, leaderboard: [row("Cade Barone", "", "—")] }))!;
  assert.deepEqual([before.phase, before.main, before.sub], ["before", "1:30 PM", "TEE TIME"]);
  const final = mySnapshot(input({ ...base, leaderboard: [row("Cade Barone", "F", "+3")] }))!;
  assert.deepEqual([final.phase, final.main, final.sub], ["final", "+3", "FINAL"]);
});

test("two rounds today: live first, else the next one, else the last", () => {
  const rounds = [{ number: 2, date: "2027-04-23", course: "Pine Needles", format: "Singles" }, { number: 3, date: "2027-04-23", course: "Mid Pines", format: "Singles" }];
  const myTees = [{ round: 2, time: "08:00" }, { round: 3, time: "13:30" }];
  const p = (round: number, over: Partial<GolfMatchPairing> = {}, thru = "") => pairing(round, ["Cade Barone"], ["Nate Poe"], over, thru);
  const pick = (matches: GolfMatchPairing[], round: number) => mySnapshot(input({ rounds, myTees, matches, round }))!;
  assert.equal(pick([p(2, { gross: { leader: "left", up: 1 } }, "Thru 9"), p(3)], 2).round, 2, "round 2 is live");
  assert.equal(pick([p(2, { gross: { leader: "left", up: 1 }, result: "1 UP" }, "F"), p(3)], 3).round, 3, "round 2 is done, round 3 is next");
  const last = pick([p(2, { gross: { leader: "left", up: 1 }, result: "1 UP" }, "F"), p(3, { gross: { leader: "right", up: 2 }, result: "2&1" }, "F")], 3);
  assert.deepEqual([last.round, last.phase, last.main], [3, "final", "LOST"]);
});

test("not playing today → null: no round today, or I'm not in it", () => {
  assert.equal(mySnapshot(input({ rounds: [{ number: 2, date: "2027-04-24", course: "Pine Needles", format: "Singles" }] })), null);
  assert.equal(mySnapshot(input({ viewerName: "Cade Barone", myTees: [], matches: [pairing(2, ["Al Gray"], ["Nate Poe"])] })), null, "sitting out");
  assert.equal(mySnapshot(input({ viewerName: null })), null);
});

test("a team-only trip's own round (Counting Scores): no individual score on the board, so my score to par comes from my holes", () => {
  const par = [4, 5, 3, 4, 4, 4, 3, 5, 4, 4, 4, 3, 5, 4, 4, 3, 4, 5];
  const mine = row("Cade Barone", "Thru 4", "—");
  mine.holes = [4, 6, 3, 3, ...Array(14).fill(null)]; // E, +1, E, −1 → E after 4... 4-4, 6-5, 3-3, 3-4 = 0
  const snap = mySnapshot({ ...input({ leaderboard: [mine] }), match: { ...input({ leaderboard: [mine] }).match, par } as GolfMatchPreview })!;
  assert.deepEqual([snap.kind, snap.main, snap.sub], ["individual", "E", "THRU 4"]);
  mine.holes = [5, 5, 3, 4, ...Array(14).fill(null)]; // +1 after 4
  assert.equal(mySnapshot({ ...input({ leaderboard: [mine] }), match: { ...input({ leaderboard: [mine] }).match, par } as GolfMatchPreview })!.main, "+1");
  mine.holes = [3, 5, 3, 4, ...Array(14).fill(null)]; // −1 after 4
  assert.equal(mySnapshot({ ...input({ leaderboard: [mine] }), match: { ...input({ leaderboard: [mine] }).match, par } as GolfMatchPreview })!.main, "−1");
});

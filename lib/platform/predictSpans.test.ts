import assert from "node:assert/strict";
import test from "node:test";
import { marketKey, priceTrip, type TripSetup } from "./predictBets";
import { poolsFor } from "./predictPools";
import { worseForMe } from "./predictSelf";
import { betAbout } from "./predictBetPushes";

const par = [4, 5, 3, 4, 4, 4, 3, 5, 4, 4, 4, 3, 5, 4, 4, 3, 4, 5];
const ids = ["Ace", "Bo", "Cy", "Di"];
const setup = (days: number[], finished = false): TripSetup => ({
  players: ids.map((id, i) => ({ id, name: id, team: (i < 2 ? 0 : 1) as 0 | 1, rounds: [], handicapIndex: 8 + i })),
  rounds: days.map((day) => ({ course: { par, rating: null, slope: null }, day, matches: [{ left: ["Ace"], right: ["Cy"], points: 1, nassau: false }, { left: ["Bo"], right: ["Di"], points: 1, nassau: false }] })),
  teamNames: ["White", "Black"], teamEvent: true, currentRound: 0,
  ...(finished ? { live: { holes: Object.fromEntries(ids.map((id) => [id, days.map(() => par.map((p) => p))])) } } : {}),
});

test("every bet for the trip, the day and the session (owner 2026-12-08)", () => {
  const markets = priceTrip(setup([1, 1, 2]), 300, 1);
  const keys = new Set(markets.map(marketKey));
  for (const k of ["teamWinner", "teamWinner:d1", "teamWinner:s0", "teamWinner:s2", "individualWinner:d1", "topThree:d1", "topThree:s2", "lastPlace:s0", "birdies:d1", "holeInOne:s1", "roundScore:d1", "roundStats:d1"])
    assert.ok(keys.has(k), `missing ${k}`);
  assert.ok(!keys.has("teamWinner:d2"), "a one-session day has no Day bets (its Day is the Session)");
  assert.ok(!keys.has("individualWinner:s0"), "a Session's winner is Low Round");
  const h2h = markets.find((m) => m.kind === "headToHead");
  assert.ok(h2h && h2h.kind === "headToHead" && h2h.day === 1 && h2h.pairs[0].day?.length, "Head To Head has Day lines");
  assert.ok(poolsFor(h2h!).some((p) => p.key.includes(":day:") && p.title.startsWith("Day 1")));
  const dayTeam = markets.find((m) => marketKey(m) === "teamWinner:d1")!;
  assert.equal(poolsFor(dayTeam)[0].title, "Team Winner (Day 1)");
});

test("a day's score line adds both sessions; Day bets settle once both are finished", () => {
  const markets = priceTrip(setup([1, 1]), 300, 1);
  const day = markets.find((m) => marketKey(m) === "roundScore:d1"), one = markets.find((m) => m.bet === "roundScore" && !m.span && m.kind === "playerLines" && m.round === 0);
  assert.ok(day?.kind === "playerLines" && one?.kind === "playerLines");
  assert.ok(Math.abs(day.rows[0].line - 2 * one.rows[0].line) < 6, `day ${day.rows[0].line} ≈ two sessions ${one.rows[0].line}`);
  assert.equal(day.done, undefined);
  const done = priceTrip(setup([1, 1], true), 300, 1).find((m) => marketKey(m) === "teamWinner:d1");
  assert.equal(done?.done, true);
});

test("Day / Session keys: the 🔒 rule and the notification words read them", () => {
  assert.equal(worseForMe("roundScore:d1:null:Cam:150.5", 0, "Cam"), true);
  assert.equal(worseForMe("topThree:s2:Cam", 1, "Cam"), true);
  assert.equal(worseForMe("individualWinner:d1|no:0", 1, "Cam", undefined, ["Cam", "Bo"]), true);
  assert.equal(betAbout("roundScore:d1:null:Cam:150.5", 0)?.pick, "on you to shoot over 150.5 on Day 1");
  assert.equal(betAbout("topThree:s2:Cam", 0)?.pick, "on you to finish top 3 in Session 3");
});

test("non-handicap sessions (owner 2026-12-08): no individual bets for them, nor for a day that has one; team bets stay", () => {
  const base = setup([1, 1, 2, 2]);
  base.rounds[0].ownBall = false; // Day 1 morning: a scramble
  base.rounds[2].ownBall = false; base.rounds[3].ownBall = false; // Day 2: both shared-ball
  const keys = new Set(priceTrip(base, 300, 1).map(marketKey));
  for (const k of ["topThree:s0", "lastPlace:s2", "birdies:s3", "individualWinner:d1", "roundScore:d1", "topThree:d2"]) assert.ok(!keys.has(k), `${k} shouldn't exist`);
  for (const k of ["topThree:s1", "lastPlace:s1", "teamWinner:d1", "teamWinner:d2", "teamWinner:s0"]) assert.ok(keys.has(k), `missing ${k}`);
  const h2h = priceTrip(base, 300, 1).find((m) => m.kind === "headToHead");
  assert.equal(h2h?.kind === "headToHead" ? h2h.day : "x", undefined, "no Head To Head Day lines on a mixed day");
});

import assert from "node:assert/strict";
import test from "node:test";
import { betAbout, plannedBetPushes } from "./predictBetPushes";

test("whale (owner 2026-12-08): 200+ coins on a bet about one player tells that player, in plain words", () => {
  assert.deepEqual(plannedBetPushes({ key: "roundScore:1:Cade:71.5", outcome: 0, spend: 500, bettor: "Cam", outcomes: ["Cade over 71.5", "Cade under 71.5"] }),
    { whale: { to: "Cade", pick: "on you to shoot over 71.5" } });
  assert.deepEqual(plannedBetPushes({ key: "roundScore:1:Cade:71.5", outcome: 0, spend: 199, bettor: "Cam" }), {}, "under 200: nothing");
  assert.deepEqual(plannedBetPushes({ key: "roundScore:1:Cam:71.5", outcome: 1, spend: 500, bettor: "Cam" }), {}, "never about your own bet on yourself");
  assert.equal(betAbout("tripStats:putts:Cade:30.5", 1, ["Cade over 30.5 putts", "Cade under 30.5 putts"])?.pick, "on you to have under 30.5 putts");
  assert.equal(betAbout("topThree:Cade", 0)?.pick, "on you to finish top 3");
  assert.deepEqual(betAbout("individualWinner", 2, ["Ace", "Bo", "Cade"]), { player: "Cade", pick: "on you to win the trip" });
  assert.deepEqual(betAbout("individualWinner|no:2", 1, undefined, ["Ace", "Bo", "Cade"]), { player: "Cade", pick: "on you not to win the trip" });
  assert.equal(betAbout("lowRoundToday@net:r1", 0, ["Cade", "Bo"])?.pick, "on you to shoot the low round");
  assert.equal(betAbout("roundBirdies:0:Cade:1.5", 0)?.pick, "on you to make over 1.5 birdies");
  assert.equal(betAbout("teamWinner", 0, ["Maroon", "Gold"]), null, "team bets aren't about one player");
});

test("Head To Head: on yourself = a challenge to the other player (any amount); between others = a tail when 200+", () => {
  assert.deepEqual(plannedBetPushes({ key: "headToHead:today:Cam:Cade:-1.5", outcome: 0, spend: 20, bettor: "Cam" }),
    { challenge: { to: "Cade", line: "Cam -1.5 today", pair: ["Cam", "Cade"], scope: "today" } });
  assert.deepEqual(plannedBetPushes({ key: "headToHead:trip:Ace:Cam:2.5", outcome: 1, spend: 50, bettor: "Cam" }).challenge?.line, "Cam -2.5 over the trip");
  assert.deepEqual(plannedBetPushes({ key: "headToHead:today:Ace:Bo:0.5", outcome: 0, spend: 300, bettor: "Cam" }), { tail: { against: "Bo", pair: ["Ace", "Bo"] } });
  assert.deepEqual(plannedBetPushes({ key: "headToHead:today:Ace:Bo:0.5", outcome: 0, spend: 150, bettor: "Cam" }), {}, "under 200: no tail");
});

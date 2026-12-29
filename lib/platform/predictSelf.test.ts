import assert from "node:assert/strict";
import test from "node:test";
import { worseForMe } from "./predictSelf";

test("score and stats lines (owner 2026-12-08): over is worse for strokes / putts / doubles, under for greens / fairways / birdies", () => {
  assert.equal(worseForMe("roundScore:1:Cam:72.5", 0, "Cam"), true, "Cam over 72.5");
  assert.equal(worseForMe("roundScore:1:Cam:72.5", 1, "Cam"), false, "Cam under stays open");
  assert.equal(worseForMe("roundScore@net:1:Cam:72.5", 0, "Cam"), true);
  assert.equal(worseForMe("roundScore:1:Bo:72.5", 0, "Cam"), false, "someone else's line");
  assert.equal(worseForMe("tripScore:null:Cam:300.5", 0, "Cam"), true);
  assert.equal(worseForMe("roundBirdies:0:Cam:1.5", 1, "Cam"), true, "under on birdies");
  assert.equal(worseForMe("roundDoubles:0:Cam:1.5", 0, "Cam"), true);
  assert.equal(worseForMe("roundStats:1:putts:Cam:31.5", 0, "Cam"), true);
  assert.equal(worseForMe("tripStats:gir:Cam:20.5", 1, "Cam"), true, "under on greens");
  assert.equal(worseForMe("tripStats:gir:Cam:20.5", 0, "Cam"), false);
});

test("yes / no and pick-one bets: No on you for good ones, Yes on you for bad ones", () => {
  assert.equal(worseForMe("topThree:Cam", 1, "Cam"), true);
  assert.equal(worseForMe("topThree:Cam", 0, "Cam"), false);
  assert.equal(worseForMe("bottomThree:Cam", 0, "Cam"), true);
  assert.equal(worseForMe("bottomThree:d2:Cam", 0, "Cam"), true);
  assert.equal(worseForMe("bottomThree:Cam", 1, "Cam"), false);
  assert.equal(worseForMe("bottomThree:Cam", 0, "Cade"), false);
  assert.equal(worseForMe("bottomPointEarner", 0, "Cam", ["Cam", "Cade"]), true);
  assert.equal(worseForMe("individualWinner|no:2", 1, "Cam", ["Cam Yes", "Cam No"], ["Ace", "Bo", "Cam"]), true, "No on Cam winning");
  assert.equal(worseForMe("individualWinner|no:1", 1, "Cam", undefined, ["Ace", "Bo", "Cam"]), false, "No on Bo is fine");
  assert.equal(worseForMe("lowRoundToday@net:r2|no:0", 1, "Cam", undefined, ["Cam", "Bo"]), true);
  assert.equal(worseForMe("lastPlace", 1, "Cam", ["Ace", "Cam"]), true, "Yes on Cam finishing last");
  assert.equal(worseForMe("doubles:most", 0, "Cam", ["Cam", "Bo"]), true);
  assert.equal(worseForMe("birdies:most", 0, "Cam", ["Cam", "Bo"]), false);
});

test("Head To Head and matches: your opponent's side; Halved stays open", () => {
  assert.equal(worseForMe("headToHead:today:Cam:Bo:-1.5", 1, "Cam"), true);
  assert.equal(worseForMe("headToHead:today:Cam:Bo:-1.5", 0, "Bo"), true);
  assert.equal(worseForMe("headToHead:trip:Cam:Bo:0.5", 0, "Cam"), false);
  assert.equal(worseForMe("headToHead:trip:Ace:Bo:0.5", 0, "Cam"), false, "not in it");
  const winner = ["Cam & Ace", "Halved", "Bo & Di"];
  assert.equal(worseForMe("todayMatches:1:0", 2, "Cam", winner), true);
  assert.equal(worseForMe("todayMatches:1:0", 1, "Cam", winner), false);
  assert.equal(worseForMe("todayMatches:1:0", 0, "Di", winner), true);
  assert.equal(worseForMe("todayMatches:1:0:m-1.5", 1, "Cam", ["Cam & Ace -1.5", "Bo & Di +1.5"]), true);
  assert.equal(worseForMe("roundScore:1:Cam:72.5", 0, null), false, "no viewer: nothing locked");
});

test("a round's stat leader: Most Putts on you is locked, Fewest isn't (owner 2026-12-15)", () => {
  assert.equal(worseForMe("puttsLeader:r1:most", 0, "Cam", ["Cam", "Bo"]), true);
  assert.equal(worseForMe("puttsLeader:r1:least", 0, "Cam", ["Cam", "Bo"]), false);
  assert.equal(worseForMe("highTotalPlayer", 1, "Bo", ["Cam", "Bo"]), true);
});

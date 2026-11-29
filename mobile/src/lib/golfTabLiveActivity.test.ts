/// <reference types="node" />
import { test } from "node:test";
import assert from "node:assert/strict";
import { pillStatus } from "@/lib/notifications/format";
import { golfTabSample, type GolfSampleOptions } from "./golfTabSamples.ts";
import { golfTabLiveActivity, localTime, toPar } from "./golfTabLiveActivity.ts";

const base: GolfSampleOptions = { competition: "both", players: 8, state: "live", seed: 1, predict: true, stats: true, teamColors: ["maroon", "white"] };
const build = (over: Partial<GolfSampleOptions> = {}) => {
  const options = { ...base, ...over };
  return golfTabLiveActivity(golfTabSample(options), options.competition, options.state);
};

test("helpers read the sample's strings", () => {
  assert.equal(localTime("2027-04-27", "8:30 AM"), "2027-04-27T08:30");
  assert.equal(localTime("2027-04-27", "1:05 PM"), "2027-04-27T13:05");
  assert.equal(localTime("2027-04-27", "—"), null);
  assert.deepEqual(["-4", "+2", "E", "—", undefined].map(toPar), [-4, 2, 0, 0, 0]);
});

test("follows the trip's state through the Live Activity steps", () => {
  assert.equal(build({ state: "scheduled" })!.activity.state, "pre");
  assert.equal(build({ state: "live" })!.activity.state, "live");
  assert.equal(build({ state: "roundEnd" })!.activity.state, "over");
  assert.equal(build({ state: "between" })!.activity.state, "pre");
  assert.equal(build({ state: "complete" })!.activity.state, "final");
});

test("pre shows a 13 minute countdown; over shows the next tee time", () => {
  const pre = build({ state: "scheduled" })!;
  const status = pillStatus(pre.activity, pre.nowLocal);
  assert.equal(status.kind, "countdown");
  assert.equal(status.kind === "countdown" && status.minutes, "13m");
  const over = build({ state: "roundEnd" })!;
  assert.equal(pillStatus(over.activity, over.nowLocal).kind, "next");
});

test("sections follow the competition type", () => {
  const both = build()!.activity;
  assert.ok(both.teams && both.leaderboard!.length > 0 && both.match);
  const team = build({ competition: "team" })!.activity;
  assert.ok(team.teams && team.leaderboard!.length === 0);
  const indi = build({ competition: "indi" })!.activity;
  assert.ok(!indi.teams && !indi.match && indi.leaderboard!.some((row) => row.me));
  const none = build({ competition: "none" })!.activity;
  assert.ok(!none.teams && !none.match && none.leaderboard!.length === 0);
});

test("my match reads from my side, my team first", () => {
  const live = build()!.activity;
  assert.match(live.match!.status, /^(AS|\d+ (UP|DN))$/);
  assert.ok(!live.match!.opponents.includes(live.playerName));
  assert.equal(live.teams!.mine.name.length > 0, true);
  const final = build({ state: "complete" })!.activity;
  assert.match(final.result ?? "", /^(W |L |Halved)/);
});

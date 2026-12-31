import { test } from "node:test";
import assert from "node:assert/strict";
import { SAMPLE_LOCAL_NOW, SAMPLE_TEAM_STEPS } from "../dev/sampleNotifications.ts";
import { planIslandPushes, type IslandTokenRow } from "./islandPushPlan.ts";
import { liveActivityState } from "./liveActivityState.ts";
import type { MyLiveRound } from "./myLiveRound.ts";

const TRIP = "sample-desert-classic";
const now = new Date("2026-10-16T21:00:00Z");
const round = (step: keyof typeof SAMPLE_TEAM_STEPS, number = 2): MyLiveRound => ({ key: `${TRIP}:${number}`, activity: { ...SAMPLE_TEAM_STEPS[step], round: number }, nowLocal: SAMPLE_LOCAL_NOW });
const text = (r: MyLiveRound) => JSON.stringify(liveActivityState(r.activity, r.nowLocal));
const update = (token: string, profileId: string, extra: Partial<IslandTokenRow> = {}): IslandTokenRow =>
  ({ token, profileId, kind: "update", bundleId: "site.themaroon.app", tripId: TRIP, round: 2, lastState: null, ended: false, ...extra });
const start = (token: string, profileId: string): IslandTokenRow =>
  ({ token, profileId, kind: "start", bundleId: "site.themaroon.app.dev", tripId: null, round: null, lastState: null, ended: false });
const plan = (tokens: IslandTokenRow[], players: [string, MyLiveRound | null][]) => planIslandPushes({ tripId: TRIP, tokens, players: new Map(players), now });

test("a changed picture is sent as an update; the same picture again sends nothing", () => {
  const live = round("live");
  const first = plan([update("aa", "p1", { lastState: text(round("pre")) })], [["p1", live]]);
  assert.equal(first.sends.length, 1);
  assert.equal(first.sends[0].message.event, "update");
  assert.equal(first.sends[0].bigMoment, true, "pre → live is a big moment");
  assert.deepEqual(first.saves, [{ token: "aa", lastState: text(live), ended: false }]);
  const again = plan([update("aa", "p1", { lastState: text(live) })], [["p1", live]]);
  assert.deepEqual(again, { sends: [], saves: [], starts: [] });
});

test("a score change while live goes at normal priority", () => {
  const before = round("live");
  const after: MyLiveRound = { ...before, activity: { ...before.activity, toPar: -3, thru: 13 } };
  const p = plan([update("aa", "p1", { lastState: text(before) })], [["p1", after]]);
  assert.equal(p.sends[0].bigMoment, false);
});

test("over: ended, stays 60 minutes, then nothing more is sent to it", () => {
  const p = plan([update("aa", "p1", { lastState: text(round("live")) })], [["p1", round("over")]]);
  assert.equal(p.sends[0].message.event, "end");
  assert.equal((p.sends[0].message as { dismissAt: Date }).dismissAt.getTime(), now.getTime() + 60 * 60_000);
  assert.equal(p.saves[0].ended, true);
  assert.deepEqual(plan([update("aa", "p1", { ended: true })], [["p1", round("over")]]).sends, []);
});

test("nothing to show any more, or another round now: ended right away", () => {
  const last = text(round("live"));
  const gone = plan([update("aa", "p1", { lastState: last })], [["p1", null]]);
  assert.equal(gone.sends[0].message.event, "end");
  assert.equal((gone.sends[0].message as { dismissAt: Date }).dismissAt.getTime(), now.getTime());
  const next = plan([update("aa", "p1", { lastState: last })], [["p1", round("pre", 3)]]);
  assert.equal(next.sends[0].message.event, "end");
  assert.equal(next.saves[0].ended, true);
});

test("pop-up: a round to show and no Live Activity for it yet, on every phone of that player", () => {
  const p = plan([start("s1", "p1"), start("s2", "p1"), start("s3", "p2")], [["p1", round("pre")], ["p2", null]]);
  assert.equal(p.starts.length, 1);
  assert.equal(p.starts[0].key, `island-start:${TRIP}:2:p1`);
  assert.deepEqual(p.starts[0].sends.map((s) => [s.token, s.bundleId, s.message.event]), [["s1", "site.themaroon.app.dev", "start"], ["s2", "site.themaroon.app.dev", "start"]]);
  assert.deepEqual((p.starts[0].sends[0].message as { alert: object }).alert, { title: "Desert Classic", body: "Round 2 starts soon" });
});

test("no pop-up when it's already up (or was swiped away), or the round is over", () => {
  assert.equal(plan([start("s1", "p1"), update("aa", "p1", { ended: true })], [["p1", round("live")]]).starts.length, 0);
  assert.equal(plan([start("s1", "p1")], [["p1", round("over")]]).starts.length, 0);
});

test("other trips' Live Activities are left alone", () => {
  assert.deepEqual(plan([update("aa", "p1", { tripId: "other-trip" })], [["p1", null]]), { sends: [], saves: [], starts: [] });
});

// Owner 2026-12-31: the trip's last round stays on the lock screen 2 hours (the drive home).
test("final: ended, stays 2 hours", () => {
  const p = plan([update("aa", "p1", { lastState: text(round("live")) })], [["p1", round("final")]]);
  assert.equal(p.sends[0].message.event, "end");
  assert.equal((p.sends[0].message as { dismissAt: Date }).dismissAt.getTime(), now.getTime() + 120 * 60_000);
});

import { test } from "node:test";
import assert from "node:assert/strict";
import { appStoreText, areaOf, buildEventFrom, changeFrom, groupChanges, highlightsFrom, playerLine } from "./releases.ts";

test("reads Expo's BUILD webhook body", () => {
  const event = buildEventFrom({
    id: "147a3212-49fd-446f-b4e3-a6519acf264a", platform: "ios", status: "finished", buildDetailsPageUrl: "https://expo.dev/x",
    completedAt: "2026-12-28T15:00:00.000Z",
    metadata: { appVersion: "1.2.0", appBuildVersion: "42", buildProfile: "production", gitCommitHash: "564B61EBDD403D28B5DC616A12CE160B91585B5B", isGitWorkingTreeDirty: true },
  });
  assert.deepEqual(event, { easBuildId: "147a3212-49fd-446f-b4e3-a6519acf264a", platform: "ios", status: "finished", version: "1.2.0", buildNumber: "42",
    profile: "production", gitCommit: "564b61ebdd403d28b5dc616a12ce160b91585b5b", dirty: true, buildUrl: "https://expo.dev/x", finishedAt: "2026-12-28T15:00:00.000Z" });
  assert.equal(buildEventFrom({ id: "x", platform: "web", status: "finished" }), null);
  assert.equal(buildEventFrom(null), null);
  assert.equal(buildEventFrom({ id: "x", platform: "android", status: "errored", metadata: { gitCommitHash: "not a sha" } })?.gitCommit, null);
});

test("areas come from the subject's prefix", () => {
  assert.equal(areaOf("Trips: slide to submit"), "Trips");
  assert.equal(areaOf("Fix the thing"), "Other");
  assert.equal(areaOf("A very long sentence that happens to have a colon much later: x"), "Other");
});

test("players notice app screens, app routes and game logic; not dev screens, HQ, specs or tests", () => {
  assert.equal(changeFrom("abc1234", "Trips: slide to submit", null, ["mobile/src/components/trips/TripGolf.tsx"]).player, true);
  assert.equal(changeFrom("abc1234", "Predict: odds fix", null, ["lib/platform/predict.ts"]).player, true);
  assert.equal(changeFrom("abc1234", "Grandstands: seats", null, ["lib/courseKit/stands.ts", "components/admin/hq/x.tsx"]).player, false);
  assert.equal(changeFrom("abc1234", "Simulator: new switch", null, ["mobile/src/app/dev/golf.tsx"]).player, false);
  assert.equal(changeFrom("abc1234", "Specs: Play a Round", null, ["mobile/src/app/play.tsx"]).player, false);
  assert.equal(changeFrom("abc1234", "Trips: tests", null, ["lib/platform/x.test.ts"]).player, false);
  assert.equal(changeFrom("abc1234", "Trips: unknown files", null, null).player, true, "files unknown: keep it");
  assert.equal(changeFrom("abcdef1234567890", "x\nbody", null, []).subject, "x");
});

test("grouping: biggest area first, players-only hides the rest", () => {
  const list = [changeFrom("a1b2c3d", "Trips: one", null, null), changeFrom("a1b2c3e", "Trips: two", null, null), changeFrom("a1b2c3f", "HQ: three", null, ["app/admin/x.tsx"])];
  assert.deepEqual(groupChanges(list, false).map((g) => g.area), ["Trips", "HQ"]);
  assert.deepEqual(groupChanges(list, true).map((g) => g.area), ["Trips"]);
});

test("highlights HQ may save", () => {
  assert.deepEqual(highlightsFrom({ title: "Ready for Palm Springs", lines: [" Pull the scorecard down from anywhere ", ""] }), { ok: true, title: "Ready for Palm Springs", lines: ["Pull the scorecard down from anywhere"] });
  assert.deepEqual(highlightsFrom({ lines: [] }), { ok: true, title: null, lines: [] });
  assert.match((highlightsFrom({ lines: ["one"] }) as { error: string }).error, /title/);
  assert.match((highlightsFrom({ title: "t", lines: ["1", "2", "3", "4", "5", "6"] }) as { error: string }).error, /up to 5/);
  assert.match((highlightsFrom({ title: "t", lines: ["a · b"] }) as { error: string }).error, /dot/);
});

test("a change reads as a player line", () => {
  assert.equal(playerLine({ subject: "Trips: slide to submit in Match Selection", area: "Trips" }), "Slide to submit in Match Selection");
  assert.equal(playerLine({ subject: "fix the thing", area: "Other" }), "Fix the thing");
});

test("App Store What's New text: title, then a bullet per line", () => {
  assert.equal(appStoreText("Ready for Palm Springs", ["Pull the scorecard down from anywhere", " 2 Teams works with 2 players! ", ""]),
    "Ready for Palm Springs\n• Pull the scorecard down from anywhere.\n• 2 Teams works with 2 players!");
  assert.equal(appStoreText("Title", []), "");
  assert.equal(appStoreText(null, ["One"]), "• One.");
});

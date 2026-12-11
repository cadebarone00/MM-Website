/// <reference types="node" />
import { test } from "node:test";
import assert from "node:assert/strict";
import { APP_TRIP_STEPS, appNextStep, appPreviousStep, featureOn, hasTeamSide, startingFeatures, startingRoundFormat } from "./tripBuilderAppSteps.ts";

test("app builder pages (owner 2026-12-08; How is it won? 2026-12-10): name, dates, players, competing, won, golf, lodging, features, then Create", () => {
  assert.deepEqual([...APP_TRIP_STEPS], ["basics", "dates", "players", "compete", "won", "golf", "lodging", "features"]);
  assert.equal(appNextStep("players"), "compete");
  assert.equal(appNextStep("compete"), "won");
  assert.equal(appNextStep("lodging"), "features");
  assert.equal(appNextStep("features"), "create");
  assert.equal(appPreviousStep("golf"), "won");
  // Pairs pick Match play or Score on How is it won? (owner 2026-12-10), so it shows for them too.
  const pairs = { competeType: "team", teamStructure: "pairs" };
  assert.equal(appNextStep("compete", pairs), "won");
  assert.equal(appPreviousStep("golf", pairs), "won");
  assert.equal(appPreviousStep("basics"), "start");
});

test("round formats start from the competing answer; features start on / off", () => {
  assert.equal(startingRoundFormat("team", 3), "Fourball");
  assert.deepEqual([0, 1, 2, 3].map((i) => startingRoundFormat("both", i)), ["Fourball", "Alternate Shot", "Fourball", "Singles"]);
  assert.equal(startingRoundFormat("individual", 0), "");
  assert.equal(startingRoundFormat("both", 3, true), "Fourball", "Pairs: no Singles");
  assert.equal(hasTeamSide({ competeType: "both" }), true);
  assert.equal(hasTeamSide({ competeType: "individual" }), false);
  // All on except Handicaps (owner 2026-12-08); Skip for now saves the same.
  assert.deepEqual(["featurePredict", "featureHandicaps", "featureSkins"].map((k) => featureOn({}, k as never)), [true, false, true]);
  assert.equal(featureOn({ featurePredict: "off" }, "featurePredict"), false);
  assert.deepEqual(startingFeatures(), { featurePredict: "on", featureHandicaps: "off", featureSkins: "on" });
});

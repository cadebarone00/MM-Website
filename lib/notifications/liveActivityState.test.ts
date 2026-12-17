import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { SAMPLE_BY_TYPE, SAMPLE_LOCAL_NOW, SAMPLE_LOST, SAMPLE_TEAM_STEPS } from "../dev/sampleNotifications.ts";
import { liveActivityState } from "./liveActivityState.ts";
import { LIVE_LOOKS, liveTeamText } from "./format.ts";

const text = (segs: { t: string }[]) => segs.map((s) => s.t).join("");

test("each step reads like the drawing (owner examples)", () => {
  const pre = liveActivityState(SAMPLE_TEAM_STEPS.pre, SAMPLE_LOCAL_NOW);
  assert.equal(text(pre.islandRight), "13m 2:24");
  assert.equal(text(pre.pillLeft), "Tee 2:24 vs Collin Ross");
  const live = liveActivityState(SAMPLE_TEAM_STEPS.live, SAMPLE_LOCAL_NOW);
  assert.equal(text(live.islandRight), "+2 3▲ 15");
  assert.deepEqual(live.teams && [live.teams.mine.points, live.teams.other.points], ["3½", "1½"]);
  assert.equal(live.board.length, 3);
  assert.equal(live.tiny.t, "3▲");
  const over = liveActivityState(SAMPLE_TEAM_STEPS.over, SAMPLE_LOCAL_NOW);
  assert.equal(text(over.islandRight), "Next 2:00");
  assert.equal(over.pillLeft[0].c, "gold");
  const lost = liveActivityState(SAMPLE_LOST, SAMPLE_LOCAL_NOW);
  assert.equal(lost.pillLeft[0].c, "gray");
  assert.equal(lost.tiny.t, "2&1");
});

test("no teams: the trip name heads the card and my spot sits on the island", () => {
  const indi = liveActivityState(SAMPLE_BY_TYPE.individual, SAMPLE_LOCAL_NOW);
  assert.equal(indi.teams, null);
  assert.equal(indi.header, "Desert Classic");
  assert.equal(indi.islandRank, "6");
  const none = liveActivityState(SAMPLE_BY_TYPE.none, SAMPLE_LOCAL_NOW);
  assert.equal(none.board.length, 0);
});

test("the Swift files decode every field this sends (both copies the same)", () => {
  const widget = readFileSync(new URL("../../mobile/targets/widgets/RoundActivityAttributes.swift", import.meta.url), "utf8");
  const bridge = readFileSync(new URL("../../mobile/modules/live-activity/ios/RoundActivityAttributes.swift", import.meta.url), "utf8");
  assert.equal(bridge, widget, "the two RoundActivityAttributes.swift copies must be identical");
  const state = liveActivityState(SAMPLE_TEAM_STEPS.live, SAMPLE_LOCAL_NOW);
  const fields = [...Object.keys(state), ...Object.keys(state.teams!.mine), ...Object.keys(state.board[0]), ...Object.keys(state.tiny), "tripName", "round", "tripId"];
  for (const field of new Set(fields)) assert.match(widget, new RegExp(`\\b(let|var) ${field}\\b`), `Swift is missing ${field}`);
});

// Round Moments Step 3 (owner 2026-12-16): Balata colors by default, the Maroon Masters trip in MM colors.
test("look: Balata by default, Maroon Masters when the trip says so; team text reads on that card", () => {
  const sample = SAMPLE_TEAM_STEPS.live;
  assert.equal(liveActivityState(sample, SAMPLE_LOCAL_NOW).look, "balata");
  const mm = liveActivityState({ ...sample, look: "maroonMasters" }, SAMPLE_LOCAL_NOW);
  assert.equal(mm.look, "maroonMasters");
  assert.equal(mm.teams!.mine.color, liveTeamText(sample.teams!.mine.onDark, LIVE_LOOKS.maroonMasters.card));
  assert.equal(liveActivityState(sample, SAMPLE_LOCAL_NOW).teams!.mine.color, liveTeamText(sample.teams!.mine.onDark, LIVE_LOOKS.balata.card));
});

test("the Swift widget draws the same colors as LIVE_LOOKS (and no old hard-coded maroon card)", () => {
  const swift = readFileSync(new URL("../../mobile/targets/widgets/RoundLiveActivity.swift", import.meta.url), "utf8");
  for (const [name, look] of Object.entries(LIVE_LOOKS)) {
    const start = swift.indexOf(`static let ${name} = Look(`);
    const line = start < 0 ? "" : swift.slice(start, swift.indexOf("static", start + 10) > 0 ? swift.indexOf("static", start + 10) : undefined);
    assert.ok(line, `Swift is missing the ${name} look`);
    for (const hex of [look.card, look.gold, look.badgeFill, look.badgeText]) assert.ok(line.includes(`"${hex}"`), `${name}: ${hex}`);
  }
  assert.ok(!swift.includes("#240001"), "the card color comes from the look");
  assert.match(swift, /state\.look == "maroonMasters"/);
});

// Round Moments Step 5a: Play suspended shows on the lock screen while live; my score stays.
test("suspended: the delay replaces the left of the pill, the island says Paused", () => {
  const live = liveActivityState({ ...SAMPLE_TEAM_STEPS.live, suspended: "Rain delay" }, SAMPLE_LOCAL_NOW);
  assert.deepEqual(live.pillLeft.map((s) => s.t).join(""), "Suspended: Rain delay");
  assert.ok(live.islandRight.some((s) => s.t.includes("Paused")));
  const before = liveActivityState({ ...SAMPLE_TEAM_STEPS.pre, suspended: "Rain delay" }, SAMPLE_LOCAL_NOW);
  assert.ok(!before.pillLeft.map((s) => s.t).join("").includes("Suspended"), "only while live");
});

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { SAMPLE_BY_TYPE, SAMPLE_LOCAL_NOW, SAMPLE_LOST, SAMPLE_TEAM_STEPS } from "../dev/sampleNotifications.ts";
import { liveActivityAttributes, liveActivityState } from "./liveActivityState.ts";
import { LIVE_LOOKS, liveTeamText } from "./format.ts";

const text = (segs: { t: string }[]) => segs.map((s) => s.t).join("");

test("each step reads like the drawing (owner examples)", () => {
  const pre = liveActivityState(SAMPLE_TEAM_STEPS.pre, SAMPLE_LOCAL_NOW);
  assert.equal(text(pre.islandRight), "13m 2:24");
  assert.equal(text(pre.pillLeft), "Tee 2:24 PM vs Collin Ross");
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

test("labels win over numbers: Stableford points, team strokes to par, and no own score on a shared ball (owner 2026-12-31)", () => {
  const live = SAMPLE_TEAM_STEPS.live;
  const stableford = liveActivityState({ ...live, leaderboard: live.leaderboard!.map((row, i) => ({ ...row, label: String(40 - i) })) }, SAMPLE_LOCAL_NOW);
  assert.deepEqual(stableford.board.map((row) => [row.score, row.c])[0], ["40", "white"]);
  const strokes = liveActivityState({ ...live, teams: { mine: { ...live.teams!.mine, label: "+6" }, other: { ...live.teams!.other, label: "-2" } } }, SAMPLE_LOCAL_NOW);
  assert.deepEqual([strokes.teams!.mine.points, strokes.teams!.other.points], ["+6", "-2"]);
  const shared = liveActivityState({ ...live, sharedBall: true, toPar: 0 }, SAMPLE_LOCAL_NOW);
  assert.equal(text(shared.pillRight), "Thru 15");
  assert.equal(text(shared.islandRight), "3▲ 15");
});

test("the pill has no separators: a small Thru tight to its number, tee times with AM / PM then the course (owner 2026-12-31)", () => {
  const live = liveActivityState(SAMPLE_TEAM_STEPS.live, SAMPLE_LOCAL_NOW);
  assert.equal(text(live.pillRight), "+2 Thru 15");
  assert.deepEqual(live.pillRight.map((s) => s.s ?? false), [false, false, true, false], "only the word Thru is small");
  const over = liveActivityState(SAMPLE_TEAM_STEPS.over, SAMPLE_LOCAL_NOW);
  assert.equal(text(over.pillRight), "2:00 PM PGA West Jack Nicklaus");
  const noMatch = liveActivityState({ ...SAMPLE_BY_TYPE.none, state: "pre", teeTime: "2026-10-16T08:05" }, "2026-10-16T07:40");
  assert.equal(text(noMatch.pillLeft), "Tee 8:05 AM PGA West Stadium");
  assert.equal(text(noMatch.islandRight), "25m 8:05", "the island has no room for AM / PM");
  assert.equal(text(liveActivityState(SAMPLE_BY_TYPE.none, SAMPLE_LOCAL_NOW).pillLeft), "Round 2 PGA West Stadium");
  for (const state of [live, over, noMatch]) for (const line of [state.pillLeft, state.pillRight]) assert.ok(!/[,·]/.test(text(line)), text(line));
});

// Owner 2026-12-31: the small tile (CarPlay, Apple Watch) shows the pill's words, but the course before the round
// (even on a match day) and the next tee time first between rounds.
test("the car line: course before the round, next tee time between rounds, else the pill's words", () => {
  const words = (segs: { t: string }[]) => segs.map((s) => s.t).join("");
  const pre = liveActivityState(SAMPLE_TEAM_STEPS.pre, SAMPLE_LOCAL_NOW);
  assert.equal(words(pre.carLeft), `Tee ${words(pre.pillLeft).split(" vs ")[0].slice(4)} ${SAMPLE_TEAM_STEPS.pre.course}`);
  assert.deepEqual(pre.carRight, pre.pillRight);
  const over = liveActivityState(SAMPLE_TEAM_STEPS.over, SAMPLE_LOCAL_NOW);
  assert.match(words(over.carLeft), /^Next \d{1,2}:\d{2} [AP]M/);
  assert.equal(words(over.carRight), SAMPLE_TEAM_STEPS.over.result);
  for (const step of ["live", "final"] as const) {
    const state = liveActivityState(SAMPLE_TEAM_STEPS[step], SAMPLE_LOCAL_NOW);
    assert.deepEqual(state.carLeft, state.pillLeft);
    assert.deepEqual(state.carRight, state.pillRight);
  }
});

test("the Live Activity's own number goes to Apple, not always the round's", () => {
  assert.equal(liveActivityAttributes(SAMPLE_TEAM_STEPS.live).round, SAMPLE_TEAM_STEPS.live.round);
  assert.equal(liveActivityAttributes({ ...SAMPLE_TEAM_STEPS.over, round: 2, activityNumber: 33 }).round, 33);
});

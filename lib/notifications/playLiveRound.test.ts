import { test } from "node:test";
import assert from "node:assert/strict";
import type { SharedRound } from "@/lib/platform/sharedRoundTypes";
import { playLiveRound, scheduledPlayActivity } from "./playLiveRound.ts";
const now = new Date("2026-12-10T18:00:00Z");
const round = { id: "abc", status: "live", players: [{ profileId: "me", name: "Golfer", status: "joined" }], setup: { holes: "back", course: { name: "Course", par: Array(18).fill(4) } }, holes: [{ profileId: "me", hole: 10, strokes: 3 }, { profileId: "me", hole: 11, strokes: 5 }, { profileId: "other", hole: 12, strokes: 3 }, { profileId: "me", hole: 1, strokes: 3 }] } as unknown as SharedRound;
test("Play activity uses only my scores on the selected nine", () => {
 const result = playLiveRound(round, "me", now)!;
 assert.equal(result.key, "play-abc:1"); assert.equal(result.activity.toPar, 0); assert.equal(result.activity.thru, 2); assert.equal(result.activity.holes, 9);
});
test("does not show another player's round, an ended round I never submitted, or a card submitted over 60 min ago", () => {
 assert.equal(playLiveRound(round, "other", now), null);
 assert.equal(playLiveRound({ ...round, status: "ended" }, "me", now), null);
 const old = new Date(now.getTime() - 61 * 60000).toISOString();
 assert.equal(playLiveRound({ ...round, players: [{ ...round.players[0], submittedAt: old }] }, "me", now), null);
});

// Round Moments Step 3: Play's Post Round (Final for 60 min) and Starting Round (30 min before a scheduled tee).
test("Post Round: a card I just submitted stays up as Final, in Balata colors", () => {
 const result = playLiveRound({ ...round, players: [{ ...round.players[0], submittedAt: new Date(now.getTime() - 20 * 60000).toISOString() }] }, "me", now)!;
 assert.equal(result.activity.state, "final");
 assert.equal(result.activity.look, "balata");
});

test("Starting Round: a scheduled Play round pops up 30 min before its tee, in its own time zone", () => {
 const lobby = { id: "L1", course: "Pine Needles", scheduledAt: "2026-12-10T18:25:00Z", timeZone: "America/New_York" };
 const start = scheduledPlayActivity(lobby, "", now)!;
 assert.equal(start.key, "play-lobby-L1:1");
 assert.equal(start.activity.state, "pre");
 assert.equal(start.activity.teeTime, "2026-12-10T13:25");
 assert.equal(start.nowLocal, "2026-12-10T13:00");
 assert.equal(scheduledPlayActivity({ ...lobby, scheduledAt: "2026-12-10T18:45:00Z" }, "", now), null, "45 min away: not yet");
 assert.equal(scheduledPlayActivity({ ...lobby, scheduledAt: "2026-12-10T17:55:00Z" }, "", now), null, "tee time passed");
});

test("background updates show final for a submitted card while keeping its scores", () => {
 const submitted = { ...round, players: [{ ...round.players[0], submittedAt: now.toISOString() }] };
 const result = playLiveRound(submitted, "me", now, true)!;
 assert.equal(result.activity.state, "final"); assert.equal(result.activity.thru, 2);
});

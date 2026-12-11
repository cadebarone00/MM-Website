import { test } from "node:test";
import assert from "node:assert/strict";
import type { SharedRound } from "@/lib/platform/sharedRoundTypes";
import { playLiveRound } from "./playLiveRound.ts";
const now = new Date("2026-12-10T18:00:00Z");
const round = { id: "abc", status: "live", players: [{ profileId: "me", name: "Golfer", status: "joined" }], setup: { holes: "back", course: { name: "Course", par: Array(18).fill(4) } }, holes: [{ profileId: "me", hole: 10, strokes: 3 }, { profileId: "me", hole: 11, strokes: 5 }, { profileId: "other", hole: 12, strokes: 3 }, { profileId: "me", hole: 1, strokes: 3 }] } as unknown as SharedRound;
test("Play activity uses only my scores on the selected nine", () => {
 const result = playLiveRound(round, "me", now)!;
 assert.equal(result.key, "play-abc:1"); assert.equal(result.activity.toPar, 0); assert.equal(result.activity.thru, 2); assert.equal(result.activity.holes, 9);
});
test("does not show another player's round, a submitted card or an ended round", () => {
 assert.equal(playLiveRound(round, "other", now), null);
 assert.equal(playLiveRound({ ...round, status: "ended" }, "me", now), null);
 assert.equal(playLiveRound({ ...round, players: [{ ...round.players[0], submittedAt: now.toISOString() }] }, "me", now), null);
});

test("background updates show final for a submitted card while keeping its scores", () => {
 const submitted = { ...round, players: [{ ...round.players[0], submittedAt: now.toISOString() }] };
 const result = playLiveRound(submitted, "me", now, true)!;
 assert.equal(result.activity.state, "final"); assert.equal(result.activity.thru, 2);
});

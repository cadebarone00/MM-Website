import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import type { PersonalRoundSetup } from "@/lib/platform/personalRound";
import { createTwoPlayerRound, mockTwoPlayerReply, resetTwoPlayer, setTwoPlayerSaveFails, setTwoPlayerViewer, SIM_CAM_ID, startTwoPlayer, stopTwoPlayer, twoPlayerState } from "./mockTwoPlayer.ts";
import { SAMPLE_SCORING_COURSE as course } from "./scoringSamples.ts";

/** Two-player Play simulator (owner 2026-12-07): one pretend round, answered as whichever player is "holding the phone". */
afterEach(() => stopTwoPlayer());
const CADE = "cade-id";
const setup = (part: Partial<PersonalRoundSetup> = {}): PersonalRoundSetup => ({
  course, tee: { name: "Blue", rating: 71.8, slope: 129 }, holes: "front", stats: false, countForHandicap: true, datePlayed: "2026-12-07",
  scoring: "everyone", attestPairs: [[CADE, SIM_CAM_ID]], players: [{ profileId: SIM_CAM_ID, name: "Cam Latto", handicap: 8 }], ...part,
});
const call = (path: string, method = "GET", body?: unknown) => {
  const reply = mockTwoPlayerReply(path, method, body);
  assert.ok(reply, `answered ${method} ${path}`);
  return { status: reply.status, body: JSON.parse(reply.text) };
};
const CADE_SCORES = [4, 5, 3, 5, 4, 4, 3, 6, 4], CAM_SCORES = [5, 4, 4, 5, 4, 5, 3, 5, 4];
const card = (scores: number[]) => ({ strokes: [...scores, ...course.par.slice(9)], putts: Array(18).fill(null), fairways: Array(18).fill(null), greens: Array(18).fill(null) });

test("closed: the real server answers", () => {
  assert.equal(mockTwoPlayerReply("/api/rounds/invites", "GET", undefined), null);
});

test("Cam sees no invite until Cade starts, then joins; each only scores themselves", () => {
  startTwoPlayer(CADE);
  setTwoPlayerViewer("cam");
  assert.deepEqual(call("/api/rounds/invites").body.invites, []);
  const id = createTwoPlayerRound(setup())!;
  assert.equal(call("/api/rounds/invites").body.invites[0].roundId, id);
  assert.equal(call("/api/rounds/shared").body.id, null, "invited, not joined: no live round yet");
  assert.equal(call(`/api/rounds/shared/${id}`, "POST", { action: "join" }).status, 200);
  assert.equal(twoPlayerState()!.camStatus, "joined");
  assert.equal(call("/api/rounds/shared").body.id, id);
  assert.equal(call(`/api/rounds/shared/${id}`).body.me, SIM_CAM_ID);
  // Everyone round: Cam can't touch Cade's card.
  assert.equal(call(`/api/rounds/shared/${id}`, "POST", { action: "strokes", player: CADE, hole: 1, strokes: 4 }).status, 403);
  assert.equal(call(`/api/rounds/shared/${id}`, "POST", { action: "strokes", player: SIM_CAM_ID, hole: 1, strokes: 5 }).status, 200);
  setTwoPlayerViewer("cade");
  assert.equal(call(`/api/rounds/shared/${id}`).body.me, CADE);
  assert.equal(call(`/api/rounds/shared/${id}`).body.round.holes.find((h: { profileId: string }) => h.profileId === SIM_CAM_ID).strokes, 5, "Cade sees Cam's score");
});

test("attesting: both enter both cards; a mismatch blocks Submit; both submit and the round ends", () => {
  startTwoPlayer(CADE);
  const id = createTwoPlayerRound(setup())!;
  setTwoPlayerViewer("cam");
  call(`/api/rounds/shared/${id}`, "POST", { action: "join" });
  const enter = (who: "cade" | "cam", own: number[], other: number[], offHole?: number) => {
    setTwoPlayerViewer(who);
    const meId = who === "cade" ? CADE : SIM_CAM_ID, partner = who === "cade" ? SIM_CAM_ID : CADE;
    own.forEach((strokes, i) => call(`/api/rounds/shared/${id}`, "POST", { action: "strokes", player: meId, hole: i + 1, strokes }));
    other.forEach((strokes, i) => call(`/api/rounds/shared/${id}`, "POST", { action: "attest", player: partner, hole: i + 1, strokes: i + 1 === offHole ? strokes + 1 : strokes }));
  };
  enter("cade", CADE_SCORES, CAM_SCORES);
  enter("cam", CAM_SCORES, CADE_SCORES, 4); // Cam has Cade one too many on 4
  setTwoPlayerViewer("cade");
  const submit = (scores: number[]) => call("/api/rounds/personal", "POST", { setup: setup(), card: card(scores), startedAt: id });
  const refused = submit(CADE_SCORES);
  assert.equal(refused.status, 409);
  assert.match(refused.body.message, /don't match on hole 4/);
  // Cam fixes his copy; Cade submits, then Cam: the round ends.
  setTwoPlayerViewer("cam");
  call(`/api/rounds/shared/${id}`, "POST", { action: "attest", player: CADE, hole: 4, strokes: CADE_SCORES[3] });
  setTwoPlayerViewer("cade");
  assert.equal(submit(CADE_SCORES).body.ok, true);
  assert.equal(twoPlayerState()!.ended, false, "still waiting on Cam");
  assert.equal(call(`/api/rounds/shared/${id}`, "POST", { action: "strokes", player: CADE, hole: 1, strokes: 9 }).status, 403, "a submitted card is locked");
  setTwoPlayerViewer("cam");
  const camDone = submit(CAM_SCORES);
  assert.equal(camDone.body.ok, true);
  assert.equal(camDone.body.ended, true);
  assert.equal(twoPlayerState()!.ended, true);
});

test("Scorekeeper round: only Cade scores (both cards); his submit ends it", () => {
  startTwoPlayer(CADE);
  const id = createTwoPlayerRound(setup({ scoring: "keeper", attestPairs: undefined }))!;
  setTwoPlayerViewer("cam");
  call(`/api/rounds/shared/${id}`, "POST", { action: "join" });
  assert.equal(call(`/api/rounds/shared/${id}`, "POST", { action: "strokes", player: SIM_CAM_ID, hole: 1, strokes: 5 }).status, 403);
  setTwoPlayerViewer("cade");
  assert.equal(call(`/api/rounds/shared/${id}`, "POST", { action: "strokes", player: SIM_CAM_ID, hole: 1, strokes: 5 }).status, 200);
  assert.equal(call("/api/rounds/personal", "POST", { setup: setup({ scoring: "keeper", attestPairs: undefined }), card: card(CADE_SCORES), startedAt: id }).body.ended, true);
});

test("Save = Fails, and Reset round starts over with a new round id", () => {
  startTwoPlayer(CADE);
  const id = createTwoPlayerRound(setup({ attestPairs: undefined }))!;
  setTwoPlayerSaveFails(true);
  assert.equal(call("/api/rounds/personal", "POST", { setup: setup(), card: card(CADE_SCORES), startedAt: id }).status, 500);
  resetTwoPlayer();
  assert.equal(twoPlayerState()!.roundId, null);
  assert.notEqual(createTwoPlayerRound(setup()), id);
});

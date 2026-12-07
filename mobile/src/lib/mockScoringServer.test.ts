import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import { submitCard } from "@/lib/platform/roundScoring";
import { mockScoringReply, startMockScoring, stopMockScoring } from "./mockScoringServer.ts";
import { SAMPLE_SCORING_COURSE as course, sampleStats, sampleStrokes } from "./scoringSamples.ts";

afterEach(() => stopMockScoring());
const today = new Date().toLocaleDateString("en-CA");
const tee = { name: "Blue", rating: 71.8, slope: 129 };
const importBody = (withStats: boolean) => {
  const strokes = sampleStrokes("18", "all");
  const stats = sampleStats(strokes);
  return {
    importId: "sim-test", datePlayed: today, holes: "18", tee,
    course: { ref: course.ref, name: course.name, place: course.place, par: course.par },
    strokes, ...(withStats ? { stats } : {}),
  };
};

test("no simulator open: the real server answers", () => {
  assert.equal(mockScoringReply("/api/rounds/import", "POST", importBody(false)), null);
});

test("only scoring saves are answered (reads and other calls go to the real server)", () => {
  startMockScoring({ saveFails: false });
  assert.equal(mockScoringReply("/api/rounds/course/x", "GET", undefined), null);
  assert.equal(mockScoringReply("/api/app/profile?view=settings", "GET", undefined), null);
  assert.equal(mockScoringReply("/api/rounds/import", "GET", undefined), null);
});

test("Import Round save (scores and with stats) gives back a round using the real rules", () => {
  startMockScoring({ saveFails: false });
  for (const withStats of [false, true]) {
    const reply = mockScoringReply("/api/rounds/import", "POST", importBody(withStats));
    assert.ok(reply);
    assert.equal(reply.status, 201);
    const body = JSON.parse(reply.text) as { ok: boolean; round: { id: string; total: number; holes: { putts: number | null }[] } };
    assert.equal(body.ok, true);
    assert.match(body.round.id, /^sim-import-/);
    assert.equal(body.round.total, (sampleStrokes("18", "all") as number[]).reduce((a, b) => a + b, 0));
    assert.equal(body.round.holes[0].putts !== null, withStats);
  }
});

test("Play save (stats off and on) gives back a round", () => {
  startMockScoring({ saveFails: false });
  for (const stats of [false, true]) {
    const strokes = sampleStrokes("front", "all");
    const setup = { course, tee, holes: "front" as const, stats, countForHandicap: true, datePlayed: today };
    const card = submitCard({ par: course.par, holes: "front", strokes, ...sampleStats(strokes), stats });
    const reply = mockScoringReply("/api/rounds/personal", "POST", { setup, card, startedAt: new Date().toISOString() });
    assert.ok(reply);
    const body = JSON.parse(reply.text) as { ok: boolean; round: { id: string; holesPlayed: number }; members: unknown[] };
    assert.equal(body.ok, true);
    assert.match(body.round.id, /^sim-play-/);
    assert.equal(body.round.holesPlayed, 9);
    assert.deepEqual(body.members, []);
  }
});

test("Save = Fails answers with the server's error", () => {
  startMockScoring({ saveFails: true });
  const reply = mockScoringReply("/api/rounds/import", "POST", importBody(false));
  assert.ok(reply);
  assert.equal(reply.status, 500);
  assert.equal((JSON.parse(reply.text) as { ok: boolean }).ok, false);
});

test("sample starts fill the right holes", () => {
  assert.equal(sampleStrokes("18", "empty").filter((s) => s !== null).length, 0);
  assert.equal(sampleStrokes("18", "half").filter((s) => s !== null).length, 9);
  assert.equal(sampleStrokes("18", "lastHole").findIndex((s) => s === null), 17);
  const back = sampleStrokes("back", "half");
  assert.equal(back.slice(0, 9).every((s) => s === null), true);
  assert.equal(back.filter((s) => s !== null).length, 4);
  const stats = sampleStats(sampleStrokes("18", "all"));
  assert.equal(stats.fairways[2], null); // hole 3 is a par 3: no fairway
});

test("pretend round with friends: Cam copies my scores, a mismatch blocks Submit, matching cards save", async () => {
  const { SIM_ROUND_ID, setMockPartnerOff, startMockSharedRound } = await import("./mockScoringServer.ts");
  startMockScoring({ saveFails: false });
  const setup = { course, tee, holes: "front" as const, stats: false, countForHandicap: true, datePlayed: today, scoring: "everyone" as const, attestPairs: [["me", "cam"]] as [string, string][] };
  const camScores = [5, 4, 4, 5, 4, 5, 3, 5, 4];
  startMockSharedRound({
    id: SIM_ROUND_ID, host: "me", status: "live", setup, startedAt: "2026-12-07T15:00:00Z",
    players: [{ profileId: "me", name: "You", position: 0, status: "joined" }, { profileId: "cam", name: "Cam Latto", position: 1, status: "joined" }],
    holes: camScores.map((strokes, i) => ({ profileId: "cam", hole: i + 1, strokes })), guestHoles: [], picks: [], attestHoles: [],
  }, "me", null);
  const post = (body: unknown) => mockScoringReply(`/api/rounds/shared/${SIM_ROUND_ID}`, "POST", body);
  const mine = [4, 5, 3, 5, 4, 4, 3, 6, 4];
  mine.forEach((strokes, i) => { post({ action: "strokes", player: "me", hole: i + 1, strokes }); post({ action: "attest", player: "cam", hole: i + 1, strokes: camScores[i] }); });
  const got = JSON.parse(mockScoringReply(`/api/rounds/shared/${SIM_ROUND_ID}`, "GET", undefined)!.text) as { round: { attestHoles: { attesterId: string; hole: number; strokes: number }[] }; me: string };
  assert.equal(got.me, "me");
  assert.deepEqual(got.round.attestHoles.filter((a) => a.attesterId === "cam").sort((a, b) => a.hole - b.hole).map((a) => a.strokes), mine, "Cam copies what I enter");

  const card = { strokes: [...mine, ...course.par.slice(9)], putts: Array(18).fill(null), fairways: Array(18).fill(null), greens: Array(18).fill(null) };
  const submit = () => mockScoringReply("/api/rounds/personal", "POST", { setup, card, startedAt: SIM_ROUND_ID })!;
  setMockPartnerOff(4);
  const refused = submit();
  assert.equal(refused.status, 409);
  assert.match(JSON.parse(refused.text).message, /don't match on hole 4/);
  setMockPartnerOff(null);
  const ok = submit();
  assert.equal(ok.status, 200);
  assert.equal(JSON.parse(ok.text).ok, true);
});

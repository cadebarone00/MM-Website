import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import { submitCard } from "@/lib/platform/roundScoring";
import { GREEN } from "@/lib/platform/golfGps/shots/fixtures";
import { holeStep, startHole } from "@/lib/platform/golfGps/shots/flow";
import { lieAt } from "@/lib/platform/golfGps/shots/lie";
import type { GpsScoringCourse } from "@/lib/platform/golfGps/courseMap/gpsScoringCourse";
import {
  downloadedGpsCourse, mockScoringReply, sampleGpsCourse, simScoringCourse, sampleGpsDraft, sampleGpsMarkers, sampleGpsPoint, setMockGpsCourseReady, setMockGpsFolder, setMockGpsSignal, startMockGps, startMockScoring, stopMockScoring,
  type SampleGpsDraft,
} from "./mockScoringServer.ts";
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

// ---- GPS Scoring simulator (GPS scoring plan 3, Task 9): the course shapes, tees and pins, and shots. ----
const GPS_REF = "sim-gps";
const GPS_ROUND = "sim-gps-round";
const startGps = (withMarkers = false) => {
  const gps = sampleGpsCourse(GPS_REF, course.par);
  startMockScoring({ saveFails: false });
  startMockGps(GPS_ROUND, gps, "me", withMarkers ? sampleGpsMarkers(gps, "me") : []);
  return gps;
};
const greenRing = (feature: { geometry: unknown }) => (feature.geometry as { coordinates: [number, number][][] }).coordinates[0];

test("GPS round: a finished hole's shots answer the 3D shot page, only on a course with a 3D folder", () => {
  startGps();
  const ask = () => JSON.parse(mockScoringReply("/api/app/live-rounds/me/shots?key=play:x", "GET", undefined)!.text).data;
  const put = (hole: unknown) => mockScoringReply(`/api/rounds/shared/${GPS_ROUND}/shots`, "PUT", { hole });
  assert.equal(put(sampleGpsDraft(1, "rundown"))?.status, 200);
  assert.equal(ask(), null);
  setMockGpsFolder("pete-dye");
  assert.deepEqual([ask().course, ask().holes.map((h: { hole: number }) => h.hole), ask().holes[0].shots.length], ["pete-dye", [1], 4]);
  stopMockScoring();
});

test("GPS sample course: 18 holes, each the fixture hole moved over, pars from the round's course", () => {
  const gps = sampleGpsCourse(GPS_REF, course.par);
  assert.equal(gps.ref, GPS_REF);
  assert.deepEqual(gps.holes.map((h) => h.number), Array.from({ length: 18 }, (_, i) => i + 1));
  assert.deepEqual(gps.holes.map((h) => h.par), course.par);
  const lngShift = (n: number) => greenRing(gps.holes[n - 1].features.find((f) => f.kind === "green")!)[0][0] - greenRing(GREEN)[0][0];
  assert.ok(Math.abs(lngShift(1)) < 1e-9, "hole 1 sits on the fixture");
  assert.ok(lngShift(2) > 0.001 && Math.abs(lngShift(3) - 2 * lngShift(2)) < 1e-9, "each hole one step further east");
  for (const hole of gps.holes) {
    for (const kind of ["tee", "green", "fairway", "water", "penalty_area", "out_of_bounds"]) assert.ok(hole.features.some((f) => f.kind === kind), `hole ${hole.number} has ${kind}`);
    assert.equal(new Set(hole.features.map((f) => f.id)).size, hole.features.length, "feature ids are unique");
    assert.ok(hole.features.every((f) => f.holes.length === 1 && f.holes[0] === hole.number));
  }
  const five = gps.holes[4].features;
  assert.equal(lieAt(sampleGpsPoint(5, 210, 25), five).lie, "water");
  assert.equal(lieAt(sampleGpsPoint(5, 260, -35), five).lie, "penalty_area");
  assert.equal(lieAt(sampleGpsPoint(5, 200, 70), five).lie, "out_of_bounds");
  assert.equal(lieAt(sampleGpsPoint(5, 350, 0), five).lie, "green");
});

test("GPS sample drafts resume into each simulator state", () => {
  const features = sampleGpsCourse(GPS_REF, course.par).holes[0].features;
  const resume = (state: SampleGpsDraft) => {
    const draft = sampleGpsDraft(1, state);
    for (const shot of draft.shots) if (shot.end && !shot.holed && shot.lie !== "green") assert.equal(shot.lie, lieAt(shot.end, features).lie, "each dot's lie is the map's");
    return startHole(1, draft.tee, draft.pin, draft);
  };
  const green = resume("on_green");
  assert.equal(green.onGreen, true);
  assert.equal(green.done, false);
  const penalty = resume("penalty");
  assert.equal(penalty.done, false);
  assert.equal(holeStep(penalty, { type: "drop", point: sampleGpsPoint(1, 210, 25) }, features).prompt?.kind, "penalty_area", "one drag into the water away from Penalty Area");
  assert.equal(holeStep(penalty, { type: "penalty" }, features).prompt?.kind, "penalty", "the Penalty button asks Penalty");
  const rundown = resume("rundown");
  assert.equal(rundown.done, true);
  assert.equal(rundown.hole.ending, "holed");
  const picked = resume("picked_up");
  assert.equal(picked.done, true);
  assert.equal(picked.hole.ending, "picked_up");
});

test("GPS: the course route answers the sample course, or 409 when Course not ready", () => {
  assert.equal(mockScoringReply(`/api/courses/${GPS_REF}/gps-scoring`, "GET", undefined), null, "no simulator open");
  const gps = startGps();
  const reply = mockScoringReply(`/api/courses/${GPS_REF}/gps-scoring`, "GET", undefined)!;
  assert.equal(reply.status, 200);
  assert.deepEqual(JSON.parse(reply.text), { ok: true, course: gps });
  assert.equal(mockScoringReply("/api/courses/other-course/gps-scoring", "GET", undefined), null, "other courses go to the real server");
  setMockGpsCourseReady(false);
  const off = mockScoringReply(`/api/courses/${GPS_REF}/gps-scoring`, "GET", undefined)!;
  assert.equal(off.status, 409);
  assert.equal(JSON.parse(off.text).ok, false);
});

test("GPS: a marker set (POST) then GET gives it back; a change (PUT) adds a revision; a wrong revision is stale", () => {
  startGps();
  const base = `/api/rounds/shared/${GPS_ROUND}/markers`;
  assert.deepEqual(JSON.parse(mockScoringReply(base, "GET", undefined)!.text), { ok: true, markers: [] });
  const set = JSON.parse(mockScoringReply(base, "POST", { hole: 3, kind: "tee", lat: 33.8, lng: -116.4, shared: false })!.text);
  assert.equal(set.ok, true);
  assert.equal(set.status, "saved");
  assert.equal(set.marker.hole, 3);
  assert.equal(set.marker.kind, "tee");
  assert.deepEqual(set.marker.point, { lat: 33.8, lng: -116.4 });
  assert.equal(set.marker.shared, false);
  assert.equal(set.marker.revision, 1);
  assert.deepEqual(JSON.parse(mockScoringReply(base, "GET", undefined)!.text).markers, [set.marker]);
  assert.equal(JSON.parse(mockScoringReply(base, "POST", { hole: 3, kind: "tee", lat: 33.81, lng: -116.4, shared: false })!.text).status, "already_set");
  const changed = JSON.parse(mockScoringReply(`${base}/${set.marker.id}`, "PUT", { lat: 33.801, lng: -116.4, expectedRevision: 1 })!.text);
  assert.equal(changed.status, "changed");
  assert.equal(changed.marker.revision, 2);
  assert.equal(JSON.parse(mockScoringReply(`${base}/${set.marker.id}`, "PUT", { lat: 33.802, lng: -116.4, expectedRevision: 1 })!.text).status, "stale");
  assert.equal(mockScoringReply(base, "POST", { hole: 3, kind: "flag", lat: 33.8, lng: -116.4, shared: false })!.status, 400);
});

test("GPS: a shots PUT then GET gives the hole back; a broken hole is 400", () => {
  startGps();
  const path = `/api/rounds/shared/${GPS_ROUND}/shots`;
  assert.deepEqual(JSON.parse(mockScoringReply(path, "GET", undefined)!.text), { ok: true, holes: [] });
  const hole = sampleGpsDraft(1, "rundown");
  const put = mockScoringReply(path, "PUT", { hole })!;
  assert.equal(put.status, 200);
  assert.deepEqual(JSON.parse(put.text), { ok: true });
  assert.deepEqual(JSON.parse(mockScoringReply(path, "GET", undefined)!.text), { ok: true, holes: [hole] });
  assert.equal(mockScoringReply(path, "PUT", { hole: { hole: 1 } })!.status, 400);
});

test("GPS: No signal makes shots PUTs and marker saves fail with no HTTP status", () => {
  startGps();
  setMockGpsSignal(false);
  const base = `/api/rounds/shared/${GPS_ROUND}`;
  assert.throws(() => mockScoringReply(`${base}/shots`, "PUT", { hole: sampleGpsDraft(1, "rundown") }), /Network request failed/);
  assert.throws(() => mockScoringReply(`${base}/markers`, "POST", { hole: 1, kind: "tee", lat: 33.8, lng: -116.4, shared: false }), /Network request failed/);
  setMockGpsSignal(true);
  assert.equal(mockScoringReply(`${base}/shots`, "PUT", { hole: sampleGpsDraft(1, "rundown") })!.status, 200);
  assert.equal(JSON.parse(mockScoringReply(`${base}/shots`, "GET", undefined)!.text).holes.length, 1);
});

// ---- GPS Scoring simulator on a real course (owner 2026-12-19: Pete Dye Challenge) ----
const REAL_REF = "maroon:8d216375-78d5-4c7a-aaa2-a70a947c7834";
/** A small stand-in for a downloaded real course: square tee and green near La Quinta, CA, `count` holes listed out of order. */
const realCourse = (count: number) => {
  const square = (lat: number, lng: number) => [[[lng, lat], [lng + 0.0001, lat], [lng + 0.0001, lat + 0.0001], [lng, lat + 0.0001], [lng, lat]]];
  const holes = Array.from({ length: count }, (_, i) => {
    const number = i + 1, lat = 33.69 + i * 0.002;
    return { number, par: [4, 5, 3][i % 3], features: [
      { id: `tee-${number}`, kind: "tee" as const, source: "osm" as const, holes: [number], geometry: { type: "Polygon" as const, coordinates: square(lat, -116.3) } },
      { id: `green-${number}`, kind: "green" as const, source: "osm" as const, holes: [number], geometry: { type: "Polygon" as const, coordinates: square(lat + 0.003, -116.3) } },
    ] };
  });
  return { ref: REAL_REF, name: "Pete Dye Challenge", version: "abc123", holes: holes.reverse() } as unknown as GpsScoringCourse;
};

test("real course: the pretend round's pars are the downloaded holes' pars, in hole order", () => {
  const eighteen = simScoringCourse(course, realCourse(18));
  assert.equal(eighteen.ref, REAL_REF);
  assert.equal(eighteen.name, "Pete Dye Challenge");
  assert.deepEqual(eighteen.par, Array.from({ length: 18 }, (_, i) => [4, 5, 3][i % 3]));
  assert.ok(eighteen.tees.length > 0 && eighteen.tees.every((t) => t.holeYards === undefined), "no made-up yardages");
  assert.equal(eighteen.strokeIndex, undefined);
  const nine = simScoringCourse(course, realCourse(9));
  assert.equal(nine.par.length, 9);
  assert.deepEqual(nine.par, [4, 5, 3, 4, 5, 3, 4, 5, 3]);
});

test("real course: a download is used only when it is a 200 { ok, course } for that ref with holes", () => {
  const real = realCourse(18);
  assert.deepEqual(downloadedGpsCourse(REAL_REF, { status: 200, body: { ok: true, course: real } }), real);
  for (const reply of [
    { status: 401, body: null }, { status: 404, body: { ok: false, error: "x" } }, { status: 409, body: { ok: false, error: "x" } },
    { status: 500, body: null }, { status: 0, body: null }, { status: 200, body: { ok: false } },
    { status: 200, body: { ok: true, course: { ...real, ref: "other" } } }, { status: 200, body: { ok: true, course: { ...real, holes: [] } } },
    { status: 200, body: { ok: true, course: { ...real, holes: [{ number: 1 }] } } },
  ]) assert.equal(downloadedGpsCourse(REAL_REF, reply), null, `status ${reply.status}`);
});

test("real course: the pretend server answers its course route like production, and still answers markers and shots", () => {
  const real = realCourse(18);
  startMockScoring({ saveFails: false });
  startMockGps(GPS_ROUND, real, "me", []);
  const reply = mockScoringReply(`/api/courses/${encodeURIComponent(REAL_REF)}/gps-scoring`, "GET", undefined)!;
  assert.equal(reply.status, 200);
  assert.deepEqual(JSON.parse(reply.text), { ok: true, course: real });
  assert.equal(mockScoringReply(`/api/courses/${encodeURIComponent(GPS_REF)}/gps-scoring`, "GET", undefined), null, "the sample course is not answered now");
  assert.deepEqual(JSON.parse(mockScoringReply(`/api/rounds/shared/${GPS_ROUND}/markers`, "GET", undefined)!.text), { ok: true, markers: [] });
  assert.deepEqual(JSON.parse(mockScoringReply(`/api/rounds/shared/${GPS_ROUND}/shots`, "GET", undefined)!.text), { ok: true, holes: [] });
  // A real-world tee spot on hole 7 (La Quinta, CA) is taken.
  const set = JSON.parse(mockScoringReply(`/api/rounds/shared/${GPS_ROUND}/markers`, "POST", { hole: 7, kind: "tee", lat: 33.70205, lng: -116.29995, shared: false })!.text);
  assert.equal(set.ok, true);
  assert.equal(set.status, "saved");
  assert.deepEqual(set.marker.point, { lat: 33.70205, lng: -116.29995 });
  // Tee and pin saved: the middle of each real hole's tee box and green.
  startMockGps(GPS_ROUND, real, "me", sampleGpsMarkers(real, "me"));
  const markers = JSON.parse(mockScoringReply(`/api/rounds/shared/${GPS_ROUND}/markers`, "GET", undefined)!.text).markers as { hole: number }[];
  assert.equal(markers.length, 36);
  // Course not ready still answers 409 for the real course and its markers.
  setMockGpsCourseReady(false);
  assert.equal(mockScoringReply(`/api/courses/${encodeURIComponent(REAL_REF)}/gps-scoring`, "GET", undefined)!.status, 409);
  assert.equal(mockScoringReply(`/api/rounds/shared/${GPS_ROUND}/markers`, "GET", undefined)!.status, 409);
});

test("GPS: markers can start saved (Tee and pin saved), and stopping the simulator forgets everything", () => {
  const gps = startGps(true);
  const markers = JSON.parse(mockScoringReply(`/api/rounds/shared/${GPS_ROUND}/markers`, "GET", undefined)!.text).markers as { hole: number; kind: string }[];
  assert.equal(markers.length, 36);
  assert.ok(gps.holes.every((h) => markers.some((m) => m.hole === h.number && m.kind === "tee") && markers.some((m) => m.hole === h.number && m.kind === "pin")));
  stopMockScoring();
  startMockScoring({ saveFails: false });
  assert.equal(mockScoringReply(`/api/rounds/shared/${GPS_ROUND}/markers`, "GET", undefined), null);
});

test("Save: No signal: a score sent to the pretend round never gets an answer, and goes through once signal is back", async () => {
  const { SIM_ROUND_ID, mockScoringReply, startMockScoring, startMockSharedRound, stopMockScoring } = await import("./mockScoringServer.ts");
  const round = { id: SIM_ROUND_ID, host: "me", status: "live", setup: { holes: "18" }, startedAt: "", players: [], holes: [], guestHoles: [], picks: [], attestHoles: [] };
  const post = () => mockScoringReply(`/api/rounds/shared/${SIM_ROUND_ID}`, "POST", { action: "strokes", player: "me", hole: 1, strokes: 4 });
  startMockScoring({ saveFails: false, noSignal: true });
  startMockSharedRound(round as never, "me", null);
  assert.throws(post, /no signal/);
  // Reading the round still answers, and nothing was saved.
  assert.equal(JSON.parse(mockScoringReply(`/api/rounds/shared/${SIM_ROUND_ID}`, "GET", null)!.text).round.holes.length, 0);
  startMockScoring({ saveFails: false });
  startMockSharedRound(round as never, "me", null);
  assert.equal(post()?.status, 200);
  stopMockScoring();
});

test("the pretend tournament: my attester copies my score (or is one off / not in), I keep my player's, and submit needs my row green", async () => {
  const { PARTNER_NOT_IN, SIM_TOURNEY_ID, mockScoringReply, mockTourney, setMockTourneyPartnerOff, startMockScoring, startMockTourney, stopMockScoring } = await import("./mockScoringServer.ts");
  const { tourneyCardRows } = await import("@/lib/platform/codeTournaments");
  const par = Array(18).fill(4);
  const t = { id: SIM_TOURNEY_ID, code: "SIM123", name: "Sim", organizer: "c", organizerPlays: true, scoring: "Gross", status: "live", createdAt: "",
    rounds: [{ number: 1, setup: { course: { ref: "c", name: "C", place: "", par, strokeIndex: par.map((_, i) => i + 1) }, tee: null }, date: "2026-12-30" }],
    players: ["me", "b", "c"].map((profileId) => ({ profileId, name: profileId, username: null, handicap: 0 })),
    holes: par.map((p, i) => ({ profileId: "b", round: 1, hole: i + 1, strokes: p })), cards: [], attests: [] };
  const post = (body: object) => mockScoringReply(`/api/app/code-tournaments/${SIM_TOURNEY_ID}`, "POST", body);
  startMockScoring({ saveFails: false });
  startMockTourney(t as never, "me", 4);
  for (let hole = 1; hole <= 18; hole++) {
    assert.equal(post({ action: "strokes", round: 1, hole, strokes: 4 })?.status, 200);
    assert.equal(post({ action: "attest", round: 1, hole, player: "b", strokes: 4 })?.status, 200);
  }
  // Hole 4 is one off on my attester's copy: my row is red there, and the pretend server refuses the submit.
  let rows = tourneyCardRows(mockTourney()!, "me", 1);
  assert.deepEqual([rows.own.mismatch, rows.attest?.done], [[4], true]);
  assert.equal(post({ action: "submit", round: 1 })?.status, 400);
  setMockTourneyPartnerOff(PARTNER_NOT_IN);
  assert.equal(tourneyCardRows(mockTourney()!, "me", 1).own.open.length, 18);
  setMockTourneyPartnerOff(null);
  rows = tourneyCardRows(mockTourney()!, "me", 1);
  assert.equal(rows.ready, true);
  assert.equal(post({ action: "submit", round: 1 })?.status, 200);
  assert.equal(mockTourney()!.cards.length, 1);
  // No signal: a save never gets an answer.
  startMockScoring({ saveFails: false, noSignal: true });
  assert.throws(() => post({ action: "attest", round: 1, hole: 1, player: "b", strokes: 5 }), /no signal/);
  stopMockScoring();
  assert.equal(mockTourney(), null);
});

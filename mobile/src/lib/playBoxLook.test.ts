import { test } from "node:test";
import assert from "node:assert/strict";
import { formatMatchStatus, formatMatchup, formatToPar, playBoxLines } from "./playBoxLook.ts";

const trip = { kind: "trip" as const, event: "Cabo Trip", roundLabel: "Round 2" };
const twoVtwo = (up: number) => ({ us: ["Cade", "Cam"], them: ["Jake", "Tom"], up });

test("to par: minus sign, E, plus", () => {
  assert.equal(formatToPar(-2), "−2");
  assert.equal(formatToPar(0), "E");
  assert.equal(formatToPar(3), "+3");
});

test("a joined player views an upcoming round while only its host can start it", () => {
  const round = { kind: "play" as const, event: "Oak", roundLabel: null, point: "before" as const, teeTime: "9:30 AM", match: null };
  assert.equal(playBoxLines({ ...round, canStart: false }).button, "View Round");
  assert.equal(playBoxLines({ ...round, canStart: true }).button, "Start Round");
});

test("match: status and names, 1v1 and 2v2", () => {
  assert.equal(formatMatchStatus(2), "2 UP");
  assert.equal(formatMatchStatus(-1), "1 DN");
  assert.equal(formatMatchStatus(0), "ALL SQUARE");
  assert.equal(formatMatchup(twoVtwo(0)), "Cade & Cam vs Jake & Tom");
  assert.equal(formatMatchup({ us: ["Cade"], them: ["Jake"], up: 0 }), "Cade vs Jake");
});

test("title: Play names the course, events name the event and round", () => {
  assert.equal(playBoxLines({ kind: "play", event: "Balata GC", roundLabel: null, point: "before", teeTime: null, match: null }).title, "PLAY · BALATA GC");
  assert.equal(playBoxLines({ ...trip, point: "before", teeTime: null, match: null }).title, "CABO TRIP · ROUND 2");
});

test("before tee off: tee time big, Start Round", () => {
  assert.deepEqual(playBoxLines({ ...trip, point: "before", teeTime: "9:40 AM", match: twoVtwo(0) }),
    { title: "CABO TRIP · ROUND 2", matchup: "Cade & Cam vs Jake & Tom", big: "9:40 AM", detail: "Tee time", button: "Start Round" });
  const ready = playBoxLines({ ...trip, point: "before", teeTime: null, match: null });
  assert.equal(ready.big, "Ready");
  assert.equal(ready.detail, "to tee off");
});

test("mid-round match play: names, match status big, score + hole under", () => {
  assert.deepEqual(playBoxLines({ ...trip, point: "playing", toPar: -2, thru: 7, hole: 8, match: twoVtwo(2), place: null }),
    { title: "CABO TRIP · ROUND 2", matchup: "Cade & Cam vs Jake & Tom", big: "2 UP", detail: "−2 thru 7 · On 8", button: "Continue" });
});

test("mid-round stroke play: score big, thru / hole / place under", () => {
  const lines = playBoxLines({ kind: "tourney", event: "Member-Guest", roundLabel: "Round 1", point: "playing", toPar: 1, thru: 12, hole: 13, match: null, place: "T3" });
  assert.equal(lines.matchup, null);
  assert.equal(lines.big, "+1");
  assert.equal(lines.detail, "thru 12 · On 13 · T3");
});

test("mid-round: first hole and unknown score", () => {
  const first = playBoxLines({ ...trip, point: "playing", toPar: 0, thru: 0, hole: 1, match: null, place: null });
  assert.equal(first.big, null);
  assert.equal(first.detail, "Teed off · On 1");
  assert.equal(playBoxLines({ ...trip, point: "playing", toPar: null, thru: null, hole: null, match: null, place: null }).detail, "Round in progress");
});

test("waiting to attest: Submitted big, count under, View Round", () => {
  const lines = playBoxLines({ ...trip, point: "attest", waitingOn: 2, match: null });
  assert.equal(lines.big, "Submitted");
  assert.equal(lines.detail, "Waiting on 2 to attest");
  assert.equal(lines.button, "View Round");
  assert.equal(playBoxLines({ ...trip, point: "attest", waitingOn: 0, match: null }).detail, null);
});

test("finished today: result or score big, FINAL line, back to Play", () => {
  assert.deepEqual(playBoxLines({ ...trip, point: "final", toPar: -3, strokes: 69, match: twoVtwo(3), result: "Won 3&2", place: null }),
    { title: "CABO TRIP · ROUND 2", matchup: "Cade & Cam vs Jake & Tom", big: "WON 3&2", detail: "FINAL · −3 (69)", button: "Play" });
  const stroke = playBoxLines({ kind: "league", event: "Spring League", roundLabel: "Week 4", point: "final", toPar: 1, strokes: 73, match: null, result: null, place: "4th" });
  assert.equal(stroke.big, "+1");
  assert.equal(stroke.detail, "FINAL · 73 · 4th");
});

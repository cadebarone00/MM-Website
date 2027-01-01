import assert from "node:assert/strict";
import { test } from "node:test";
import type { RoundShots, SharedHole } from "@/lib/platform/golfGps/shots/share";
import { ballLabels, crowdOf, crowdShots, crowdState, crowdView, crowdWords, PLAYER_COLORS, replaySteps, reviewState, scoreChanged, shotHoles, shotLines, shotName, shotPath, shotScopes } from "./shotMap.ts";

const at = (yards: number) => ({ lat: 33.75 + (yards * 0.9144) / 111195, lng: -116.42 });
const hole: SharedHole = { hole: 4, tee: at(0), pin: at(400), ending: "holed", shots: [
  { end: at(250), lie: "water", penalty: 1, drop: at(240), club: "Driver", curve: 0.5 },
  { end: null, lie: null, penalty: 1, replay: true },
  { end: at(392), lie: "green", club: "7 Iron" },
  { end: at(400), lie: "green", holed: true },
] };
const look = { tilt: true, view: "hole" as const, viewReset: 1, inset: { top: 0, bottom: 0 } };

test("the shots in words", () => {
  assert.deepEqual(shotLines(hole).map((l) => `${l.title} ${l.detail}`), ["Driver 250 yd  +1", "Shot 2 Lost ball  +1", "7 Iron 152 yd", "Putt 24 ft  In"]);
});

test("the map: every shot when looking, one more at a time in a replay, nothing to drag", () => {
  const all = reviewState(hole, { ...look, played: null });
  assert.equal(all.review, "all");
  assert.equal(all.dots.length, 3);
  assert.equal(replaySteps(hole), 3);
  assert.deepEqual([all.pin.show, all.canMoveDots, all.guide], [false, false, false]);
  assert.deepEqual(all.dots.map((d) => [!!d.penalty, d.flight?.roll, !!d.onGreen]), [[true, false, false], [false, false, true], [false, true, true]]);
  const one = reviewState(hole, { ...look, played: 1 });
  assert.deepEqual([one.review, one.dots.length], ["play", 1]);
});

test("a hole is marked when it has shots and a score; a changed score is said", () => {
  assert.deepEqual(shotHoles([{ hole: 4 }, { hole: 5 }], [null, null, null, 6, null]), [4]);
  assert.deepEqual(shotHoles(undefined, [4]), []);
  assert.deepEqual([scoreChanged(hole, 6), scoreChanged(hole, 5), scoreChanged(hole, null), scoreChanged({ ...hole, edited: true }, 6)], [false, true, false, true]);
});

test("where each scorecard's shots come from", () => {
  assert.equal(shotPath({ kind: "player", profileId: "a", key: "trip:t:2" }), "/api/app/live-rounds/a/shots?key=trip%3At%3A2");
  assert.equal(shotPath({ kind: "watch", code: "WABCDE", player: "p3", round: 2 }), "/api/watch/WABCDE/hole-shots?player=p3&round=2");
});

const easy: SharedHole = { ...hole, shots: [{ end: at(260), lie: "fairway", club: "Driver" }, { end: at(396), lie: "green", club: "8 Iron" }, { end: at(400), lie: "green", holed: true }] };
const round: RoundShots = { course: "pete-dye", trip: true, players: [{ name: "Cam Latto", group: true, holes: [hole] }, { name: "Chris Lane", group: true, holes: [easy] }, { name: "Drew Hill", group: false, holes: [easy] }] };

test("the toggle: Group and Trip only when they add someone", () => {
  assert.deepEqual(shotScopes(null), ["player"]);
  assert.deepEqual(shotScopes(round), ["player", "group", "trip"]);
  assert.deepEqual(shotScopes({ ...round, trip: false, players: round.players.slice(0, 2) }), ["player", "group"]);
  assert.deepEqual(shotScopes({ ...round, players: [round.players[0], round.players[2]] }), ["player", "trip"]);
});

test("each player has their own colour and initials, the same in Group and Trip", () => {
  assert.deepEqual(ballLabels(["Cam Latto", "Chris Lane", "Drew Hill", "Cher"]), ["CaL", "ChL", "DH", "C"]);
  assert.equal(new Set(PLAYER_COLORS).size, 12);
  const group = crowdOf(round, "group", 4), trip = crowdOf(round, "trip", 4);
  assert.deepEqual(group.map((p) => p.name), ["Cam Latto", "Chris Lane"]);
  assert.deepEqual(trip.slice(0, 2), group);
  assert.deepEqual(crowdOf(round, "trip", 5), []);
});

test("tee shots: one line each from their own start; a lost ball has none; putts look at the green; All leaves out balls in the cup", () => {
  const crowd = crowdOf(round, "trip", 4), show = (shot: number | "all", fly: number | null = null) => crowdState(crowd, { ...look, shot, fly, pick: null });
  const tee = show(0).crowd!;
  assert.deepEqual(tee.shots.map((s) => [s.label, !!s.penalty, s.ball]), [["CaL", true, true], ["ChL", false, true], ["DH", false, true]]);
  assert.deepEqual(tee.stand, [hole.tee.lng, hole.tee.lat]);
  assert.equal(show(1).crowd!.shots.length, 2, "Cam's second was lost");
  assert.ok(show(1).crowd!.stand[1] > hole.tee.lat, "seen from where they were hit");
  assert.equal(show("all").crowd!.shots.filter((s) => !s.ball).length, 3);
  assert.equal(show("all", 0).crowd!.shots.length, 3, "Play on All: one shot at a time");
  assert.deepEqual([crowdShots(crowd), crowdView(crowd, 0), crowdView(crowd, 3), crowdView(crowd, "all")], [4, "hole", "green", "hole"]);
  assert.deepEqual([shotName(0), shotName(1), shotName(2), shotName(3), shotName("all")], ["Tee Shots", "2nd", "3rd", "4th", "All"]);
  assert.equal(crowdWords(crowd[1], 0), "Driver 260 yd");
  assert.equal(crowdWords(crowd[1], 3), null);
});

import assert from "node:assert/strict";
import { test } from "node:test";
import type { HoleFlow } from "@/lib/platform/golfGps/shots/flow";
import type { HoleShots } from "@/lib/platform/golfGps/shots/model";
import { buildScoreState, fromLngLat, scoreMessage, scorePagePath, scoreSetScript, toLngLat, type ScoreInput } from "./scoreView.ts";

const tee = { lat: 30.6, lng: -96.3 };
const pin = { lat: 30.601, lng: -96.3 };
const hole = (shots: HoleShots["shots"], ending: HoleShots["ending"] = null): HoleShots => ({ hole: 3, tee, pin, shots, ending });
const flowOf = (h: HoleShots, extra: Partial<HoleFlow> = {}): HoleFlow => ({ hole: h, prompt: null, placingDrop: false, onGreen: false, done: false, ...extra });
const input = (extra: Partial<ScoreInput> = {}): ScoreInput => ({
  flow: flowOf(hole([])), setting: null, tee, pin, placedAt: null, label: null, view: "hole", viewReset: 0, pinReset: 0, inset: { top: 0, bottom: 0 }, me: null, ...extra,
});

test("the page path names the course folder and hole", () => {
  assert.equal(scorePagePath("pete-dye", 7), "/course-3d/score.html?course=pete-dye&hole=7");
});

test("app points and page points convert both ways in one place", () => {
  assert.deepEqual(toLngLat({ lat: 30.6, lng: -96.3 }), [-96.3, 30.6]);
  assert.deepEqual(fromLngLat([-96.3, 30.6]), { lat: 30.6, lng: -96.3 });
});

test("page messages: state, pin, dot and flag are read; points come back as { lat, lng }", () => {
  assert.deepEqual(scoreMessage(JSON.stringify({ t: "state", state: "ready", hole: 4 })), { t: "state", state: "ready", hole: 4 });
  assert.deepEqual(scoreMessage(JSON.stringify({ t: "pin", lng: -96.3, lat: 30.6, moving: true })), { t: "pin", point: { lat: 30.6, lng: -96.3 }, moving: true });
  assert.deepEqual(scoreMessage(JSON.stringify({ t: "dot", key: 2, lng: -96.3, lat: 30.6, moving: false })), { t: "dot", key: 2, point: { lat: 30.6, lng: -96.3 }, moving: false });
  assert.deepEqual(scoreMessage(JSON.stringify({ t: "flag" })), { t: "flag" });
});

test("anything else from the page is ignored", () => {
  const bad = [
    "", "not json", "null", "[]", "3", JSON.stringify({}), JSON.stringify({ state: "ready", hole: 1 }), // no t
    JSON.stringify({ t: "state", state: "done", hole: 1 }), JSON.stringify({ t: "state", state: "ready", hole: "1" }),
    JSON.stringify({ t: "pin", lng: -96.3, lat: 30.6 }), JSON.stringify({ t: "pin", lng: "-96.3", lat: 30.6, moving: false }),
    JSON.stringify({ t: "pin", lng: 200, lat: 30.6, moving: false }), JSON.stringify({ t: "pin", lng: -96.3, lat: 91, moving: false }),
    '{"t":"pin","lng":1e999,"lat":30.6,"moving":false}', JSON.stringify({ t: "pin", lng: null, lat: 30.6, moving: false }),
    JSON.stringify({ t: "dot", key: -1, lng: -96.3, lat: 30.6, moving: false }), JSON.stringify({ t: "dot", key: 1.5, lng: -96.3, lat: 30.6, moving: false }),
    JSON.stringify({ t: "dot", lng: -96.3, lat: 30.6, moving: false }), JSON.stringify({ t: "wave" }),
  ];
  for (const text of bad) assert.equal(scoreMessage(text), null, text);
});

test("the injected script calls scoreSet with the state and can't break out of the script", () => {
  const state = buildScoreState(input({ label: "</script><script>alert(1)</script>\u2028\u2029" }));
  const script = scoreSetScript(state);
  assert.ok(script.startsWith("window.scoreSet?.("));
  assert.ok(script.endsWith("); true;"));
  assert.ok(!script.includes("</"));
  assert.ok(!script.includes("\u2028") && !script.includes("\u2029"));
  // The JSON inside still means the same state.
  const json = script.slice("window.scoreSet?.(".length, -"); true;".length);
  assert.deepEqual(JSON.parse(json), state);
});

test("shots: dots are the shots with a spot, keyed by their index, numbered as they show", () => {
  const h = hole([
    { end: { lat: 30.6002, lng: -96.3 }, lie: "fairway" },
    { end: null, lie: null, penalty: 1, replay: true }, // lost ball: no dot
    { end: { lat: 30.6008, lng: -96.3 }, lie: "fringe" },
  ]);
  const state = buildScoreState(input({ flow: flowOf(h), label: "88 yd", pinReset: 3, view: "green", viewReset: 2, inset: { top: 90, bottom: 260 }, me: { lat: 30.5, lng: -96.2 } }));
  assert.deepEqual(state.dots, [
    { key: 0, lng: -96.3, lat: 30.6002, label: "1" },
    { key: 2, lng: -96.3, lat: 30.6008, label: "2" },
  ]);
  assert.deepEqual(state.tee, [-96.3, 30.6]);
  assert.deepEqual(state.flag, [-96.3, 30.601]);
  assert.deepEqual(state.pin, { show: true, kind: "shot", reset: 3, at: null, label: "88 yd" });
  assert.equal(state.view, "green");
  assert.equal(state.viewReset, 2);
  assert.equal(state.canMoveDots, true);
  assert.deepEqual(state.me, [-96.2, 30.5]);
  assert.deepEqual(state.inset, { top: 90, bottom: 260 });
});

test("a placed pin's spot is sent as `at` (a restarted page shows it there); a question's spot wins over it", () => {
  const placedAt = { lat: 30.6004, lng: -96.3003 };
  assert.deepEqual(buildScoreState(input({ placedAt })).pin.at, [-96.3003, 30.6004]);
  assert.equal(buildScoreState(input()).pin.at, null); // not placed: home
  const spot = { lat: 30.6007, lng: -96.3002 };
  assert.deepEqual(buildScoreState(input({ placedAt, flow: flowOf(hole([]), { prompt: { kind: "out_of_bounds", point: spot } }) })).pin.at, [-96.3002, 30.6007]);
});

test("putting: the pin marks where the putt stopped, dots can be dragged, no yardage line", () => {
  const state = buildScoreState(input({ flow: flowOf(hole([{ end: { lat: 30.6009, lng: -96.3 }, lie: "green" }]), { onGreen: true }) }));
  assert.deepEqual([state.pin.show, state.pin.kind, state.canMoveDots, state.guide], [true, "shot", true, false]);
});

test("placing a penalty drop uses the drop pin", () => {
  const h = hole([{ end: { lat: 30.6005, lng: -96.3 }, lie: "water", penalty: 1 }]);
  const state = buildScoreState(input({ flow: flowOf(h, { placingDrop: true }) }));
  assert.equal(state.pin.kind, "drop");
  assert.equal(state.pin.show, true);
});

test("a question open or the hole done: no pin and no moving dots", () => {
  const h = hole([{ end: { lat: 30.6005, lng: -96.3 }, lie: "fairway" }]);
  for (const flow of [flowOf(h, { prompt: { kind: "holed_out" } }), flowOf(hole(h.shots, "holed"), { done: true })]) {
    const state = buildScoreState(input({ flow }));
    assert.equal(state.pin.show, false);
    assert.equal(state.canMoveDots, false);
    assert.equal(state.dots.length, 1);
  }
});

test("a question about the spot just submitted keeps the pin there: shot pin at that spot, no moving dots", () => {
  const spot = { lat: 30.6007, lng: -96.3002 };
  const h = hole([{ end: { lat: 30.6005, lng: -96.3 }, lie: "fairway" }]);
  const prompts: HoleFlow["prompt"][] = [{ kind: "penalty_area", point: spot, lie: "water" }, { kind: "out_of_bounds", point: spot }];
  for (const prompt of prompts) {
    const state = buildScoreState(input({ flow: flowOf(h, { prompt }), pinReset: 5, label: "88 yd" }));
    assert.deepEqual(state.pin, { show: true, kind: "shot", reset: 5, at: [-96.3002, 30.6007], label: "88 yd" }, prompt?.kind);
    assert.equal(state.canMoveDots, false);
  }
  // Holed Out? and the Penalty button's question are not about a spot: no pin.
  for (const prompt of [{ kind: "holed_out" }, { kind: "penalty" }] as const) {
    assert.equal(buildScoreState(input({ flow: flowOf(h, { prompt }) })).pin.show, false, prompt.kind);
  }
});

test("setting the tee or the pin: the marker pin starts at the saved or default spot, nothing else moves", () => {
  const at = { lat: 30.6001, lng: -96.3001 };
  const teeState = buildScoreState(input({ flow: null, setting: { kind: "tee", at }, pinReset: 1 }));
  assert.deepEqual(teeState.pin, { show: true, kind: "tee", reset: 1, at: [-96.3001, 30.6001], label: null });
  assert.equal(teeState.tee, null); // the pin is the tee marker
  assert.deepEqual(teeState.flag, [-96.3, 30.601]);
  assert.equal(teeState.canMoveDots, false);

  const h = hole([{ end: { lat: 30.6005, lng: -96.3 }, lie: "fairway" }]);
  const pinState = buildScoreState(input({ flow: flowOf(h), setting: { kind: "pin", at } }));
  assert.equal(pinState.pin.kind, "flag");
  assert.equal(pinState.flag, null); // the pin is the flag
  assert.deepEqual(pinState.tee, [-96.3, 30.6]);
  assert.deepEqual(pinState.dots, []); // as the flat map: no dots while a marker is set
  assert.equal(pinState.canMoveDots, false);
});

test("no flow and nothing being set (the map isn't ready): no pin", () => {
  const state = buildScoreState(input({ flow: null, tee: null, pin: null }));
  assert.equal(state.pin.show, false);
  assert.equal(state.tee, null);
  assert.equal(state.flag, null);
});

test("a tapped ball, or the grass", () => {
  assert.deepEqual(scoreMessage('{"t":"pick","player":2}'), { t: "pick", player: 2 });
  assert.deepEqual(scoreMessage('{"t":"pick","player":null}'), { t: "pick", player: null });
  for (const bad of ['{"t":"pick"}', '{"t":"pick","player":-1}', '{"t":"pick","player":"2"}']) assert.equal(scoreMessage(bad), null);
});

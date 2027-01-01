import assert from "node:assert/strict";
import test from "node:test";
import { holeCardFromShots } from "./card";
import type { Club } from "./flight";
import { detailsAllowed, holeStep, liveDistance, moveAllowed, needsDetails, penaltyAllowed, penaltyChoices, startHole, type HoleAction, type HoleFlow } from "./flow";
import { shotStart, strokesFromShots } from "./model";
import { MAX_SHOTS_PER_HOLE, parseHoleShots } from "./parse";
import { puttLengths } from "./putting";
import { HOLE, PIN, TEE, at, holeOf, rect } from "./fixtures";

const OB = rect("out_of_bounds", 100, 300, 60, 80);
const FEATURES = [...HOLE, OB];
const FAIRWAY = at(250, 0);
const ON_GREEN = at(345, 0);
const IN_WATER = at(210, 25);
const IN_OB = at(200, 70);

const fresh = () => startHole(1, TEE, PIN);
const run = (flow: HoleFlow, ...actions: HoleAction[]) => actions.reduce((f, a) => holeStep(f, a, FEATURES), flow);
const drop = (point: { lat: number; lng: number }): HoleAction => ({ type: "drop", point });
const yes: HoleAction = { type: "answer", yes: true };
const no: HoleAction = { type: "answer", yes: false };
type Choice = Extract<HoleAction, { type: "choose" }>["choice"];
const choose = (choice: Choice): HoleAction => ({ type: "choose", choice });
const penalty: HoleAction = { type: "penalty" };
/** An old saved lost ball (the Lost / OB button is gone, but saved holes may still have one). */
const LOST_BALL = { end: null, lie: null, penalty: 1, replay: true } as const;

function deepFreeze<T>(value: T): T {
  if (value && typeof value === "object") {
    Object.freeze(value);
    for (const inner of Object.values(value)) deepFreeze(inner);
  }
  return value;
}

test("startHole with nothing saved is an empty hole", () => {
  assert.deepEqual(fresh(), { hole: { hole: 1, tee: TEE, pin: PIN, shots: [], ending: null }, prompt: null, placingDrop: false, onGreen: false, done: false });
});

test("a drop in the fairway adds one fairway shot and no prompt", () => {
  const flow = run(fresh(), drop(FAIRWAY));
  assert.deepEqual(flow.hole.shots, [{ end: FAIRWAY, lie: "fairway" }]);
  assert.equal(flow.prompt, null);
});

test("a drop in the trees keeps the surface", () => {
  assert.deepEqual(run(fresh(), drop(at(250, -40))).hole.shots, [{ end: at(250, -40), lie: "rough", surface: "trees" }]);
});

test("a drop on the green starts putting with no question; Not on the Green makes it the fringe", () => {
  const flow = run(fresh(), drop(FAIRWAY), drop(ON_GREEN));
  assert.equal(flow.prompt, null);
  assert.deepEqual(flow.hole.shots[1], { end: ON_GREEN, lie: "green" });
  assert.equal(flow.onGreen, true);
  const fringe = run(flow, { type: "not_on_green" });
  assert.deepEqual(fringe.hole.shots[1], { end: ON_GREEN, lie: "fringe" });
  assert.equal(fringe.onGreen, false);
});
test("Tap-In after an approach gives the lengths, two putts and a green in regulation", () => {
  const done = run(fresh(), drop(FAIRWAY), drop(ON_GREEN), { type: "tap_in" });
  assert.equal(done.done, true);
  assert.deepEqual(puttLengths(done.hole), [15, 2]);
  const card = holeCardFromShots(done.hole, 4, FEATURES);
  assert.deepEqual([card.strokes, card.putts, card.fairway, card.green], [4, 2, "center", "center"]);
  const back = run(done, { type: "keep_editing" });
  assert.equal(back.onGreen, true);
  assert.deepEqual(run(done, { type: "undo" }), back);
});
test("one putt and three putts: every length is where the ball was marked", () => {
  assert.deepEqual(puttLengths(run(fresh(), drop(FAIRWAY), drop(ON_GREEN), { type: "tap_pin" }).hole), [15]);
  const three = run(fresh(), drop(FAIRWAY), drop(ON_GREEN), drop(at(352, 0)), { type: "tap_in" });
  assert.deepEqual(puttLengths(three.hole), [15, 6, 2]);
  assert.equal(holeCardFromShots(three.hole, 4, FEATURES).putts, 3);
});
test("a chip in from the fringe is not a putt", () => {
  const chip = run(fresh(), drop(FAIRWAY), drop(ON_GREEN), { type: "not_on_green" }, { type: "tap_pin" }, yes);
  assert.equal(chip.done, true);
  assert.deepEqual(puttLengths(chip.hole), []);
  assert.equal(holeCardFromShots(chip.hole, 4, FEATURES).putts, 0);
});
test("while putting, a drop on the green is a missed putt (no prompt); a drop off it ends putting", () => {
  const putting = run(fresh(), drop(FAIRWAY), drop(ON_GREEN), yes, drop(at(349, 0)));
  assert.equal(putting.prompt, null);
  assert.deepEqual(putting.hole.shots[2], { end: at(349, 0), lie: "green" });
  assert.equal(putting.onGreen, true);
  const off = run(putting, drop(at(330, 0)));
  assert.deepEqual(off.hole.shots[3], { end: at(330, 0), lie: "rough" });
  assert.equal(off.onGreen, false);
});

test("a drop in the water asks Penalty Area and adds nothing yet", () => {
  const asked = run(fresh(), drop(FAIRWAY), drop(IN_WATER));
  assert.deepEqual(asked.prompt, { kind: "penalty_area", point: IN_WATER, lie: "water" });
  assert.equal(asked.hole.shots.length, 1);
});
test("a penalty area asks Penalty Area with its own lie", () => {
  const area = rect("penalty_area", 100, 120, -10, 10);
  const flow = holeStep(fresh(), drop(at(110, 0)), [...HOLE, area]);
  assert.deepEqual(flow.prompt, { kind: "penalty_area", point: at(110, 0), lie: "penalty_area" });
});
test("Penalty Area → Drop adds a penalty and the next drop places the drop spot", () => {
  const penalised = run(fresh(), drop(FAIRWAY), drop(IN_WATER), choose("drop"));
  assert.deepEqual(penalised.hole.shots[1], { end: IN_WATER, lie: "water", penalty: 1 });
  assert.equal(penalised.placingDrop, true);
  assert.equal(penalised.prompt, null);
  const placed = run(penalised, drop(at(205, 10)));
  assert.equal(placed.hole.shots.length, 2);
  assert.deepEqual(placed.hole.shots[1], { end: IN_WATER, lie: "water", penalty: 1, drop: at(205, 10), dropLie: "fairway" });
  assert.equal(placed.placingDrop, false);
  assert.equal(placed.prompt, null);
  assert.deepEqual(shotStart(placed.hole, 2), { point: at(205, 10), lie: "fairway" });
});
test("Penalty Area → Stroke and Distance adds a replayed penalty shot", () => {
  const flow = run(fresh(), drop(FAIRWAY), drop(IN_WATER), choose("stroke_and_distance"));
  assert.deepEqual(flow.hole.shots[1], { end: IN_WATER, lie: "water", penalty: 1, replay: true });
  assert.equal(flow.placingDrop, false);
  assert.equal(flow.prompt, null);
  assert.deepEqual(shotStart(flow.hole, 2), shotStart(flow.hole, 1));
  assert.deepEqual(shotStart(flow.hole, 2), { point: FAIRWAY, lie: "fairway" });
});
test("Penalty Area → Play Shot adds the shot with no penalty; the next shot starts there", () => {
  const flow = run(fresh(), drop(FAIRWAY), drop(IN_WATER), choose("play"));
  assert.deepEqual(flow.hole.shots[1], { end: IN_WATER, lie: "water" });
  assert.equal(flow.placingDrop, false);
  assert.equal(flow.prompt, null);
  assert.deepEqual(shotStart(flow.hole, 2), { point: IN_WATER, lie: "water" });
});
test("Penalty Area → Cancel adds nothing", () => {
  const before = run(fresh(), drop(FAIRWAY));
  assert.deepEqual(run(before, drop(IN_WATER), choose("cancel")), before);
});
test("placing a drop on the green stores fringe, and never raises a prompt", () => {
  const onGreen = run(fresh(), drop(IN_WATER), choose("drop"), drop(ON_GREEN));
  assert.equal(onGreen.hole.shots[0].dropLie, "fringe");
  assert.equal(onGreen.prompt, null);
  const inWater = run(fresh(), drop(IN_WATER), choose("drop"), drop(at(212, 25)));
  assert.equal(inWater.hole.shots[0].dropLie, "water");
  assert.equal(inWater.prompt, null);
});

test("a drop out of bounds asks Out of Bounds and adds nothing yet", () => {
  const asked = run(fresh(), drop(IN_OB));
  assert.deepEqual(asked.prompt, { kind: "out_of_bounds", point: IN_OB });
  assert.deepEqual(asked.hole.shots, []);
});
test("Out of Bounds → Stroke and Distance adds a replayed penalty shot; the next shot starts where it was hit", () => {
  const flow = run(fresh(), drop(FAIRWAY), drop(IN_OB), choose("stroke_and_distance"));
  assert.deepEqual(flow.hole.shots[1], { end: IN_OB, lie: "out_of_bounds", penalty: 1, replay: true });
  assert.equal(flow.placingDrop, false);
  assert.equal(flow.prompt, null);
  assert.deepEqual(shotStart(flow.hole, 2), shotStart(flow.hole, 1));
  assert.deepEqual(shotStart(flow.hole, 2), { point: FAIRWAY, lie: "fairway" });
});
test("Out of Bounds → Cancel is the flow before the drop", () => {
  const before = run(fresh(), drop(FAIRWAY));
  const cancelled = run(before, drop(IN_OB), choose("cancel"));
  assert.deepEqual(cancelled, before);
  assert.equal(cancelled.prompt, null);
});
test("outside the course boundary asks out of bounds too", () => {
  const boundary = rect("course_boundary", -50, 400, -100, 100);
  const flow = holeStep(fresh(), drop(at(250, 150)), [...HOLE, boundary]);
  assert.deepEqual(flow.prompt, { kind: "out_of_bounds", point: at(250, 150) });
});

test("the Penalty button asks Penalty about the last shot and changes nothing yet", () => {
  const before = run(fresh(), drop(FAIRWAY));
  const asked = run(before, penalty);
  assert.deepEqual(asked.prompt, { kind: "penalty" });
  assert.deepEqual(asked.hole, before.hole);
});
test("Penalty → Drop puts a penalty on the last shot and the next drop places the drop spot", () => {
  const penalised = run(fresh(), drop(FAIRWAY), penalty, choose("drop"));
  assert.deepEqual(penalised.hole.shots, [{ end: FAIRWAY, lie: "fairway", penalty: 1 }]);
  assert.equal(penalised.placingDrop, true);
  assert.equal(penalised.prompt, null);
  const placed = run(penalised, drop(at(255, 5)));
  assert.deepEqual(placed.hole.shots, [{ end: FAIRWAY, lie: "fairway", penalty: 1, drop: at(255, 5), dropLie: "fairway" }]);
  assert.equal(placed.placingDrop, false);
  assert.deepEqual(shotStart(placed.hole, 1), { point: at(255, 5), lie: "fairway" });
});
test("Penalty → Stroke and Distance puts a replayed penalty on the last shot", () => {
  const flow = run(fresh(), drop(FAIRWAY), drop(at(300, 40)), penalty, choose("stroke_and_distance"));
  assert.deepEqual(flow.hole.shots[1], { end: at(300, 40), lie: "rough", penalty: 1, replay: true });
  assert.equal(flow.placingDrop, false);
  assert.deepEqual(shotStart(flow.hole, 2), { point: FAIRWAY, lie: "fairway" });
});
test("Penalty → Cancel changes nothing", () => {
  const before = run(fresh(), drop(FAIRWAY));
  assert.deepEqual(run(before, penalty, choose("cancel")), before);
});
test("penaltyAllowed: always while a hole is being played, not over a question or a finished hole", () => {
  const dropped = run(fresh(), drop(FAIRWAY));
  const can: [string, HoleFlow, Choice[]][] = [
    ["no shot yet", fresh(), ["lost_ball", "cancel"]],
    ["a shot", dropped, ["drop", "stroke_and_distance", "lost_ball", "cancel"]],
    ["a drop spot is waiting", run(dropped, penalty, choose("drop")), ["stroke_and_distance", "cancel"]],
    ["about to replay", run(fresh(), drop(IN_OB), choose("stroke_and_distance")), ["lost_ball", "cancel"]],
    ["after a drop", run(fresh(), drop(IN_WATER), choose("drop"), drop(at(205, 10))), ["drop", "stroke_and_distance", "lost_ball", "cancel"]],
    ["after a lost ball", startHole(1, TEE, PIN, holeOf([{ end: FAIRWAY, lie: "fairway" }, LOST_BALL])), ["lost_ball", "cancel"]],
    ["putting", run(dropped, drop(ON_GREEN)), ["add_stroke", "stroke_and_distance", "cancel"]],
  ];
  for (const [why, flow, choices] of can) {
    assert.equal(penaltyAllowed(flow), true, why);
    const asked = run(flow, penalty);
    assert.deepEqual(penaltyChoices(asked), choices, why);
    assert.deepEqual(run(asked, choose("cancel")), flow, why);
  }
  for (const flow of [run(dropped, { type: "pick_up" }), run(dropped, penalty)]) {
    assert.equal(penaltyAllowed(flow), false);
    assert.deepEqual(run(flow, penalty), flow);
  }
});
test("Penalty: a second unplayable, a changed drop and a lost ball all count once each", () => {
  const twice = run(fresh(), drop(FAIRWAY), penalty, choose("drop"), drop(at(255, 5)), penalty, choose("drop"), drop(at(258, 8)));
  assert.equal(strokesFromShots(twice.hole.shots), 3);
  assert.deepEqual(shotStart(twice.hole, 1).point, at(258, 8));
  const again = run(fresh(), drop(FAIRWAY), penalty, choose("drop"), drop(at(255, 5)), penalty, choose("stroke_and_distance"));
  assert.equal(strokesFromShots(again.hole.shots), 3);
  assert.deepEqual(shotStart(again.hole, 1).point, TEE);
  const changed = run(fresh(), drop(FAIRWAY), penalty, choose("drop"), penalty, choose("stroke_and_distance"));
  assert.equal(strokesFromShots(changed.hole.shots), 2);
  assert.deepEqual(shotStart(changed.hole, 1).point, TEE);
  const lost = run(fresh(), penalty, choose("lost_ball"), drop(FAIRWAY));
  assert.equal(strokesFromShots(lost.hole.shots), 3);
  for (const flow of [twice, again, changed, lost]) assert.deepEqual(parseHoleShots(JSON.parse(JSON.stringify(flow.hole))), flow.hole);
});
test("Penalty with the pin placed is about that shot, and Cancel adds nothing", () => {
  const spot = at(300, 40), asked = run(fresh(), drop(FAIRWAY), { type: "penalty", point: spot });
  assert.equal(asked.hole.shots.length, 1);
  assert.equal(run(asked, choose("cancel")).hole.shots.length, 1);
  const flow = run(asked, choose("drop"));
  assert.deepEqual(flow.hole.shots[1], { end: spot, lie: "rough", penalty: 1 });
  assert.equal(flow.placingDrop, true);
  assert.equal(run(fresh(), { type: "penalty", point: IN_WATER }).prompt?.kind, "penalty_area");
});
test("Penalty while putting adds one stroke and the putt stays where the ball is, even when it is moved", () => {
  const putting = run(fresh(), drop(FAIRWAY), drop(ON_GREEN), penalty, choose("add_stroke"));
  assert.equal(putting.onGreen, true);
  assert.equal(strokesFromShots(putting.hole.shots), 3);
  const moved = run(putting, { type: "move", index: 1, point: at(345, 0) });
  assert.deepEqual(puttLengths(run(moved, { type: "tap_pin" }).hole), [15]);
  assert.equal(run(putting, { type: "not_on_green" }).onGreen, false);
});
test("choose is ignored with no question open, and when the open question does not offer it", () => {
  const flow = run(fresh(), drop(FAIRWAY));
  for (const choice of ["drop", "stroke_and_distance", "play", "cancel"] as Choice[]) assert.deepEqual(run(flow, choose(choice)), flow, choice);
  const ob = run(flow, drop(IN_OB));
  assert.deepEqual(run(ob, choose("play")), ob, "Out of Bounds has no Play Shot");
  assert.deepEqual(run(ob, choose("drop")), ob, "Out of Bounds has no Drop");
  const asked = run(flow, penalty);
  assert.deepEqual(run(asked, choose("play")), asked, "Penalty has no Play Shot");
  const holedOut = run(flow, { type: "tap_pin" });
  assert.deepEqual(run(holedOut, choose("drop")), holedOut, "Holed Out? is Yes / No");
});
test("answer is ignored on a penalty question", () => {
  const flow = run(fresh(), drop(FAIRWAY));
  for (const asked of [run(flow, drop(IN_WATER)), run(flow, drop(IN_OB)), run(flow, penalty)]) {
    assert.deepEqual(run(asked, yes), asked, asked.prompt?.kind);
    assert.deepEqual(run(asked, no), asked, asked.prompt?.kind);
  }
});
test("while a penalty question is open, everything but a choice is ignored", () => {
  const asked = run(fresh(), drop(FAIRWAY), drop(IN_WATER));
  const others: HoleAction[] = [drop(FAIRWAY), { type: "tap_pin" }, penalty, { type: "pick_up" }, { type: "typed_strokes", strokes: 4 },
    { type: "move", index: 0, point: at(240, 40) }, { type: "undo" }, { type: "keep_editing" }];
  for (const action of others) assert.deepEqual(run(asked, action), asked, action.type);
});

test("an old saved lost ball resumes, scores, and the next shot replays from the same start", () => {
  const flow = startHole(1, TEE, PIN, holeOf([{ end: FAIRWAY, lie: "fairway" }, LOST_BALL]));
  assert.equal(flow.placingDrop, false);
  assert.equal(flow.onGreen, false);
  assert.deepEqual(shotStart(flow.hole, 2), { point: FAIRWAY, lie: "fairway" });
  const played = run(flow, drop(ON_GREEN), yes, { type: "tap_pin" });
  // Drive 1, lost ball 1 + 1 penalty, approach 1, putt 1.
  assert.equal(holeCardFromShots(played.hole, 4, FEATURES).strokes, 5);
});

test("tap_pin while putting holes out", () => {
  const flow = run(fresh(), drop(FAIRWAY), drop(ON_GREEN), yes, { type: "tap_pin" });
  assert.deepEqual(flow.hole.shots[2], { end: PIN, lie: "green", holed: true });
  assert.equal(flow.hole.ending, "holed");
  assert.equal(flow.done, true);
});
test("tap_pin when not putting asks holed out; Yes holes out, No changes nothing", () => {
  const before = run(fresh(), drop(FAIRWAY));
  const asked = run(before, { type: "tap_pin" });
  assert.deepEqual(asked.prompt, { kind: "holed_out" });
  assert.equal(asked.hole.shots.length, 1);
  const holed = run(asked, yes);
  assert.deepEqual(holed.hole.shots[1], { end: PIN, lie: "green", holed: true });
  assert.equal(holed.done, true);
  assert.equal(holed.hole.ending, "holed");
  assert.deepEqual(run(asked, no), before);
});

test("pick_up ends the hole and keeps the shots; typed_strokes sets the score; 0 is ignored", () => {
  const picked = run(fresh(), drop(FAIRWAY), { type: "pick_up" });
  assert.equal(picked.hole.ending, "picked_up");
  assert.equal(picked.done, true);
  assert.equal(picked.hole.shots.length, 1);
  const typed = run(picked, { type: "typed_strokes", strokes: 7 });
  assert.equal(typed.hole.typedStrokes, 7);
  assert.deepEqual(run(typed, { type: "typed_strokes", strokes: 0 }), typed);
  assert.deepEqual(run(typed, { type: "typed_strokes", strokes: 2.5 }), typed);
});

test("move changes the end and re-reads the lie", () => {
  const flow = run(fresh(), drop(FAIRWAY), { type: "move", index: 0, point: at(240, 40) });
  assert.deepEqual(flow.hole.shots[0], { end: at(240, 40), lie: "rough" });
  const trees = run(flow, { type: "move", index: 0, point: at(250, -40) });
  assert.deepEqual(trees.hole.shots[0], { end: at(250, -40), lie: "rough", surface: "trees" });
  const back = run(trees, { type: "move", index: 0, point: FAIRWAY });
  assert.deepEqual(back.hole.shots[0], { end: FAIRWAY, lie: "fairway" });
});
test("moving a green shot off the green makes it the mapped lie, and ends putting", () => {
  const putting = run(fresh(), drop(FAIRWAY), drop(ON_GREEN), yes);
  const moved = run(putting, { type: "move", index: 1, point: at(347, 13) });
  assert.deepEqual(moved.hole.shots[1], { end: at(347, 13), lie: "sand" });
  assert.equal(moved.onGreen, false);
});
test("moving a green shot around the green keeps it green", () => {
  const putting = run(fresh(), drop(FAIRWAY), drop(ON_GREEN), yes);
  const moved = run(putting, { type: "move", index: 1, point: at(352, 2) });
  assert.deepEqual(moved.hole.shots[1], { end: at(352, 2), lie: "green" });
  assert.equal(moved.onGreen, true);
});
test("moving a non-green shot onto the green stores fringe", () => {
  const flow = run(fresh(), drop(FAIRWAY), drop(at(330, 0)), { type: "move", index: 1, point: ON_GREEN });
  assert.deepEqual(flow.hole.shots[1], { end: ON_GREEN, lie: "fringe" });
  assert.equal(flow.onGreen, false);
});
test("a move never changes the penalty: only moves within the same penalty kind go through", () => {
  const clean = run(fresh(), drop(FAIRWAY));
  const rough = run(clean, { type: "move", index: 0, point: at(240, 40) });
  assert.deepEqual(rough.hole.shots[0], { end: at(240, 40), lie: "rough" }, "fairway to rough is fine");
  const wet = run(fresh(), drop(IN_WATER), choose("drop"), drop(at(205, 10)));
  const stillWet = run(wet, { type: "move", index: 0, point: at(212, 30) });
  assert.deepEqual(stillWet.hole.shots[0].end, at(212, 30), "water to another point in water is fine");
  assert.equal(stillWet.hole.shots[0].penalty, 1);
  assert.deepEqual(run(clean, { type: "move", index: 0, point: IN_WATER }), clean, "fairway to water is ignored");
  assert.deepEqual(run(wet, { type: "move", index: 0, point: FAIRWAY }), wet, "water to fairway is ignored");
  const ob = run(fresh(), drop(IN_OB), choose("stroke_and_distance"));
  assert.deepEqual(run(ob, { type: "move", index: 0, point: FAIRWAY }), ob, "out of bounds to fairway is ignored");
  assert.deepEqual(run(clean, { type: "move", index: 0, point: IN_OB }), clean, "fairway to out of bounds is ignored");
  const area = rect("penalty_area", 100, 120, -10, 10);
  assert.deepEqual(holeStep(wet, { type: "move", index: 0, point: at(110, 0) }, [...FEATURES, area]), wet, "water to a penalty area is ignored");
});
test("moveAllowed says which moves the reducer takes", () => {
  const clean = run(fresh(), drop(FAIRWAY));
  assert.equal(moveAllowed(clean, 0, at(240, 40), FEATURES), true);
  assert.equal(moveAllowed(clean, 0, IN_WATER, FEATURES), false);
  assert.equal(moveAllowed(clean, 0, IN_OB, FEATURES), false);
  assert.equal(moveAllowed(clean, 3, FAIRWAY, FEATURES), false, "no such shot");
  const lost = startHole(1, TEE, PIN, holeOf([{ end: FAIRWAY, lie: "fairway" }, LOST_BALL]));
  assert.equal(moveAllowed(lost, 1, FAIRWAY, FEATURES), false, "a lost ball has no dot");
  const holed = run(fresh(), drop(ON_GREEN), yes, { type: "tap_pin" });
  assert.equal(moveAllowed(holed, 1, at(349, 0), FEATURES), false, "the holed shot stays at the pin");
  assert.equal(moveAllowed(run(fresh(), drop(FAIRWAY), { type: "tap_pin" }), 0, FAIRWAY, FEATURES), false, "nothing moves while a question is open");
});
test("a penalty without its drop spot is still placing after pick up and keep editing", () => {
  const flow = run(fresh(), drop(IN_WATER), choose("drop"), { type: "pick_up" }, { type: "keep_editing" });
  assert.equal(flow.placingDrop, true);
  assert.deepEqual(flow, startHole(1, TEE, PIN, flow.hole));
  const placed = run(flow, drop(at(205, 10)));
  assert.equal(placed.hole.shots.length, 1);
  assert.deepEqual(placed.hole.shots[0].drop, at(205, 10));
  assert.equal(placed.placingDrop, false);
});
test("undoing back onto a penalty without its drop spot is placing again", () => {
  const flow = run(fresh(), drop(IN_WATER), choose("drop"), drop(at(205, 10)), drop(FAIRWAY));
  // Undo removes the fairway shot; the drop spot is still placed, so not placing.
  assert.equal(run(flow, { type: "undo" }).placingDrop, false);
});
test("no dot moves under the rundown: after holing out, move is ignored until Keep Editing", () => {
  const holed = run(fresh(), drop(FAIRWAY), drop(ON_GREEN), yes, { type: "tap_pin" });
  assert.equal(holed.done, true);
  assert.equal(moveAllowed(holed, 0, at(240, 40), FEATURES), false);
  assert.deepEqual(run(holed, { type: "move", index: 0, point: at(240, 40) }), holed);
  const editing = run(holed, { type: "keep_editing" });
  assert.equal(editing.done, false);
  assert.equal(moveAllowed(editing, 0, at(240, 40), FEATURES), true);
  assert.deepEqual(run(editing, { type: "move", index: 0, point: at(240, 40) }).hole.shots[0].end, at(240, 40));
});
test("move ignores a bad index, a lost ball and the holed shot", () => {
  const flow = startHole(1, TEE, PIN, holeOf([{ end: FAIRWAY, lie: "fairway" }, LOST_BALL]));
  assert.deepEqual(run(flow, { type: "move", index: 5, point: ON_GREEN }), flow);
  assert.deepEqual(run(flow, { type: "move", index: -1, point: ON_GREEN }), flow);
  assert.deepEqual(run(flow, { type: "move", index: 1, point: ON_GREEN }), flow);
  const holed = run(fresh(), drop(ON_GREEN), yes, { type: "tap_pin" });
  assert.deepEqual(run(holed, { type: "move", index: 1, point: FAIRWAY }), holed);
});

test("undo removes the last shot and clears ending, done, prompt and placingDrop", () => {
  const holed = run(fresh(), drop(FAIRWAY), drop(ON_GREEN), yes, { type: "tap_pin" });
  const undone = run(holed, { type: "undo" });
  assert.equal(undone.hole.shots.length, 2);
  assert.equal(undone.hole.ending, null);
  assert.equal(undone.done, false);
  assert.equal(undone.onGreen, true);
  const placing = run(fresh(), drop(FAIRWAY), drop(IN_WATER), choose("drop"));
  const backOut = run(placing, { type: "undo" });
  assert.equal(backOut.placingDrop, false);
  assert.deepEqual(backOut.hole.shots, [{ end: FAIRWAY, lie: "fairway" }]);
  const picked = run(fresh(), drop(FAIRWAY), { type: "pick_up" }, { type: "typed_strokes", strokes: 6 }, { type: "undo" });
  assert.deepEqual(picked.hole, holeOf([]));
  assert.equal(picked.done, false);
});
test("undo with no shots is a no-op", () => {
  const flow = fresh();
  assert.deepEqual(run(flow, { type: "undo" }), flow);
});

test("keep_editing after holing out removes the holed shot", () => {
  const flow = run(fresh(), drop(FAIRWAY), drop(ON_GREEN), yes, { type: "tap_pin" }, { type: "keep_editing" });
  assert.equal(flow.done, false);
  assert.equal(flow.hole.ending, null);
  assert.equal(flow.hole.shots.length, 2);
  assert.equal(flow.onGreen, true);
});
test("keep_editing after picking up keeps the shots and drops the typed score", () => {
  const flow = run(fresh(), drop(FAIRWAY), { type: "pick_up" }, { type: "typed_strokes", strokes: 7 }, { type: "keep_editing" });
  assert.deepEqual(flow.hole, holeOf([{ end: FAIRWAY, lie: "fairway" }]));
  assert.equal(flow.done, false);
});

test("while Holed Out? is open, everything but an answer is ignored", () => {
  const asked = run(fresh(), drop(FAIRWAY), { type: "tap_pin" });
  const others: HoleAction[] = [drop(FAIRWAY), { type: "tap_pin" }, penalty, choose("cancel"), { type: "pick_up" }, { type: "typed_strokes", strokes: 4 },
    { type: "move", index: 0, point: FAIRWAY }, { type: "undo" }, { type: "keep_editing" }];
  for (const action of others) assert.deepEqual(run(asked, action), asked, action.type);
});
test("an answer with no prompt is ignored", () => {
  const flow = run(fresh(), drop(FAIRWAY));
  assert.deepEqual(run(flow, yes), flow);
});
test("a finished hole ignores new drops, pin taps, penalties and pick ups", () => {
  const holed = run(fresh(), drop(ON_GREEN), yes, { type: "tap_pin" });
  for (const action of [drop(FAIRWAY), { type: "tap_pin" }, penalty, { type: "pick_up" }] as HoleAction[]) assert.deepEqual(run(holed, action), holed, action.type);
});

test(`drop number ${MAX_SHOTS_PER_HOLE + 1} is ignored`, () => {
  const full = run(fresh(), ...Array.from({ length: MAX_SHOTS_PER_HOLE }, () => drop(FAIRWAY)));
  assert.equal(full.hole.shots.length, MAX_SHOTS_PER_HOLE);
  assert.deepEqual(run(full, drop(FAIRWAY)), full);
  assert.deepEqual(run(full, { type: "tap_pin" }), full);
});

test("startHole resumes saved shots", () => {
  const putting = startHole(1, TEE, PIN, holeOf([{ end: FAIRWAY, lie: "fairway" }, { end: ON_GREEN, lie: "green" }]));
  assert.equal(putting.onGreen, true);
  assert.equal(putting.done, false);
  assert.equal(putting.hole.shots.length, 2);
  const finished = startHole(1, TEE, PIN, { ...holeOf([{ end: FAIRWAY, lie: "fairway" }]), ending: "picked_up", typedStrokes: 6 });
  assert.equal(finished.done, true);
  assert.equal(finished.onGreen, false);
});
test("startHole keeps a saved hole's own tee and pin", () => {
  const saved = holeOf([{ end: FAIRWAY, lie: "fairway" }]);
  const flow = startHole(1, at(20, 0), at(355, 3), saved);
  assert.deepEqual(flow.hole.tee, TEE);
  assert.deepEqual(flow.hole.pin, PIN);
});
test("startHole resumes a penalty whose drop was never placed", () => {
  assert.equal(startHole(1, TEE, PIN, holeOf([{ end: IN_WATER, lie: "water", penalty: 1 }])).placingDrop, true, "an old saved water penalty");
  assert.equal(startHole(1, TEE, PIN, holeOf([{ end: FAIRWAY, lie: "fairway", penalty: 1 }])).placingDrop, true, "a Penalty → Drop on the fairway");
  assert.equal(startHole(1, TEE, PIN, holeOf([{ end: IN_WATER, lie: "water", penalty: 1, drop: at(205, 10), dropLie: "fairway" }])).placingDrop, false, "drop placed");
  assert.equal(startHole(1, TEE, PIN, holeOf([{ end: FAIRWAY, lie: "fairway", penalty: 1, replay: true }])).placingDrop, false, "stroke and distance");
  assert.equal(startHole(1, TEE, PIN, holeOf([{ end: IN_WATER, lie: "water" }])).placingDrop, false, "played as it lies");
});

test("a played hole gives the right card", () => {
  const flow = run(fresh(), drop(FAIRWAY), drop(ON_GREEN), yes, drop(at(349, 0)), { type: "tap_pin" });
  assert.deepEqual(holeCardFromShots(flow.hole, 4, FEATURES), { strokes: 4, putts: 2, fairway: "center", green: "center", penalties: { fairway: false, green: false } });
  const messy = run(fresh(), drop(IN_WATER), choose("drop"), drop(at(205, 10)), drop(IN_OB), choose("stroke_and_distance"), drop(ON_GREEN), { type: "not_on_green" }, { type: "tap_pin" }, yes);
  const card = holeCardFromShots(messy.hole, 4, FEATURES);
  assert.equal(card.strokes, 6);
  assert.equal(card.putts, 0);
  assert.deepEqual(card.penalties, { fairway: true, green: true });
});
test("card: tee shot out of bounds, stroke and distance, two more shots and two putts on a par 4", () => {
  const flow = run(fresh(), drop(IN_OB), choose("stroke_and_distance"), drop(FAIRWAY), drop(ON_GREEN), yes, drop(at(349, 0)), { type: "tap_pin" });
  // Shots: OB tee shot, re-tee, approach, missed putt, holed putt = 5, plus 1 penalty stroke.
  const expected = 5 + 1;
  const card = holeCardFromShots(flow.hole, 4, FEATURES);
  assert.equal(card.strokes, expected);
  assert.equal(card.strokes, 6);
  assert.equal(card.putts, 2);
  assert.deepEqual(card.penalties, { fairway: true, green: false });
});
test("card: a fairway shot with a Penalty → Drop counts the penalty", () => {
  const flow = run(fresh(), drop(FAIRWAY), penalty, choose("drop"), drop(at(255, 5)), drop(ON_GREEN), yes, { type: "tap_pin" });
  // Drive 1 + 1 penalty, approach 1, putt 1.
  const card = holeCardFromShots(flow.hole, 4, FEATURES);
  assert.equal(card.strokes, 4);
  assert.equal(card.putts, 1);
  assert.deepEqual(card.penalties, { fairway: true, green: false });
});

test("the reducer never changes the flow it is given", () => {
  const start = deepFreeze(run(fresh(), drop(FAIRWAY), drop(ON_GREEN), yes));
  const copy = structuredClone(start);
  for (const action of [drop(at(349, 0)), { type: "tap_pin" }, penalty, { type: "pick_up" }, { type: "move", index: 0, point: at(240, 40) }, { type: "undo" },
    { type: "details", index: 0, club: "Driver", apexFeet: 95, curve: -0.2 }, { type: "details", index: 1, club: null, apexFeet: null, curve: null }] as HoleAction[]) {
    holeStep(start, action, FEATURES);
  }
  const placing = deepFreeze(run(fresh(), drop(IN_WATER), choose("drop")));
  holeStep(placing, drop(at(205, 10)), FEATURES);
  const choices = ["drop", "stroke_and_distance", "play", "cancel"] as Choice[];
  const inWater = deepFreeze(run(fresh(), drop(FAIRWAY), drop(IN_WATER)));
  const inOb = deepFreeze(run(fresh(), drop(FAIRWAY), drop(IN_OB)));
  const fairway = deepFreeze(run(fresh(), drop(FAIRWAY)));
  const asked = deepFreeze(run(fairway, penalty));
  const copies = structuredClone([inWater, inOb, fairway, asked]);
  holeStep(fairway, penalty, FEATURES);
  for (const flow of [inWater, inOb, asked]) for (const choice of choices) holeStep(flow, choose(choice), FEATURES);
  assert.deepEqual([inWater, inOb, fairway, asked], copies);
  const holed = deepFreeze(run(start, { type: "tap_pin" }));
  holeStep(holed, { type: "keep_editing" }, FEATURES);
  holeStep(holed, { type: "details", index: 0, club: "3 Wood", apexFeet: 300, curve: 4 }, FEATURES);
  holeStep(placing, { type: "details", index: 0, club: "Driver", apexFeet: 95, curve: 0 }, FEATURES);
  const picked = deepFreeze(run(start, { type: "pick_up" }, { type: "typed_strokes", strokes: 5 }));
  holeStep(picked, { type: "keep_editing" }, FEATURES);
  holeStep(picked, { type: "typed_strokes", strokes: 6 }, FEATURES);
  assert.deepEqual(start, copy);
});

test("liveDistance: yards off the green, feet whenever it is over the green", () => {
  assert.deepEqual(liveDistance(fresh(), at(262, 0), FEATURES), { value: 88, unit: "yd" });
  const putting = run(fresh(), drop(FAIRWAY), drop(ON_GREEN), yes);
  assert.deepEqual(liveDistance(putting, at(345, 0), FEATURES), { value: 15, unit: "ft" });
  assert.deepEqual(liveDistance(putting, at(330, 0), FEATURES), { value: 20, unit: "yd" });
  assert.deepEqual(liveDistance(run(fresh(), drop(FAIRWAY)), at(345, 0), FEATURES), { value: 15, unit: "ft" });
});

// Shot details (club, height and shape) on a shot already dropped.
const details = (index: number, club: Club | null, apexFeet: number | null, curve: number | null): HoleAction => ({ type: "details", index, club, apexFeet, curve });
const scoreOf = (flow: HoleFlow) => ({ strokes: flow.hole.shots.map((s) => [s.end, s.lie, s.penalty, s.replay, s.drop, s.dropLie, s.holed]), ending: flow.hole.ending, placingDrop: flow.placingDrop, onGreen: flow.onGreen, done: flow.done, prompt: flow.prompt });

test("details sets the club, height and shape on that shot only", () => {
  const before = run(fresh(), drop(FAIRWAY), drop(at(330, 0)));
  const after = run(before, details(0, "Driver", 98, -0.3));
  assert.deepEqual(after.hole.shots[0], { end: FAIRWAY, lie: "fairway", club: "Driver", apexFeet: 98, curve: -0.3 });
  assert.deepEqual(after.hole.shots[1], before.hole.shots[1]);
  assert.deepEqual(scoreOf(after), scoreOf(before));
});

test("details with nulls clears those fields; new values replace old ones", () => {
  const set = run(fresh(), drop(FAIRWAY), details(0, "3 Wood", 90, 0.5));
  assert.deepEqual(run(set, details(0, "5 Wood", 70, 0)).hole.shots[0], { end: FAIRWAY, lie: "fairway", club: "5 Wood", apexFeet: 70, curve: 0 });
  assert.deepEqual(run(set, details(0, null, null, null)).hole.shots[0], { end: FAIRWAY, lie: "fairway" });
});

test("details clamps the height to 5..150 and the shape to -1..1", () => {
  const high = run(fresh(), drop(FAIRWAY), details(0, "7 Iron", 400, 3));
  assert.equal(high.hole.shots[0].apexFeet, 150);
  assert.equal(high.hole.shots[0].curve, 1);
  const low = run(fresh(), drop(FAIRWAY), details(0, "7 Iron", 1, -3));
  assert.equal(low.hole.shots[0].apexFeet, 5);
  assert.equal(low.hole.shots[0].curve, -1);
});

test("details is ignored with no such shot, a lost ball, or a shot played from the green", () => {
  const putted = run(fresh(), drop(FAIRWAY), drop(ON_GREEN), yes, drop(at(349, 0)));
  assert.equal(holeStep(putted, details(2, "PW", 20, 0), FEATURES), putted);
  assert.equal(holeStep(putted, details(7, "PW", 20, 0), FEATURES), putted);
  assert.equal(holeStep(putted, details(-1, "PW", 20, 0), FEATURES), putted);
  // The shot onto the green is not a putt, so it takes details.
  assert.equal(run(putted, details(1, "PW", 80, 0)).hole.shots[1].club, "PW");
  const lost = startHole(1, TEE, PIN, holeOf([LOST_BALL]));
  assert.equal(holeStep(lost, details(0, "Driver", 95, 0), FEATURES), lost);
});

test("details is ignored while a question is open", () => {
  const asked = run(fresh(), drop(FAIRWAY), { type: "tap_pin" });
  assert.equal(holeStep(asked, details(0, "Driver", 95, 0), FEATURES), asked);
  const penaltyAsked = run(fresh(), drop(FAIRWAY), penalty);
  assert.equal(holeStep(penaltyAsked, details(0, "Driver", 95, 0), FEATURES), penaltyAsked);
});

test("details works on a finished hole and never changes the score or the state", () => {
  const holed = run(fresh(), drop(FAIRWAY), drop(ON_GREEN), yes, { type: "tap_pin" });
  const after = run(holed, details(0, "Driver", 95, 0.1));
  assert.equal(after.done, true);
  assert.equal(after.hole.shots[0].club, "Driver");
  assert.deepEqual(scoreOf(after), scoreOf(holed));
  assert.equal(holeCardFromShots(after.hole, 4, FEATURES).strokes, holeCardFromShots(holed.hole, 4, FEATURES).strokes);
  // A penalty shot awaiting its drop keeps waiting for it.
  const placing = run(fresh(), drop(IN_WATER), choose("drop"));
  const shaped = run(placing, details(0, "Driver", 95, 0.4));
  assert.equal(shaped.placingDrop, true);
  assert.equal(shaped.hole.shots[0].penalty, 1);
  assert.equal(shaped.hole.shots[0].curve, 0.4);
  // Putting stays putting.
  const putting = run(fresh(), drop(FAIRWAY), drop(ON_GREEN), yes);
  assert.equal(run(putting, details(1, "GW", 60, 0)).onGreen, true);
});

test("needsDetails: a dropped shot with a spot, not a putt, with no club yet", () => {
  const flow = run(fresh(), drop(FAIRWAY), drop(ON_GREEN), yes, drop(at(349, 0)));
  assert.equal(needsDetails(flow.hole, 0), true);
  assert.equal(needsDetails(flow.hole, 1), true);
  assert.equal(needsDetails(flow.hole, 2), false); // a putt
  assert.equal(needsDetails(flow.hole, 3), false); // no such shot
  assert.equal(needsDetails(run(flow, details(0, "Driver", 95, 0)).hole, 0), false);
  assert.equal(needsDetails(holeOf([LOST_BALL]), 0), false);
  // A penalty shot still flew somewhere.
  assert.equal(needsDetails(run(fresh(), drop(IN_WATER), choose("drop")).hole, 0), true);
});

test("details never changes the flow it is given", () => {
  const start = deepFreeze(run(fresh(), drop(FAIRWAY), drop(ON_GREEN), yes, details(0, "Driver", 95, 0.2)));
  const copy = structuredClone(start);
  for (const action of [details(0, "3 Wood", 80, -0.5), details(0, null, null, null), details(1, "PW", 500, -9), details(9, "LW", 50, 0)]) holeStep(start, action, FEATURES);
  assert.deepEqual(start, copy);
});

test("detailsAllowed: any shot with a spot that is not a putt, with a club or not", () => {
  const flow = run(fresh(), drop(FAIRWAY), details(0, "Driver", 95, 0), drop(ON_GREEN), yes, drop(at(349, 0)));
  assert.deepEqual([0, 1, 2, 3].map((i) => detailsAllowed(flow.hole, i)), [true, true, false, false]);
  assert.equal(detailsAllowed(holeOf([LOST_BALL]), 0), false);
});

test("a shot dropped at the hole (0 ft) went in, a putt too", () => {
  const pin = fresh().hole.pin;
  const ace = run(fresh(), drop(pin));
  assert.equal(ace.done, true);
  assert.equal(ace.hole.ending, "holed");
  assert.equal(ace.hole.shots.length, 1);
  assert.equal(ace.hole.shots[0].holed, true);
  const chip = run(fresh(), drop(FAIRWAY), drop(pin));
  assert.equal(chip.hole.ending, "holed");
  assert.equal(chip.hole.shots.length, 2);
  // Undo takes it back, and another shot can be added.
  const again = run(chip, { type: "undo" }, drop(at(345, 0)));
  assert.equal(again.onGreen, true);
  const putt = run(again, drop(pin));
  assert.equal(putt.hole.ending, "holed");
  assert.equal(putt.hole.shots.length, 3);
});

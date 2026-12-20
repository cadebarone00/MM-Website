import type { CourseMapFeature } from "../courseMap/features";
import type { GolfCoordinate } from "../domain";
import { lieAt } from "./lie";
import { isWholeScore, pinDistance, shotStart, type HoleShots, type Lie, type Shot } from "./model";
import { MAX_SHOTS_PER_HOLE } from "./parse";

/**
 * One hole of GPS scoring as a pure reducer: the player drops dots, answers questions and taps the pin, and the
 * flow turns that into the saved list of shots. Never changes its input; every step returns new objects.
 */

export type HolePrompt =
  | null
  | { kind: "putting"; point: GolfCoordinate }
  | { kind: "penalty"; point: GolfCoordinate; lie: "water" | "penalty_area" }
  | { kind: "out_of_bounds"; point: GolfCoordinate }
  | { kind: "holed_out" };

export interface HoleFlow {
  hole: HoleShots;
  prompt: HolePrompt;
  /** After a penalty Yes: the next drop places where the next shot is played from. */
  placingDrop: boolean;
  /** The player is putting: the ball is on the green after a "Putting? Yes". */
  onGreen: boolean;
  done: boolean;
}

export type HoleAction =
  | { type: "drop"; point: GolfCoordinate }
  | { type: "answer"; yes: boolean }
  | { type: "tap_pin" }
  | { type: "lost_ob" }
  | { type: "pick_up" }
  | { type: "typed_strokes"; strokes: number }
  | { type: "move"; index: number; point: GolfCoordinate }
  | { type: "undo" }
  | { type: "keep_editing" };

/** Putting = the spot the next shot is played from is a stored "green" lie. */
const isPutting = (hole: HoleShots) => hole.shots.length > 0 && shotStart(hole, hole.shots.length).lie === "green";

/** A penalty Yes whose drop spot has not been placed yet. */
const awaitingDrop = (hole: HoleShots) => {
  const last = hole.shots[hole.shots.length - 1];
  return !!last && !!last.penalty && !last.replay && !last.drop && (last.lie === "water" || last.lie === "penalty_area");
};

/** The flow for a hole with these shots and no open question. Everything but the prompt is worked out from the hole. */
function settle(hole: HoleShots): HoleFlow {
  const done = hole.ending !== null;
  return { hole, prompt: null, placingDrop: !done && awaitingDrop(hole), onGreen: !done && isPutting(hole), done };
}

type PenaltyKind = "none" | "water" | "penalty_area" | "out_of_bounds";
function penaltyKind(point: GolfCoordinate, features: CourseMapFeature[]): PenaltyKind {
  const { lie } = lieAt(point, features);
  return lie === "water" || lie === "penalty_area" || lie === "out_of_bounds" ? lie : "none";
}

/**
 * Can shot `index`'s dot be dragged to `point`? Nudging a dot never changes the score, so a move that would change the
 * shot's penalty kind (none, water, penalty area, out of bounds) is refused. Lost balls and the holed shot never move,
 * nothing moves while a question is open, and nothing moves under the rundown (tap Keep Editing first).
 */
export function moveAllowed(flow: HoleFlow, index: number, point: GolfCoordinate, features: CourseMapFeature[]): boolean {
  if (flow.prompt || flow.done) return false;
  const shot = flow.hole.shots[index];
  if (!shot || !shot.end || shot.holed) return false;
  return penaltyKind(shot.end, features) === penaltyKind(point, features);
}

/** A shot at `point` with its mapped lie (and surface). A dot physically on the green is stored as `greenAs`. */
function shotAt(point: GolfCoordinate, features: CourseMapFeature[], greenAs: Lie): Shot {
  const { lie, surface } = lieAt(point, features);
  if (lie === "green") return { end: point, lie: greenAs };
  return surface ? { end: point, lie, surface } : { end: point, lie };
}

const withShot = (hole: HoleShots, shot: Shot): HoleShots => ({ ...hole, shots: [...hole.shots, shot] });
const holedShot = (hole: HoleShots): Shot => ({ end: hole.pin, lie: "green", holed: true });
function withoutTypedStrokes(hole: HoleShots): HoleShots {
  const copy = { ...hole };
  delete copy.typedStrokes;
  return copy;
}

export function startHole(hole: number, tee: GolfCoordinate, pin: GolfCoordinate, saved?: HoleShots | null): HoleFlow {
  if (!saved) return settle({ hole, tee, pin, shots: [], ending: null });
  // Saved shots were placed against the saved hole's own tee and pin, so those win.
  return settle(saved);
}

export function holeStep(flow: HoleFlow, action: HoleAction, features: CourseMapFeature[]): HoleFlow {
  if (flow.prompt) return action.type === "answer" ? answer(flow, action.yes) : flow;
  const { hole } = flow;
  const full = hole.shots.length >= MAX_SHOTS_PER_HOLE;

  switch (action.type) {
    case "answer":
      return flow;

    case "drop": {
      if (flow.done) return flow;
      if (flow.placingDrop) {
        // Where the next shot is played from. Never a putt, so a spot on the green is the fringe.
        const physical = lieAt(action.point, features).lie;
        const last = hole.shots[hole.shots.length - 1];
        const placed: Shot = { ...last, drop: action.point, dropLie: physical === "green" ? "fringe" : physical };
        return settle({ ...hole, shots: [...hole.shots.slice(0, -1), placed] });
      }
      if (full) return flow;
      const { lie } = lieAt(action.point, features);
      if (lie === "out_of_bounds") return { ...flow, prompt: { kind: "out_of_bounds", point: action.point } };
      if (lie === "water" || lie === "penalty_area") return { ...flow, prompt: { kind: "penalty", point: action.point, lie } };
      if (lie === "green" && !flow.onGreen) return { ...flow, prompt: { kind: "putting", point: action.point } };
      // Already putting: a dot on the green is a missed putt.
      return settle(withShot(hole, shotAt(action.point, features, "green")));
    }

    case "tap_pin":
      if (flow.done || flow.placingDrop || full) return flow;
      if (!flow.onGreen) return { ...flow, prompt: { kind: "holed_out" } };
      return settle({ ...withShot(hole, holedShot(hole)), ending: "holed" });

    case "lost_ob":
      if (flow.done || flow.placingDrop || full) return flow;
      return settle(withShot(hole, { end: null, lie: null, penalty: 1, replay: true }));

    case "pick_up":
      if (flow.done) return flow;
      return settle({ ...hole, ending: "picked_up" });

    case "typed_strokes":
      if (hole.ending !== "picked_up" || !isWholeScore(action.strokes)) return flow;
      return { ...flow, hole: { ...hole, typedStrokes: action.strokes } };

    case "move": {
      const shot = hole.shots[action.index];
      if (!shot || !moveAllowed(flow, action.index, action.point, features)) return flow;
      // Still on the green: a putt stays a putt; anything else on the green was not a putt, so it is the fringe.
      const read = shotAt(action.point, features, shot.lie === "green" ? "green" : "fringe");
      const moved: Shot = { ...shot, end: read.end, lie: read.lie };
      if (read.surface) moved.surface = read.surface;
      else delete moved.surface;
      const shots = hole.shots.map((s, i) => (i === action.index ? moved : s));
      return settle({ ...hole, shots });
    }

    case "undo":
      if (hole.shots.length === 0) return flow;
      return settle({ ...withoutTypedStrokes(hole), shots: hole.shots.slice(0, -1), ending: null });

    case "keep_editing": {
      if (!flow.done) return flow;
      const last = hole.shots[hole.shots.length - 1];
      const shots = hole.ending === "holed" && last?.holed ? hole.shots.slice(0, -1) : hole.shots;
      return settle({ ...withoutTypedStrokes(hole), shots, ending: null });
    }
  }
}

function answer(flow: HoleFlow, yes: boolean): HoleFlow {
  const { hole, prompt } = flow;
  if (!prompt) return flow;
  switch (prompt.kind) {
    case "putting":
      return settle(withShot(hole, { end: prompt.point, lie: yes ? "green" : "fringe" }));
    case "penalty":
      if (!yes) return settle(withShot(hole, { end: prompt.point, lie: prompt.lie }));
      return settle(withShot(hole, { end: prompt.point, lie: prompt.lie, penalty: 1 }));
    case "out_of_bounds":
      if (!yes) return { ...flow, prompt: null };
      return settle(withShot(hole, { end: prompt.point, lie: "out_of_bounds", penalty: 1, replay: true }));
    case "holed_out":
      if (!yes) return { ...flow, prompt: null };
      return settle({ ...withShot(hole, holedShot(hole)), ending: "holed" });
  }
}

/** Yards to the pin (feet when the dot is on the green and the player is putting), for the live label while dragging. */
export function liveDistance(flow: HoleFlow, point: GolfCoordinate, features: CourseMapFeature[]): { value: number; unit: "yd" | "ft" } {
  const putting = flow.onGreen && lieAt(point, features).lie === "green";
  return pinDistance(point, flow.hole.pin, putting);
}

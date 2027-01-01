import type { CourseMapFeature } from "../courseMap/features";
import type { GolfCoordinate } from "../domain";
import { APEX_MAX_FEET, APEX_MIN_FEET, CLUBS, type Club } from "./flight";
import { lieAt } from "./lie";
import { isWholeScore, pinDistance, shotStart, type HoleShots, type Lie, type Shot } from "./model";
import { MAX_SHOTS_PER_HOLE } from "./parse";
import { tapInSpot } from "./putting";

/**
 * One hole of GPS scoring as a pure reducer: the player drops dots, answers questions and taps the pin, and the
 * flow turns that into the saved list of shots. Never changes its input; every step returns new objects.
 */

/**
 * The open question. "Holed Out?" is Yes / No (`answer`); "Penalty Area", "Out of Bounds" and
 * "Penalty" (the Penalty button: about the spot the pin was placed on, else the last shot) are answered with a `choose` from the buttons they offer.
 */
export type HolePrompt =
  | null
  | { kind: "penalty_area"; point: GolfCoordinate; lie: "water" | "penalty_area" }
  | { kind: "out_of_bounds"; point: GolfCoordinate }
  | { kind: "penalty"; point?: GolfCoordinate }
  | { kind: "holed_out" };

export type PenaltyChoice = "drop" | "stroke_and_distance" | "play" | "lost_ball" | "add_stroke" | "cancel";

/** Penalty strokes one saved shot can hold. */
const MAX_PENALTY = 2;

/** The buttons the open penalty question offers (or the Penalty button would offer now), in the order they show. */
export function penaltyChoices(flow: HoleFlow): PenaltyChoice[] {
  if (flow.prompt?.kind === "out_of_bounds") return ["stroke_and_distance", "cancel"];
  if (flow.prompt?.kind === "penalty_area") return ["drop", "stroke_and_distance", "play", "cancel"];
  // The drop spot isn't placed yet: the only thing to change is playing it again from the last spot instead.
  if (flow.placingDrop) return ["stroke_and_distance", "cancel"];
  const { shots } = flow.hole, last = shots[shots.length - 1];
  const about = flow.prompt?.kind === "penalty" ? flow.prompt.point : undefined;
  if (about) return ["drop", "stroke_and_distance", "cancel"];
  const choices: PenaltyChoice[] = [];
  // The ball is where the last shot left it (not lost, not about to be played again) and that shot has room for a stroke.
  if (last?.end && !last.replay && !last.holed && (last.penalty ?? 0) < MAX_PENALTY) choices.push(flow.onGreen ? "add_stroke" : "drop", "stroke_and_distance");
  // One more shot was hit and never found.
  if (!flow.onGreen && !last?.holed && shots.length < MAX_SHOTS_PER_HOLE) choices.push("lost_ball");
  return [...choices, "cancel"];
}

export interface HoleFlow {
  hole: HoleShots;
  prompt: HolePrompt;
  /** After a Drop (Penalty Area or Penalty): the next drop places where the next shot is played from. */
  placingDrop: boolean;
  /** The player is putting: the ball is on the green (and they haven't said it isn't). */
  onGreen: boolean;
  done: boolean;
}

export type HoleAction =
  | { type: "drop"; point: GolfCoordinate }
  | { type: "answer"; yes: boolean }
  | { type: "choose"; choice: PenaltyChoice }
  /** The Penalty button. `point` = where the pin was placed but not submitted: that is the shot it is about. */
  | { type: "penalty"; point?: GolfCoordinate }
  | { type: "tap_pin" }
  | { type: "pick_up" }
  /** Putting: this putt missed and the next one, from tap-in range, went in. */
  | { type: "tap_in" }
  /** The ball isn't on the green after all: it is on the fringe, so the next shot is not a putt. */
  | { type: "not_on_green" }
  | { type: "typed_strokes"; strokes: number }
  | { type: "move"; index: number; point: GolfCoordinate }
  | { type: "undo" }
  | { type: "keep_editing" }
  /** Shot details for shot `index`: the club hit, the height and the shape (null clears that field). */
  | { type: "details"; index: number; club: Club | null; apexFeet: number | null; curve: number | null };

/**
 * Can shot `index` have shot details? It needs a spot (not a lost ball) and must not be a putt (played from a stored
 * "green" lie). A penalty shot can: it flew somewhere.
 */
export function detailsAllowed(hole: HoleShots, index: number): boolean {
  const shot = hole.shots[index];
  return !!shot && !!shot.end && shotStart(hole, index).lie !== "green";
}

/** Shot `index` can have shot details and has no club yet: the shot details sheet offers itself for it. */
export function needsDetails(hole: HoleShots, index: number): boolean {
  return detailsAllowed(hole, index) && hole.shots[index].club === undefined;
}

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

/** Shot `index` with its details set (or cleared). Nothing that counts toward the score changes. */
function withDetails(flow: HoleFlow, action: Extract<HoleAction, { type: "details" }>): HoleFlow {
  const { hole } = flow;
  if (!detailsAllowed(hole, action.index)) return flow;
  // An unknown club name is refused (the sheet only offers CLUBS); a height or shape that is not a number clears it.
  if (action.club !== null && !(CLUBS as readonly string[]).includes(action.club)) return flow;
  const shot: Shot = { ...hole.shots[action.index] };
  if (action.club === null) delete shot.club;
  else shot.club = action.club;
  if (action.apexFeet === null || !Number.isFinite(action.apexFeet)) delete shot.apexFeet;
  else shot.apexFeet = clamp(action.apexFeet, APEX_MIN_FEET, APEX_MAX_FEET);
  if (action.curve === null || !Number.isFinite(action.curve)) delete shot.curve;
  else shot.curve = clamp(action.curve, -1, 1);
  const shots = hole.shots.map((s, i) => (i === action.index ? shot : s));
  return { ...flow, hole: { ...hole, shots } };
}

/** Putting = the spot the next shot is played from is a stored "green" lie. */
const isPutting = (hole: HoleShots) => hole.shots.length > 0 && shotStart(hole, hole.shots.length).lie === "green";

/** A penalty Drop whose drop spot has not been placed yet (any penalty that is not stroke and distance). */
const awaitingDrop = (hole: HoleShots) => {
  const last = hole.shots[hole.shots.length - 1];
  return !!last && !!last.penalty && !last.replay && !last.drop && !!last.end && !last.holed;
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

/**
 * Can the Penalty button be tapped? Always while the hole is being played (owner 2026-12-31), unless there is nothing
 * left it could do (a full hole, or a putt that already has both penalty strokes).
 */
export function penaltyAllowed(flow: HoleFlow): boolean {
  return !flow.prompt && !flow.done && penaltyChoices(flow).length > 1;
}

/** A shot at `point` with its mapped lie (and surface). A dot physically on the green is stored as `greenAs`. */
function shotAt(point: GolfCoordinate, features: CourseMapFeature[], greenAs: Lie): Shot {
  const { lie, surface } = lieAt(point, features);
  if (lie === "green") return { end: point, lie: greenAs };
  return surface ? { end: point, lie, surface } : { end: point, lie };
}

/** The shot with its ball somewhere else. A stroke added on the green is played from the ball, so that spot goes along. */
function withEnd(shot: Shot, end: GolfCoordinate): Shot {
  const together = shot.drop && shot.end && shot.drop.lat === shot.end.lat && shot.drop.lng === shot.end.lng;
  return together ? { ...shot, end, drop: end } : { ...shot, end };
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
  if (flow.prompt) {
    if (action.type === "answer") return answer(flow, action.yes);
    if (action.type === "choose") return choose(flow, action.choice, features);
    return flow;
  }
  const { hole } = flow;
  const full = hole.shots.length >= MAX_SHOTS_PER_HOLE;

  switch (action.type) {
    case "answer":
    case "choose":
      return flow;

    case "details":
      // Allowed on a finished hole too (it never changes the score); ignored while a question is open (above).
      return withDetails(flow, action);

    case "penalty":
      // A pin placed and not submitted is the shot in trouble. Water, out of bounds, the green and the hole ask or do their own thing.
      if (action.point && !flow.done && !flow.onGreen && !flow.placingDrop && !full) {
        const { lie } = lieAt(action.point, features);
        if (lie === "water" || lie === "penalty_area" || lie === "out_of_bounds" || lie === "green") return holeStep(flow, { type: "drop", point: action.point }, features);
        return { ...flow, prompt: { kind: "penalty", point: action.point } };
      }
      return penaltyAllowed(flow) ? { ...flow, prompt: { kind: "penalty" } } : flow;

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
      // Dropped at the hole (it reads 0 ft): it went in, putts too.
      if (pinDistance(action.point, hole.pin, true).value === 0) return settle({ ...withShot(hole, holedShot(hole)), ending: "holed" });
      const { lie } = lieAt(action.point, features);
      if (lie === "out_of_bounds") return { ...flow, prompt: { kind: "out_of_bounds", point: action.point } };
      if (lie === "water" || lie === "penalty_area") return { ...flow, prompt: { kind: "penalty_area", point: action.point, lie } };
      // On the green = putting from here. Already putting: a dot on the green is a missed putt.
      return settle(withShot(hole, shotAt(action.point, features, "green")));
    }

    case "tap_pin":
      if (flow.done || flow.placingDrop || full) return flow;
      if (!flow.onGreen) return { ...flow, prompt: { kind: "holed_out" } };
      return settle({ ...withShot(hole, holedShot(hole)), ending: "holed" });

    case "not_on_green": {
      const ball = hole.shots[hole.shots.length - 1];
      if (!flow.onGreen || !ball?.end) return flow;
      return settle({ ...hole, shots: [...hole.shots.slice(0, -1), { ...ball, lie: "fringe", ...(ball.drop ? { dropLie: "fringe" as const } : {}) }] });
    }

    case "tap_in": {
      if (!flow.onGreen || hole.shots.length + 2 > MAX_SHOTS_PER_HOLE) return flow;
      const missed = withShot(hole, { end: tapInSpot(hole.pin, shotStart(hole, hole.shots.length).point), lie: "green" });
      return settle({ ...withShot(missed, holedShot(missed)), ending: "holed" });
    }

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
      const moved: Shot = { ...withEnd(shot, action.point), lie: read.lie };
      if (moved.drop === action.point) moved.dropLie = read.lie ?? undefined;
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

/** Yes / No: only "Holed Out?". */
function answer(flow: HoleFlow, yes: boolean): HoleFlow {
  const { hole, prompt } = flow;
  if (prompt?.kind === "holed_out") return yes ? settle({ ...withShot(hole, holedShot(hole)), ending: "holed" }) : { ...flow, prompt: null };
  return flow;
}

/** A button on "Penalty Area", "Out of Bounds" or "Penalty". Every penalty is 1 stroke; Cancel changes nothing. */
function choose(flow: HoleFlow, choice: PenaltyChoice, features: CourseMapFeature[]): HoleFlow {
  const { hole, prompt } = flow;
  if (!prompt || (prompt.kind !== "penalty_area" && prompt.kind !== "out_of_bounds" && prompt.kind !== "penalty")) return flow;
  if (!penaltyChoices(flow).includes(choice)) return flow;
  if (choice === "cancel") return { ...flow, prompt: null };
  // Drop: the next drop on the map places the drop spot. Stroke and distance: the next shot is played from where this one was.
  const charge: Pick<Shot, "penalty" | "replay"> = choice === "drop" ? { penalty: 1 } : choice === "stroke_and_distance" ? { penalty: 1, replay: true } : {};
  if (prompt.kind === "penalty") {
    if (choice === "lost_ball") return settle(withShot(hole, { end: null, lie: null, penalty: 1, replay: true }));
    if (prompt.point) return settle(withShot(hole, { ...shotAt(prompt.point, features, "fringe"), ...charge }));
    const { drop, dropLie, ...last } = hole.shots[hole.shots.length - 1];
    // Changing a drop to stroke and distance: its stroke is already counted.
    if (flow.placingDrop) return settle({ ...hole, shots: [...hole.shots.slice(0, -1), { ...last, replay: true }] });
    const strokes = ((last.penalty ?? 0) + 1) as 1 | 2;
    const next: Shot = choice === "add_stroke" && last.end && last.lie
      ? { ...last, penalty: strokes, drop: drop ?? last.end, dropLie: dropLie ?? last.lie }
      : { ...last, ...charge, penalty: strokes };
    return settle({ ...hole, shots: [...hole.shots.slice(0, -1), next] });
  }
  const lie = prompt.kind === "out_of_bounds" ? "out_of_bounds" : prompt.lie;
  return settle(withShot(hole, { end: prompt.point, lie, ...charge }));
}

/** Yards to the pin, or feet whenever the dot is over the green (owner 2026-12-31), for the live label while dragging. */
export function liveDistance(flow: HoleFlow, point: GolfCoordinate, features: CourseMapFeature[]): { value: number; unit: "yd" | "ft" } {
  return pinDistance(point, flow.hole.pin, lieAt(point, features).lie === "green");
}

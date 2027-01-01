/**
 * Play a Round on the enhanced 3D (graphic 3 in the HQ Graphics showroom, owner 2026-12-20; rules in project_specs.md,
 * words and the sample round in lib/courseKit/playRound.ts). One player's round, shot by shot: a white tracer for each
 * shot, a ball that stays where it finished, putts that roll, and a camera that goes with it from tee to green to the
 * next tee. A round is one `HoleShots` per hole, exactly what the phone saves for a GPS-scored round. Browser only.
 */
import * as T from "three";
import { Line2 } from "three/addons/lines/Line2.js";
import { LineGeometry } from "three/addons/lines/LineGeometry.js";
import { LineMaterial } from "three/addons/lines/LineMaterial.js";
import type { StageTools } from "@/components/dev/scenery/scene";
import { movingShot, shotAt, type MovingShot } from "@/lib/courseKit/shotRoll";
import { shotSeconds, worldPath } from "@/components/website/replay/replayPath";
import { flightPath, shotFlightInput } from "@/lib/platform/golfGps/shots/flight";
import { shotStart, type HoleShots } from "@/lib/platform/golfGps/shots/model";
import { greenViews, sideViews, teeView, type Flat, type TeeBallView, type World } from "@/lib/courseKit/teeBallGraph";
import { shotKind, type TvShot, type TvSpot, topOf } from "@/lib/courseKit/tvCameras";
import type { TeeBallSeat } from "./teeBallStage";

/** Balata Live plays every shot this much slower than a replay (owner 2026-12-31). */
const TV_SLOWER = 1.3;
/** How far up its climb (in time) a full shot is when Balata Live cuts to the landing camera. */
const CUT_AT = 0.88;

export type RoundPhase = "aim" | "fly" | "rest" | "done";
/** Where the round is: which hole and shot (both 0-based indexes into the round), what is happening, and whether it is running. */
export type RoundProgress = { holeIndex: number; shotIndex: number; phase: RoundPhase; playing: boolean };
export type RoundStage = {
  play(): void; pause(): void;
  next(): void; previous(): void;
  /** Jump to the tee shot of a hole (its index in the round). */
  goToHole(holeIndex: number): void;
  setSpeed(times: number): void;
  setView(view: TeeBallView, seat?: TeeBallSeat | null): void;
  dispose(): void;
};

const TRACER_PX = 2.5, BALL_RADIUS_M = 0.32, BALL_MIN_PX = 4;
const smooth = (t: number) => t * t * (3 - 2 * t);
const gentle = (t: number) => t * t * t * (t * (t * 6 - 15) + 10);
const mix = (a: World, b: World, t: number): World => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, z: a.z + (b.z - a.z) * t });
type View = { eye: World; target: World };
const mix3 = (a: View, b: View, t: number): View => ({ eye: mix(a.eye, b.eye, t), target: mix(a.target, b.target, t) });

export function startRoundStage(opts: {
  tools: StageTools; host: HTMLElement;
  round: HoleShots[];
  view?: TeeBallView; seat?: TeeBallSeat | null;
  /** Balata Live: play only these shots (the hole's others still show faint), cutting from shot to shot like TV. The camera stays where it is (a person standing or in a seat), and turns with the ball; it never zooms. */
  tv?: { water?(p: Flat): boolean; plays(holeIndex: number, shotIndex: number): boolean; camera(shot: TvShot, holeIndex: number): TvSpot };
  onProgress(progress: RoundProgress): void;
}): RoundStage {
  const { tools, host, round, tv } = opts;
  const { scene, camera, controls } = tools;
  const flat = (p: { lat: number; lng: number }): Flat => { const [x, north] = tools.local([p.lng, p.lat]); return { x, z: -north }; };
  const heightAt = (x: number, z: number) => tools.groundAt(x, -z);
  const group = new T.Group();
  scene.add(group);

  // ---- Every shot of the round, laid on the ground once.
  const bright = new LineMaterial({ color: "#ffffff", linewidth: TRACER_PX, transparent: true, opacity: 0.95, depthTest: false });
  const faint = new LineMaterial({ color: "#ffffff", linewidth: TRACER_PX * 0.7, transparent: true, opacity: 0.32, depthTest: false });
  const steps = round.flatMap((hole, holeIndex) => hole.shots.flatMap((shot, shotIndex) => {
    const input = shotFlightInput(hole, shotIndex);
    if (!input || !shot.end) return [];   // a lost ball has no spot: nothing to fly
    const start = flat(shotStart(hole, shotIndex).point), end = flat(shot.end);
    // Balata Live: it lands, bounces and rolls out to the spot (shotRoll.ts). Elsewhere it flies straight to it.
    const plain = tv ? null : worldPath(start, end, flightPath(input, input.roll ? 24 : 48), heightAt, input.roll), flat1x = shotSeconds(input.lengthMeters, input.roll);
    const moving: MovingShot = plain ? { points: plain, times: plain.map((_, i) => (i / (plain.length - 1)) * flat1x), seconds: flat1x, landsAt: flat1x }
      : movingShot({ start, end, input, lie: shot.penalty ? "penalty" : shot.lie, holed: shot.holed }, heightAt, TV_SLOWER, tv?.water);
    const sunk = !!tv && (shot.lie === "water" || !!tv.water?.(end));   // in the water: no ball to see
    const { points } = moving;
    const geometry = new LineGeometry();
    geometry.setPositions(points.flatMap((p) => [p.x, p.y + (input.roll ? 0.06 : 0), p.z]));
    const line = new Line2(geometry, bright);
    line.renderOrder = 20; line.visible = false; line.frustumCulled = false;
    group.add(line);
    return [{ holeIndex, shotIndex, start, end, points, roll: input.roll, length: input.lengthMeters, seconds: moving.seconds, moving, sunk, line, geometry, tee: flat(hole.tee), pin: flat(hole.pin), holed: shot.holed === true }];
  }));
  // The ball rests ON its spot (its lowest point is the spot), so it is never half in the grass.
  const ballShape = new T.SphereGeometry(1, 24, 16).translate(0, 1, 0), ballLook = new T.MeshPhongMaterial({ color: "#ffffff", specular: "#ffffff", shininess: 120 });
  const ball = new T.Mesh(ballShape, ballLook);
  ball.visible = steps.length > 0 && !tv;   // Balata Live shows just the tracer (owner 2026-12-30)
  group.add(ball);

  // ---- The mouse controls as they were, put back when the graphic is closed.
  const kept = { enabled: controls.enabled, zoomToCursor: controls.zoomToCursor, maxPolarAngle: controls.maxPolarAngle, minPolarAngle: controls.minPolarAngle, minDistance: controls.minDistance, maxDistance: controls.maxDistance, enableZoom: controls.enableZoom, enablePan: controls.enablePan };
  let mode: TeeBallView = opts.view ?? "traditional", seat: TeeBallSeat | null = opts.seat ?? null;
  function freeControls() {
    if (mode === "stand") Object.assign(controls, { enabled: true, zoomToCursor: false, enableZoom: false, enablePan: false, minDistance: 1, maxDistance: 1, minPolarAngle: Math.PI * 0.25, maxPolarAngle: Math.PI * 0.6 });
    else Object.assign(controls, { ...kept, enabled: true, zoomToCursor: true, maxPolarAngle: Math.PI * 0.4995, minDistance: 1.5 });   // 1.5 m: right down at the cup
  }
  const lookFrom = (view: View) => {
    camera.position.set(view.eye.x, view.eye.y, view.eye.z);
    controls.target.set(view.target.x, view.target.y, view.target.z);
  };
  const cameraNow = (): View => ({ eye: { x: camera.position.x, y: camera.position.y, z: camera.position.z }, target: { x: controls.target.x, y: controls.target.y, z: controls.target.z } });
  function seatView(s: TeeBallSeat): View {
    const dx = s.lookAt.x - s.eye.x, dy = s.lookAt.y - s.eye.y, dz = s.lookAt.z - s.eye.z, length = Math.hypot(dx, dy, dz) || 1;
    return { eye: s.eye, target: { x: s.eye.x + dx / length, y: s.eye.y + dy / length, z: s.eye.z + dz / length } };
  }

  /** The camera for one shot in the current view: where it is when the shot is hit and where it has got to when the ball stops. Null = the camera is left alone. */
  function shotViews(step: (typeof steps)[number]): { start: View; end: View } | null {
    const aspect = (host.clientWidth || 1) / (host.clientHeight || 1), ground = (p: Flat, up = 0): World => ({ x: p.x, y: heightAt(p.x, p.z) + up, z: p.z });
    const apex = Math.max(0, ...step.points.map((p) => p.y)) - heightAt(step.start.x, step.start.z);
    const dx = step.end.x - step.start.x, dz = step.end.z - step.start.z, length = Math.hypot(dx, dz) || 1, ux = dx / length, uz = dz / length;
    if (mode === "traditional") {
      // The player's view: behind the ball, looking where it is going. A full shot stands back so the spot it leaves
      // from is in the picture and lifts a little as it flies; a putt or a chip is watched from close and low.
      if (step.length > 35) { const start = teeView(step.start, step.end, heightAt); return { start, end: { eye: { ...start.eye, y: start.eye.y + Math.min(12, 3 + apex * 0.35) }, target: ground(step.end) } }; }
      const back = step.roll ? 4.5 : 7, eye: World = { x: step.start.x - ux * back, y: Math.max(heightAt(step.start.x, step.start.z), heightAt(step.start.x - ux * back, step.start.z - uz * back)) + (step.roll ? 1.7 : 2.6), z: step.start.z - uz * back };
      return { start: { eye, target: ground(step.end, 0.2) }, end: { eye, target: ground(step.end, 0.1) } };
    }
    if (mode === "green") {
      if (step.length <= 35) {
        // Near the green: from just past the hole, a little up, watching the ball come.
        const hx = step.pin.x - step.tee.x, hz = step.pin.z - step.tee.z, hl = Math.hypot(hx, hz) || 1, eye: World = { x: step.pin.x + (hx / hl) * 13, y: heightAt(step.pin.x, step.pin.z) + 5.5, z: step.pin.z + (hz / hl) * 13 };
        return { start: { eye, target: ground(step.start, 0.2) }, end: { eye, target: ground(step.end, 0.1) } };
      }
      return greenViews([step.end], step.start, step.pin, apex, heightAt);
    }
    if (mode === "side") return sideViews([step.end], step.start, step.pin, apex, heightAt, camera.fov, aspect);
    return null;
  }

  // ---- Where the round is.
  let cursor = 0, phase: RoundPhase = "aim", clock = 0, playing = false, speed = 1, lastFrame: number | null = null, disposed = false;
  let views: { start: View; end: View } | null = null, from: View = cameraNow(), blendFrom: View | null = null, blendLeft = 0, seated = false;
  const report = () => { const s = steps[cursor]; opts.onProgress({ holeIndex: s?.holeIndex ?? 0, shotIndex: s?.shotIndex ?? 0, phase, playing }); };
  /** How long the camera takes to get into place for a shot: longer onto a new hole's tee, short between putts. */
  const aimSeconds = (i: number) => { const s = steps[i], before = steps[i - 1]; if (tv) return s.roll ? 3.4 : 4.2;   // the caption says what the shot is first (owner 2026-12-31)
    return !before || before.holeIndex !== s.holeIndex ? 2.8 : s.roll ? 1 : 1.5; };
  const restSeconds = (i: number) => tv ? (steps[i].holed ? 5.6 : 2.8) : steps[i].holed ? 1.9 : 0.8;
  /** The next shot to play from `i` on; none left = steps.length. */
  const playable = (i: number) => { while (tv && i < steps.length && !tv.plays(steps[i].holeIndex, steps[i].shotIndex)) i++; return i; };
  /** Shows the tracers of the hole being played (earlier shots faint) and puts the ball where the current shot starts. */
  function arrange() {
    const now = steps[cursor];
    steps.forEach((s, i) => {
      const earlier = !!now && s.holeIndex === now.holeIndex && i < cursor;
      s.line.visible = earlier; s.line.material = faint; s.line.geometry.instanceCount = Infinity;
    });
    if (now) { const p = phase === "done" ? now.points[now.points.length - 1] : now.points[0]; ball.position.set(p.x, p.y, p.z); if (phase === "done") { now.line.visible = true; } }
  }
  /** Draws a tracer up to `tip`, which is on its segment `i`: that segment is cut short there, the ones before are whole. */
  function drawTo(step: (typeof steps)[number], i: number, tip: World) {
    const ends = step.geometry.getAttribute("instanceEnd") as T.InterleavedBufferAttribute, lift = step.roll ? 0.06 : 0;
    for (let n = Math.max(0, step.geometry.instanceCount === Infinity ? 0 : step.geometry.instanceCount - 1); n < i; n++) { const p = step.points[n + 1]; ends.setXYZ(n, p.x, p.y + lift, p.z); }
    ends.setXYZ(i, tip.x, tip.y + lift, tip.z);
    ends.data.needsUpdate = true;
    step.geometry.instanceCount = i + 1;
  }
  // ---- Balata Live's camera: the spot this shot is watched from and what it is looking at.
  let spot: TvSpot | null = null, look: World = { x: 0, y: 0, z: 0 }, behind: World = { x: 0, y: 0, z: 0 }, following: boolean | null = null;
  /** What to look at for a ball at `tip`: the ball, or down the hole while it is still at the feet of someone standing beside it. */
  function lookAt(tip: World, start: Flat, end: Flat): World {
    if (!spot?.near || Math.hypot(tip.x - spot.eye.x, tip.z - spot.eye.z) > 45) return tip;
    const dx = end.x - start.x, dz = end.z - start.z, length = Math.hypot(dx, dz) || 1, ahead = Math.min(length, 45), x = start.x + (dx / length) * ahead, z = start.z + (dz / length) * ahead;
    return { x, y: Math.max(heightAt(x, z) + (length > 35 ? 2 : 0), tip.y * 0.6), z };
  }
  function enter(i: number, keepPlaying = playing) {
    cursor = Math.max(0, Math.min(steps.length - 1, i));
    phase = "aim"; clock = 0; playing = keepPlaying; seated = false;
    if (tv && steps[cursor]) {
      const s = steps[cursor], was = spot;
      spot = tv.camera({ start: s.start, end: s.end, pin: s.pin, path: s.points, kind: shotKind(s.length, s.roll, Math.hypot(s.end.x - s.pin.x, s.end.z - s.pin.z)) }, s.holeIndex);
      // Still in the same spot (the approach, then the putt): the camera just carries on.
      if (was !== spot) look = lookAt(s.points[0], s.start, s.end);
      following = null;
      controls.enabled = false; controls.minPolarAngle = 0; controls.maxPolarAngle = Math.PI; controls.minDistance = 0; controls.maxDistance = Infinity;
      lookFrom({ eye: spot.eye, target: look });
      from = cameraNow(); views = null; blendFrom = null;
      arrange(); report(); tools.redraw();
      return;
    }
    from = cameraNow(); views = steps[cursor] ? shotViews(steps[cursor]) : null; blendFrom = null;
    if (views || (mode === "stand" && seat)) { controls.enabled = false; controls.maxPolarAngle = Math.PI * 0.6; controls.minDistance = 0; controls.maxDistance = Infinity; } else freeControls();
    arrange(); report(); tools.redraw();
  }

  let sizedFor = "";
  const stopFrames = tools.onFrame((now) => {
    if (disposed || !steps.length) return false;
    const w = host.clientWidth || 1, h = host.clientHeight || 1, key = `${w}x${h}`;
    if (key !== sizedFor) { sizedFor = key; bright.resolution.set(w, h); faint.resolution.set(w, h); }
    // The ball: one steady size from far away, a little smaller in the world the closer the view gets.
    // On a green (a putt) it comes down to nearly a real ball once the view is right there.
    const putt = !!steps[cursor]?.roll, real = putt ? 0.12 : BALL_RADIUS_M, least = putt ? 0.026 : BALL_RADIUS_M * 0.3;
    const perPx = (2 * Math.tan((camera.fov * Math.PI) / 360)) / h, d = camera.position.distanceTo(ball.position), turn = real / (BALL_MIN_PX * perPx);
    ball.scale.setScalar(d >= turn ? BALL_MIN_PX * perPx * d : Math.max(least, real * Math.sqrt(d / turn)));
    const gone = lastFrame === null ? 0 : Math.min(0.1, (now - lastFrame) / 1000);
    lastFrame = now;
    if (!playing || phase === "done") return false;
    clock += gone * speed;
    const step = steps[cursor];
    let wanted: View | null = null;
    if (phase === "aim") {
      const t = Math.min(1, clock / aimSeconds(cursor));
      if (views) wanted = mix3(from, views.start, smooth(t));
      else if (mode === "stand" && seat && !seated) { wanted = mix3(from, seatView(seat), smooth(t)); if (t >= 1) { seated = true; lookFrom(wanted); wanted = null; freeControls(); } }
      if (t >= 1) { phase = "fly"; clock = 0; if (tv) ball.visible = step.roll; step.line.visible = true; step.line.material = bright; step.line.geometry.instanceCount = 1; report(); }
    } else if (phase === "fly") {
      const t = Math.min(1, clock / step.seconds), segments = step.points.length - 1, { index: i, position } = shotAt(step.moving, clock);
      ball.position.set(position.x, position.y, position.z);
      // On TV only the tracer flies (owner 2026-12-30); the ball itself shows once it is on the ground, so its roll can be seen.
      if (tv) ball.visible = !step.sunk && (step.roll || clock >= step.moving.landsAt);
      drawTo(step, i, ball.position);
      // Just before the top of its flight the picture cuts to where it will land, already on the ball.
      if (spot?.then && clock >= step.moving.times[topOf(step.points)] * CUT_AT) { spot = spot.then; look = { ...position }; following = null; }
      if (views) wanted = mix3(views.start, views.end, gentle(t));
      if (t >= 1) { phase = "rest"; clock = 0; drawTo(step, segments - 1, step.points[segments]); step.line.geometry.instanceCount = Infinity; if (step.holed) { ball.position.y -= 0.12; if (tv) ball.visible = false; } report(); }
    } else if (phase === "rest") {
      if (views) wanted = views.end;
      if (clock >= restSeconds(cursor)) {
        if (playable(cursor + 1) >= steps.length) { phase = "done"; playing = false; freeControls(); report(); }
        else enter(playable(cursor + 1), true);
      }
    }
    if (tv && spot) {
      // The camera stays right on the tip, so it stops when the tracer does. Were it to lag and catch up afterwards, the end
      // of the tracer would slide back as if it were drawn again (owner 2026-12-30). Only a change of what it follows is eased.
      const tip = phase === "aim" ? step.points[0] : phase === "rest" ? step.points[step.points.length - 1] : ball.position, to = lookAt(tip, step.start, step.end);
      if (following !== (to === tip)) { following = to === tip; behind = { x: look.x - to.x, y: look.y - to.y, z: look.z - to.z }; }
      const fade = Math.exp(-gone * 5);
      behind = { x: behind.x * fade, y: behind.y * fade, z: behind.z * fade };
      look = { x: to.x + behind.x, y: to.y + behind.y, z: to.z + behind.z };
      lookFrom({ eye: spot.eye, target: look });
      return true;
    }
    if (wanted) {
      // Coming back from a pause (or a change of view) the camera eases onto its path instead of jumping.
      if (blendFrom && blendLeft > 0) { blendLeft -= gone; wanted = mix3(blendFrom, wanted, smooth(1 - Math.max(0, blendLeft) / 0.6)); }
      lookFrom(wanted);
    }
    return true;
  });

  freeControls();
  if (tv && playable(0) < steps.length) enter(playable(0), false);
  else if (steps.length) { arrange(); report(); }
  tools.redraw();
  return {
    play() {
      if (disposed || !steps.length) return;
      if (tv) { playing = true; lastFrame = null; report(); tools.redraw(); return; }
      if (phase === "done") { enter(0, true); return; }
      playing = true; lastFrame = null;
      if (views || (mode === "stand" && seat && !seated)) { blendFrom = cameraNow(); blendLeft = 0.6; controls.enabled = false; controls.maxPolarAngle = Math.PI * 0.6; controls.minDistance = 0; controls.maxDistance = Infinity; }
      report(); tools.redraw();
    },
    pause() { if (disposed) return; playing = false; freeControls(); report(); },
    next() { if (!disposed && steps.length) enter(phase === "done" ? cursor : cursor + 1); },
    previous() { if (!disposed && steps.length) enter(phase === "aim" && clock < 0.6 ? cursor - 1 : cursor); },
    goToHole(holeIndex) { if (disposed) return; const i = steps.findIndex((s) => s.holeIndex === holeIndex); if (i >= 0) enter(i); },
    setSpeed(times) { speed = Math.max(0.25, Math.min(8, times)); },
    setView(view, nextSeat = null) {
      if (disposed) return;
      mode = view; seat = nextSeat; seated = false;
      const step = steps[cursor];
      views = step ? shotViews(step) : null;
      if (mode === "stand" && seat) { controls.minDistance = 0; controls.maxDistance = Infinity; lookFrom(seatView(seat)); seated = true; freeControls(); }
      else if (views) {
        // Onto the new view's path from wherever the camera is: at once when paused, eased in when playing.
        const here = phase === "aim" || phase === "done" ? views.start : views.end;
        if (playing) { blendFrom = cameraNow(); blendLeft = 0.6; controls.enabled = false; controls.maxPolarAngle = Math.PI * 0.6; controls.minDistance = 0; controls.maxDistance = Infinity; }
        else { freeControls(); lookFrom(here); }
        from = here;
      } else freeControls();
      tools.redraw();
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      stopFrames();
      Object.assign(controls, kept);
      scene.remove(group);
      steps.forEach((s) => s.geometry.dispose());
      ballShape.dispose(); ballLook.dispose(); bright.dispose(); faint.dispose();
      tools.redraw();
    },
  };
}

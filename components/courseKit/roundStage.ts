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
import { shotSeconds, worldPath } from "@/components/website/replay/replayPath";
import { flightPath, shotFlightInput } from "@/lib/platform/golfGps/shots/flight";
import { shotStart, type HoleShots } from "@/lib/platform/golfGps/shots/model";
import { greenViews, sideViews, teeView, type Flat, type TeeBallView, type World } from "@/lib/courseKit/teeBallGraph";
import type { TeeBallSeat } from "./teeBallStage";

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
  onProgress(progress: RoundProgress): void;
}): RoundStage {
  const { tools, host, round } = opts;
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
    const points = worldPath(start, end, flightPath(input, input.roll ? 24 : 48), heightAt, input.roll);
    const geometry = new LineGeometry();
    geometry.setPositions(points.flatMap((p) => [p.x, p.y + (input.roll ? 0.06 : 0), p.z]));
    const line = new Line2(geometry, bright);
    line.renderOrder = 20; line.visible = false; line.frustumCulled = false;
    group.add(line);
    return [{ holeIndex, shotIndex, start, end, points, roll: input.roll, length: input.lengthMeters, seconds: shotSeconds(input.lengthMeters, input.roll), line, geometry, tee: flat(hole.tee), pin: flat(hole.pin), holed: shot.holed === true }];
  }));
  // The ball rests ON its spot (its lowest point is the spot), so it is never half in the grass.
  const ballShape = new T.SphereGeometry(1, 24, 16).translate(0, 1, 0), ballLook = new T.MeshPhongMaterial({ color: "#ffffff", specular: "#ffffff", shininess: 120 });
  const ball = new T.Mesh(ballShape, ballLook);
  ball.visible = steps.length > 0;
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
  const aimSeconds = (i: number) => { const s = steps[i], before = steps[i - 1]; return !before || before.holeIndex !== s.holeIndex ? 2.8 : s.roll ? 1 : 1.5; };
  const restSeconds = (i: number) => steps[i].holed ? 1.9 : 0.8;
  /** Shows the tracers of the hole being played (earlier shots faint) and puts the ball where the current shot starts. */
  function arrange() {
    const now = steps[cursor];
    steps.forEach((s, i) => {
      const earlier = !!now && s.holeIndex === now.holeIndex && i < cursor;
      s.line.visible = earlier; s.line.material = faint; s.line.geometry.instanceCount = Infinity;
    });
    if (now) { const p = phase === "done" ? now.points[now.points.length - 1] : now.points[0]; ball.position.set(p.x, p.y, p.z); if (phase === "done") { now.line.visible = true; } }
  }
  function enter(i: number, keepPlaying = playing) {
    cursor = Math.max(0, Math.min(steps.length - 1, i));
    phase = "aim"; clock = 0; playing = keepPlaying; seated = false;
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
      if (t >= 1) { phase = "fly"; clock = 0; step.line.visible = true; step.line.material = bright; step.line.geometry.instanceCount = 1; report(); }
    } else if (phase === "fly") {
      const t = Math.min(1, clock / step.seconds), segments = step.points.length - 1, along = t * segments, i = Math.min(segments - 1, Math.floor(along)), f = along - i, a = step.points[i], b = step.points[i + 1];
      ball.position.set(a.x + (b.x - a.x) * f, a.y + (b.y - a.y) * f, a.z + (b.z - a.z) * f);
      step.line.geometry.instanceCount = Math.max(1, Math.ceil(along));
      if (views) wanted = mix3(views.start, views.end, gentle(t));
      if (t >= 1) { phase = "rest"; clock = 0; step.line.geometry.instanceCount = Infinity; if (step.holed) ball.position.y -= 0.12; report(); }
    } else if (phase === "rest") {
      if (views) wanted = views.end;
      if (clock >= restSeconds(cursor)) {
        if (cursor >= steps.length - 1) { phase = "done"; playing = false; freeControls(); report(); }
        else enter(cursor + 1, true);
      }
    }
    if (wanted) {
      // Coming back from a pause (or a change of view) the camera eases onto its path instead of jumping.
      if (blendFrom && blendLeft > 0) { blendLeft -= gone; wanted = mix3(blendFrom, wanted, smooth(1 - Math.max(0, blendLeft) / 0.6)); }
      lookFrom(wanted);
    }
    return true;
  });

  freeControls();
  if (steps.length) { arrange(); report(); }
  tools.redraw();
  return {
    play() {
      if (disposed || !steps.length) return;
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

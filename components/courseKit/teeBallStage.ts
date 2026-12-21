/**
 * Tee Ball Graph on the enhanced 3D (graphic 1 in the HQ Graphics showroom, owner 2026-12-20; rules in project_specs.md,
 * math in lib/courseKit/teeBallGraph.ts). Adds the white tracers and the colored balls to the course scene, plays them
 * all at once, drives the camera, and keeps one small HTML mark over each ball (its initials, its full name on hover
 * or press, and an edge pointer when the ball is out of view). Browser only (three.js).
 */
import * as T from "three";
import { Line2 } from "three/addons/lines/Line2.js";
import { LineGeometry } from "three/addons/lines/LineGeometry.js";
import { LineMaterial } from "three/addons/lines/LineMaterial.js";
import type { StageTools } from "@/components/dev/scenery/scene";
import { shotSeconds, worldPath } from "@/components/website/replay/replayPath";
import { flightPath } from "@/lib/platform/golfGps/shots/flight";
import { bandColor, dispersionViews, edgePointer, greenViews, initials, mainGroup, riseView, scoreBand, settleView, sideViews, teeView, type Flat, type TeeBallView, type TeeShot, type World } from "@/lib/courseKit/teeBallGraph";

export type TeeBallState = "ready" | "playing" | "done";
/** A seat in a grandstand: where the eyes are and what they look at first, in the 3D scene's own coordinates. */
export type TeeBallSeat = { eye: World; lookAt: World };
export type TeeBallStage = {
  play(): void;
  /** Switch how the graphic is watched. It jumps to where that view starts; "stand" needs the seat to sit in. */
  setView(view: TeeBallView, seat?: TeeBallSeat | null): void;
  dispose(): void;
};

const LEAD_IN_SECONDS = 1.4; // the camera eases to the tee before anything flies
const HEAD_PX = 7, TRACER_PX = 2.5, TRACER_OPACITY = 0.95;
// Once the last ball is down the tracers fade away, leaving only the balls (owner 2026-12-20).
const FADE_SECONDS = 1.8;
// The landed balls are glossy spheres lying on the ground, far bigger than a real ball (the look of a TV shot chart,
// owner 2026-12-20). They are real 3D things, so they grow and get clearer as the view moves in; from far away they
// never shrink below a few pixels, so they can always be found.
const BALL_RADIUS_M = 1, BALL_MIN_PX = 5.5;

function dotTexture(color: string): T.CanvasTexture {
  const c = document.createElement("canvas"); c.width = c.height = 64;
  const g = c.getContext("2d")!;
  g.beginPath(); g.arc(32, 32, 30, 0, Math.PI * 2);
  g.fillStyle = color; g.fill();
  const map = new T.CanvasTexture(c); map.colorSpace = T.SRGBColorSpace;
  return map;
}
const smooth = (t: number) => t * t * (3 - 2 * t);
/** A gentler ease than `smooth`: it starts and stops with no jolt at all (the camera's whole move uses it). */
const gentle = (t: number) => t * t * t * (t * (t * 6 - 15) + 10);
const mix = (a: World, b: World, t: number): World => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, z: a.z + (b.z - a.z) * t });

export function startTeeBallStage(opts: {
  tools: StageTools;
  /** The box the 3D canvas fills; the marks are laid over it in `overlay` (same box, on top). */
  host: HTMLElement; overlay: HTMLElement;
  /** The hole's tee and green, [lng, lat], and its par. */
  tee: [number, number]; green: [number, number]; par: number;
  shots: TeeShot[];
  /** CSS class names for the HTML marks (a CSS module's). */
  classes: { mark: string; tag: string; name: string; arrow: string };
  /**
   * "green" = the Green Dispersion Graph: no tracers, the balls simply appear one after another where they finished
   * (smaller balls, a green is a small place), always seen from above and behind the green. Left out = the Tee Ball Graph.
   */
  graphic?: "tee" | "green";
  /** The view to start in (and its seat, for "stand"). The camera goes there when Play is pressed. */
  view?: TeeBallView; seat?: TeeBallSeat | null;
  onState(state: TeeBallState): void;
}): TeeBallStage {
  const { tools, host, overlay, classes } = opts;
  const { scene, camera, controls } = tools;
  const flat = (p: number[]): Flat => { const [x, north] = tools.local(p); return { x, z: -north }; };
  const heightAt = (x: number, z: number) => tools.groundAt(x, -z);
  const tee = flat(opts.tee), green = flat(opts.green), dispersion = opts.graphic === "green";
  // Around a green everything is closer together, so its balls are a bit smaller; the fairway ones are larger.
  const ballRadius = dispersion ? 0.42 : BALL_RADIUS_M, ballMinPx = dispersion ? 4.5 : BALL_MIN_PX;
  const group = new T.Group();
  scene.add(group);

  const tracerLook = new LineMaterial({ color: "#ffffff", linewidth: TRACER_PX, transparent: true, opacity: TRACER_OPACITY, depthTest: false });
  const headMap = dotTexture("#ffffff"), ballShape = new T.SphereGeometry(1, 28, 20);
  const textures: T.Texture[] = [headMap], materials: T.Material[] = [tracerLook];
  const plan = opts.shots.map((shot, order) => {
    const end = flat(shot.end), length = Math.hypot(end.x - tee.x, end.z - tee.z);
    const points = worldPath(tee, end, flightPath({ lengthMeters: length, apexFeet: shot.apexFeet, curve: shot.curve, roll: false }), heightAt, false);
    const geometry = new LineGeometry();
    geometry.setPositions(points.flatMap((p) => [p.x, p.y, p.z]));
    const line = new Line2(geometry, tracerLook);
    line.renderOrder = 20; line.visible = false; line.frustumCulled = false;
    const color = bandColor(scoreBand(shot.score, opts.par));
    const headLook = new T.SpriteMaterial({ map: headMap, depthTest: false, sizeAttenuation: false, transparent: true });
    const ballLook = new T.MeshPhongMaterial({ color, specular: "#ffffff", shininess: 120 });
    materials.push(headLook, ballLook);
    const head = new T.Sprite(headLook), ball = new T.Mesh(ballShape, ballLook);
    head.renderOrder = 30; head.visible = ball.visible = false;
    const rest = new T.Vector3(end.x, heightAt(end.x, end.z), end.z); // the spot on the ground; the ball sits on it
    group.add(line, head, ball);

    // The HTML mark: initials up and to the left of the ball; the full name on hover, keyboard focus or press.
    const mark = document.createElement("button");
    mark.type = "button"; mark.className = classes.mark; mark.hidden = true;
    mark.style.setProperty("--ball", color);
    mark.setAttribute("aria-label", shot.name);
    const tag = document.createElement("span"); tag.className = classes.tag; tag.textContent = initials(shot.name);
    const arrow = document.createElement("span"); arrow.className = classes.arrow; arrow.setAttribute("aria-hidden", "true");
    const name = document.createElement("span"); name.className = classes.name; name.textContent = shot.name;
    mark.append(arrow, tag, name);
    mark.addEventListener("click", () => { if (mark.dataset.open) delete mark.dataset.open; else mark.dataset.open = "true"; });
    overlay.append(mark);
    // The dispersion graph has no flight: each ball appears a third of a second after the one before.
    return { end, points, seconds: dispersion ? 0.6 + order * 0.33 : shotSeconds(length, false), line, geometry, head, ball, rest, mark, landed: false, landedAt: 0 };
  });
  const longest = Math.max(0, ...plan.map((p) => p.seconds));
  const main = mainGroup(plan.map((p) => p.end), dispersion ? 22 : 70);

  // ---- Sizes that follow the box.
  let sizedFor = "";
  const sizeUp = () => {
    const w = host.clientWidth || 1, h = host.clientHeight || 1, key = `${w}x${h}x${camera.fov}`;
    if (key === sizedFor) return;
    sizedFor = key;
    tracerLook.resolution.set(w, h);
    const perPx = (2 * Math.tan((camera.fov * Math.PI) / 360)) / h;
    for (const p of plan) p.head.scale.set(HEAD_PX * perPx, HEAD_PX * perPx, 1);
  };
  /** Each landed ball: its real size, or bigger when that would be under a few pixels from where the camera is. */
  const sizeBalls = () => {
    const perPx = (2 * Math.tan((camera.fov * Math.PI) / 360)) / (host.clientHeight || 1);
    for (const p of plan) {
      if (!p.ball.visible) continue;
      // A ball grows in over half a second when it appears: nothing pops.
      const grown = Math.min(1, (performance.now() - p.landedAt) / 500), eased = grown * grown * (3 - 2 * grown);
      // Size (owner 2026-12-20): from far away a ball keeps one steady size on the screen (the size the owner likes).
      // Moving in past the point where that equals its real size, the ball itself gets smaller as the view gets closer
      // (down to 30% of its real size), so it grows on the screen only gently instead of ballooning.
      const d = camera.position.distanceTo(p.rest), steady = ballMinPx * perPx * d, turn = ballRadius / (ballMinPx * perPx);
      const r = (d >= turn ? steady : Math.max(ballRadius * 0.3, ballRadius * Math.sqrt(d / turn))) * Math.max(0.001, eased);
      p.ball.scale.setScalar(r);
      p.ball.position.set(p.rest.x, p.rest.y + r * 0.9, p.rest.z);
    }
  };

  // ---- The HTML marks follow their balls; a ball out of view gets a pointer on the edge of the box.
  const spot = new T.Vector3();
  let placedFor = "";
  const placeMarks = (force = false) => {
    const w = host.clientWidth || 1, h = host.clientHeight || 1;
    const e = camera.matrixWorld.elements, key = `${w}x${h}:${e[12].toFixed(2)},${e[13].toFixed(2)},${e[14].toFixed(2)}:${camera.quaternion.x.toFixed(4)},${camera.quaternion.y.toFixed(4)},${camera.quaternion.z.toFixed(4)}`;
    if (!force && key === placedFor) return;
    placedFor = key;
    camera.updateMatrixWorld();
    for (const p of plan) {
      if (!p.landed) continue;
      spot.copy(p.ball.position).applyMatrix4(camera.matrixWorldInverse);
      // In the camera's own space: -z is ahead. For a ball behind the camera only its side-to-side angle means anything.
      const front = spot.z < -0.01, behindSide = spot.x / Math.max(1, Math.abs(spot.z));
      spot.copy(p.ball.position).project(camera);
      const half = Math.tan((camera.fov * Math.PI) / 360) * camera.aspect;
      const seen = front ? { x: spot.x, y: spot.y, front } : { x: Math.max(-3, Math.min(3, behindSide / half)), y: 0, front };
      const off = edgePointer(seen);
      const at = off ?? seen;
      p.mark.style.left = `${((at.x + 1) / 2) * w}px`;
      p.mark.style.top = `${((1 - at.y) / 2) * h}px`;
      if (off) { p.mark.dataset.off = "true"; p.mark.style.setProperty("--turn", `${off.angle}deg`); }
      else delete p.mark.dataset.off;
    }
  };

  // ---- Views and playing.
  type View = { eye: World; target: World };
  type Path = { start: View; rise: View; end: View };
  // The mouse controls as they were, put back when the graphic is closed.
  const kept = { enabled: controls.enabled, zoomToCursor: controls.zoomToCursor, maxPolarAngle: controls.maxPolarAngle, minPolarAngle: controls.minPolarAngle, minDistance: controls.minDistance, maxDistance: controls.maxDistance, enableZoom: controls.enableZoom, enablePan: controls.enablePan };
  let mode: TeeBallView = opts.view ?? "traditional", seat: TeeBallSeat | null = opts.seat ?? null;
  let startedAt: number | null = null, from: View | null = null, path: Path | null = null, seated = false, disposed = false;

  const mix3 = (a: View, b: View, t: number): View => ({ eye: mix(a.eye, b.eye, t), target: mix(a.target, b.target, t) });
  /** A smooth curve from `a` to `c` that leans toward `b` on the way (it leaves `a` heading for `b`). */
  const bend = (a: View, b: View, c: View, t: number): View => mix3(mix3(a, b, t), mix3(b, c, t), t);
  const lookFrom = (view: View) => {
    camera.position.set(view.eye.x, view.eye.y, view.eye.z);
    controls.target.set(view.target.x, view.target.y, view.target.z); // the controls' own update() turns the camera to it
  };
  /** The camera's whole move for this view, or null when the view leaves the camera alone (free roam, a grandstand seat). */
  function cameraPath(): Path | null {
    const aspect = (host.clientWidth || 1) / (host.clientHeight || 1), teeGround = heightAt(tee.x, tee.z);
    const apex = Math.max(0, ...plan.flatMap((p) => p.points.map((q) => q.y - teeGround))), ends = plan.filter((_, i) => main[i]).map((p) => p.end);
    if (dispersion) { const v = dispersionViews(ends, tee, green, heightAt, camera.fov, aspect); return { start: v.start, rise: mix3(v.start, v.end, 0.5), end: v.end }; }
    if (mode === "traditional") { const start = teeView(tee, green, heightAt); return { start, rise: riseView(start, tee, green, apex, heightAt), end: settleView(ends, tee, green, heightAt, camera.fov, aspect) }; }
    if (mode === "green") { const v = greenViews(ends, tee, green, apex, heightAt); return { start: v.start, rise: mix3(v.start, v.end, 0.5), end: v.end }; }
    if (mode === "side") { const v = sideViews(ends, tee, green, apex, heightAt, camera.fov, aspect); return { start: v.start, rise: mix3(v.start, v.end, 0.5), end: v.end }; }
    return null;
  }
  /** A seat as a view: the eyes, looking one meter toward what the seat faces. Turning the view then looks around from the seat. */
  function seatView(s: TeeBallSeat): View {
    const dx = s.lookAt.x - s.eye.x, dy = s.lookAt.y - s.eye.y, dz = s.lookAt.z - s.eye.z, length = Math.hypot(dx, dy, dz) || 1;
    return { eye: s.eye, target: { x: s.eye.x + dx / length, y: s.eye.y + dy / length, z: s.eye.z + dz / length } };
  }
  /**
   * Hands the view to the mouse the way the current view allows. In a grandstand seat you can only look around: no
   * moving in, no sliding. Everywhere else scrolling moves in on whatever the mouse is over, and the view may come
   * down almost level with the ground (the player's view is lower than the 3D tab normally allows).
   */
  function freeControls() {
    if (mode === "stand") Object.assign(controls, { enabled: true, zoomToCursor: false, enableZoom: false, enablePan: false, minDistance: 1, maxDistance: 1, minPolarAngle: Math.PI * 0.25, maxPolarAngle: Math.PI * 0.6 });
    else Object.assign(controls, { ...kept, enabled: true, zoomToCursor: true, maxPolarAngle: Math.PI * 0.4995, minDistance: 1.5 });
  }
  const reset = () => {
    for (const p of plan) { p.line.visible = false; p.head.visible = false; p.ball.visible = false; p.landed = false; p.mark.hidden = true; delete p.mark.dataset.open; }
    tracerLook.opacity = TRACER_OPACITY;
  };
  const land = (p: (typeof plan)[number]) => {
    p.landed = true; p.landedAt = performance.now(); p.head.visible = false; p.ball.visible = true; sizeBalls(); p.line.geometry.instanceCount = Infinity; p.mark.hidden = false;
  };
  const stopFrames = tools.onFrame((now) => {
    if (disposed) return false;
    sizeUp(); sizeBalls();
    if (startedAt === null) { placeMarks(); return plan.some((p) => p.landed && performance.now() - p.landedAt < 600); }
    const t = (now - startedAt) / 1000 - LEAD_IN_SECONDS;
    // Camera (owner 2026-12-20, "soothing"): ease to where the view starts, then ONE slow, unbroken move for the whole
    // graphic, with no stops along the way. Traditional rises gently first (so the tops of the tracers stay in the
    // picture), bends down the hole after the balls and settles over the group with the green in view. A grandstand
    // seat is eased into and then left to the mouse; free roam is never touched.
    const cameraSeconds = path ? longest * 1.6 + 3 : 0;
    if (path && from) {
      if (t < 0) lookFrom(mix3(from, path.start, smooth(Math.min(1, 1 + t / LEAD_IN_SECONDS))));
      else lookFrom(bend(path.start, path.rise, path.end, gentle(Math.min(1, t / cameraSeconds))));
    } else if (mode === "stand" && seat && from && !seated) {
      if (t < 0) lookFrom(mix3(from, seatView(seat), smooth(Math.min(1, 1 + t / LEAD_IN_SECONDS))));
      else { lookFrom(seatView(seat)); seated = true; freeControls(); }
    }
    // Balls: all leave together; each lands in its own time.
    if (t >= 0) for (const p of plan) {
      if (p.landed) continue;
      const part = Math.min(1, t / p.seconds), segments = p.points.length - 1;
      if (part >= 1) { land(p); placeMarks(true); continue; }
      if (dispersion) continue;   // no flight to draw
      const along = part * segments, i = Math.min(segments - 1, Math.floor(along)), f = along - i, a = p.points[i], b = p.points[i + 1];
      p.line.visible = true; p.line.geometry.instanceCount = Math.max(1, Math.ceil(along));
      p.head.visible = true; p.head.position.set(a.x + (b.x - a.x) * f, a.y + (b.y - a.y) * f, a.z + (b.z - a.z) * f);
    }
    if (t >= longest) {
      const left = 1 - (t - longest) / FADE_SECONDS;
      tracerLook.opacity = TRACER_OPACITY * Math.max(0, left);
      if (left <= 0) for (const p of plan) p.line.visible = false;
    }
    placeMarks();
    if (t >= cameraSeconds && t >= longest + FADE_SECONDS) {
      startedAt = null;
      freeControls();
      opts.onState("done");
    }
    return true;
  });

  freeControls();
  opts.onState("ready");
  tools.redraw();
  return {
    play() {
      if (disposed) return;
      reset();
      path = cameraPath(); seated = false;
      from = { eye: { x: camera.position.x, y: camera.position.y, z: camera.position.z }, target: { x: controls.target.x, y: controls.target.y, z: controls.target.z } };
      // Nobody steers while the camera is being moved; free roam keeps the mouse the whole time.
      if (path || (mode === "stand" && seat)) { controls.enabled = false; controls.maxPolarAngle = Math.PI * 0.6; controls.minDistance = 0; controls.maxDistance = Infinity; }
      startedAt = performance.now();
      opts.onState("playing");
      tools.redraw();
    },
    setView(view, nextSeat = null) {
      if (disposed) return;
      mode = view; seat = nextSeat;
      startedAt = null; reset(); freeControls();
      // Jump to where this view starts, so it can be seen before Play. Free roam stays wherever the view already is.
      if (mode === "stand") { if (seat) { controls.minDistance = 0; controls.maxDistance = Infinity; lookFrom(seatView(seat)); controls.minDistance = 1; controls.maxDistance = 1; } }
      else if (mode !== "free") { const start = cameraPath()?.start; if (start) lookFrom(start); }
      placeMarks(true);
      opts.onState("ready");
      tools.redraw();
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      stopFrames();
      Object.assign(controls, kept);
      scene.remove(group);
      for (const p of plan) { p.geometry.dispose(); p.mark.remove(); }
      ballShape.dispose();
      materials.forEach((m) => m.dispose());
      textures.forEach((t) => t.dispose());
      tools.redraw();
    },
  };
}

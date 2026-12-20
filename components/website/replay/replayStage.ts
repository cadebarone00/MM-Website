/**
 * The website replay's 3D layer (design .superpowers/sdd/gps-replay/design.md, "Replay on the computer"): adds the ball,
 * the tracers, the numbered finish spots and the flag to the 3D hole (components/dev/scenery/scene.ts `tools`), plays the
 * shots one by one, and drives the camera. Browser only (three.js); the page loads it with a dynamic import.
 * The camera: while a replay camera drives it, OrbitControls is switched off and its phone-mode limits are lifted
 * (they would pull a low Behind the Ball view back up). "Free" switches them back on, and on this page only also lets the
 * view pan and zoom further; every phone setting is put back exactly as it was when the replay is closed.
 */
import * as T from "three";
import { Line2 } from "three/addons/lines/Line2.js";
import { LineGeometry } from "three/addons/lines/LineGeometry.js";
import { LineMaterial } from "three/addons/lines/LineMaterial.js";
import type { startScenery } from "@/components/dev/scenery/scene";
import { flightPath, shotFlightInput } from "@/lib/platform/golfGps/shots/flight";
import { shotStart, type HoleShots } from "@/lib/platform/golfGps/shots/model";
import { behindTheBall, easeView, greenView, overheadView, shotSeconds, sideView, worldPath, type CameraView, type Flat, type World } from "./replayPath";

export type ReplayTools = ReturnType<typeof startScenery>["tools"];
export type CameraMode = "behind" | "overhead" | "side" | "green" | "free";
export type StageState = {
  playing: boolean;
  /** The shot being played (index into hole.shots); null before Play and after the last shot. */
  current: number | null;
  finished: boolean;
};

const PAUSE_SECONDS = 0.6;
const EASE_MS = 500;
const GOLD_DIM = "#c9a85a", GOLD_BRIGHT = "#ffd76a";
const MARKER_PX = 26, BALL_PX = 5;

type Planned = { index: number; start: Flat; end: Flat; points: World[]; seconds: number; line: Line2; marker: T.Sprite };

function numberSprite(n: number): T.Sprite {
  const c = document.createElement("canvas"); c.width = c.height = 64;
  const g = c.getContext("2d")!;
  g.fillStyle = "#1d0b11"; g.strokeStyle = "#ffd76a"; g.lineWidth = 5;
  g.beginPath(); g.arc(32, 32, 27, 0, Math.PI * 2); g.fill(); g.stroke();
  g.fillStyle = "#fbf8f1"; g.font = "700 32px Georgia, serif"; g.textAlign = "center"; g.textBaseline = "middle";
  g.fillText(String(n), 32, 34);
  const map = new T.CanvasTexture(c); map.colorSpace = T.SRGBColorSpace;
  const sprite = new T.Sprite(new T.SpriteMaterial({ map, depthTest: false, sizeAttenuation: false, transparent: true }));
  sprite.renderOrder = 30;
  return sprite;
}

export function startReplayStage(opts: {
  tools: ReplayTools; host: HTMLElement; holeLine: number[][]; hole: HoleShots | null; onState(state: StageState): void;
}) {
  const { tools, host, hole } = opts;
  const { scene, camera, controls, heightAt, requestDraw } = tools;
  const flat = (p: { lat: number; lng: number }): Flat => tools.toScene([p.lng, p.lat]);
  const line = opts.holeLine.map((p) => tools.toScene(p));
  const pin = hole ? flat(hole.pin) : line[line.length - 1];
  const group = new T.Group();
  scene.add(group);

  // Tracers: fat lines measured in screen pixels (WebGL's own lines are 1 px wide).
  const dim = new LineMaterial({ color: GOLD_DIM, linewidth: 2, transparent: true, opacity: 0.8 });
  const bright = new LineMaterial({ color: GOLD_BRIGHT, linewidth: 3.5 });
  const plan: Planned[] = [];
  for (const [index, shot] of (hole?.shots ?? []).entries()) {
    const input = hole && shotFlightInput(hole, index);
    if (!hole || !input || !shot.end) continue; // a lost ball has no spot: listed, never flown
    const start = flat(shotStart(hole, index).point), end = flat(shot.end);
    const points = worldPath(start, end, flightPath(input, input.roll ? 24 : 48), heightAt, input.roll);
    const geo = new LineGeometry();
    geo.setPositions(points.flatMap((p) => [p.x, p.y, p.z]));
    const tracer = new Line2(geo, dim);
    tracer.renderOrder = 20;
    const marker = numberSprite(index + 1);
    marker.position.set(end.x, heightAt(end.x, end.z) + 1.2, end.z);
    group.add(tracer, marker);
    plan.push({ index, start, end, points, seconds: shotSeconds(input.lengthMeters, input.roll), line: tracer, marker });
  }

  const ball = new T.Mesh(new T.SphereGeometry(1, 16, 12), new T.MeshBasicMaterial({ color: "#ffffff", depthTest: false }));
  ball.renderOrder = 40;
  ball.visible = plan.length > 0;
  if (plan.length) ball.position.set(plan[0].points[0].x, plan[0].points[0].y, plan[0].points[0].z);
  const flagGround = heightAt(pin.x, pin.z);
  const pole = new T.Mesh(new T.CylinderGeometry(0.06, 0.06, 2.4, 8), new T.MeshBasicMaterial({ color: "#ffffff" }));
  pole.position.set(pin.x, flagGround + 1.2, pin.z);
  const cloth = new T.Mesh(new T.PlaneGeometry(0.75, 0.5), new T.MeshBasicMaterial({ color: "#d9342b", side: T.DoubleSide }));
  cloth.position.set(pin.x + 0.38, flagGround + 2.15, pin.z);
  group.add(ball, pole, cloth);

  // ---- Sizes that depend on the window ----
  const sizeUp = () => {
    camera.clearViewOffset(); // the phone page slides its view up for a yardage panel; this page has none
    const w = host.clientWidth || 1, h = host.clientHeight || 1;
    for (const m of [dim, bright]) m.resolution.set(w, h);
    const s = (MARKER_PX * 2 * Math.tan((camera.fov * Math.PI) / 360)) / h;
    for (const p of plan) p.marker.scale.set(s, s, 1);
    requestDraw();
  };
  const sizeBall = () => {
    const d = camera.position.distanceTo(ball.position);
    ball.scale.setScalar(Math.max(0.021, (BALL_PX * 2 * Math.tan((camera.fov * Math.PI) / 360) * d) / (host.clientHeight || 1)));
  };
  sizeUp();

  // ---- Camera ----
  const saved = {
    enabled: controls.enabled, maxPolarAngle: controls.maxPolarAngle, enableDamping: controls.enableDamping,
    enablePan: controls.enablePan, minDistance: controls.minDistance, maxDistance: controls.maxDistance,
  };
  /** Free on this page: drag to turn, right-drag (or two fingers) to pan, zoom from close up to the whole hole and more. */
  const FREE = { enablePan: true, minDistance: 3, maxDistance: 2500 };
  let driving = false;
  const drive = (on: boolean) => {
    driving = on;
    if (on) Object.assign(controls, saved, { enabled: false, maxPolarAngle: Math.PI, enableDamping: false });
    else Object.assign(controls, saved, FREE);
  };
  let mode: CameraMode = plan.length ? "behind" : "overhead";
  let ease: { from: CameraView; to: CameraView; start: number } | null = null;
  const v3 = (v: T.Vector3): World => ({ x: v.x, y: v.y, z: v.z });
  const place = (view: CameraView) => {
    camera.position.set(view.position.x, view.position.y, view.position.z);
    controls.target.set(view.target.x, view.target.y, view.target.z);
    camera.lookAt(controls.target);
  };

  // ---- Playback ----
  let playing = false, finished = false, active = false; // active = a shot is being played or paused after
  let cur = 0, t = 0, pauseLeft = 0, speed = 1;
  const shotForCamera = () => plan[Math.min(cur, plan.length - 1)];
  const viewFor = (m: CameraMode): CameraView | null => {
    const s = shotForCamera();
    if ((m === "behind" || m === "side") && s) return m === "behind" ? behindTheBall(s.start, s.end, heightAt) : sideView(s.start, s.end, heightAt);
    if (m === "green") return greenView(line, pin, heightAt);
    if (m === "free") return null;
    return overheadView([...line, pin], heightAt, camera.fov, camera.aspect);
  };
  const aim = (now: number, instant = false) => {
    const to = viewFor(mode);
    if (!to) { ease = null; drive(false); return; }
    drive(true);
    if (instant) { ease = null; place(to); return; }
    ease = { from: { position: v3(camera.position), target: v3(controls.target) }, to, start: now };
  };
  const emit = () => opts.onState({ playing, current: active ? plan[cur]?.index ?? null : null, finished });

  const showAll = () => {
    for (const p of plan) { p.line.visible = true; p.line.material = dim; p.line.geometry.instanceCount = Infinity; p.marker.visible = true; }
  };
  const setBall = (s: Planned, part: number) => {
    const at = part * (s.points.length - 1), i = Math.min(s.points.length - 2, Math.floor(at)), f = at - i;
    const a = s.points[Math.max(0, i)], b = s.points[Math.max(0, i) + 1] ?? a;
    ball.position.set(a.x + (b.x - a.x) * f, a.y + (b.y - a.y) * f, a.z + (b.z - a.z) * f);
    s.line.geometry.instanceCount = Math.max(1, Math.ceil(part * (s.points.length - 1)));
  };
  const begin = (k: number, now: number) => {
    cur = k; t = 0; pauseLeft = 0; active = true; finished = false;
    plan.forEach((p, j) => {
      p.line.visible = j <= k; p.line.material = j === k ? bright : dim;
      p.line.geometry.instanceCount = j < k ? Infinity : 1;
      p.marker.visible = j < k;
    });
    setBall(plan[k], 0);
    if (mode === "behind" || mode === "side") aim(now);
    emit();
  };
  const finish = () => {
    playing = false; active = false; finished = true;
    const last = plan[plan.length - 1];
    if (last) setBall(last, 1);
    showAll();
    emit();
  };
  const advance = (dt: number, now: number) => {
    const s = plan[cur];
    if (!s) { finish(); return; }
    if (pauseLeft <= 0) {
      t += dt;
      const part = Math.min(1, t / s.seconds);
      setBall(s, part);
      if (part >= 1) { pauseLeft = PAUSE_SECONDS; s.marker.visible = true; s.line.geometry.instanceCount = Infinity; }
      return;
    }
    pauseLeft -= dt;
    if (pauseLeft > 0) return;
    if (cur + 1 < plan.length) begin(cur + 1, now); else finish();
  };

  // One animation loop: runs while playing or while the camera is easing, then stops (nothing redraws when idle).
  let raf = 0, last = 0;
  const frame = (now: number) => {
    raf = 0;
    const dt = last ? Math.min(0.1, (now - last) / 1000) : 0;
    last = now;
    if (playing) advance(dt * speed, now);
    if (ease) {
      const k = (now - ease.start) / EASE_MS;
      place(easeView(ease.from, ease.to, k));
      if (k >= 1) ease = null;
    }
    sizeBall();
    requestDraw();
    if (playing || ease) raf = requestAnimationFrame(frame); else last = 0;
  };
  const kick = () => { if (!raf) raf = requestAnimationFrame(frame); };
  // Free: the person drags the view; keep the ball its size on screen as they zoom.
  const onControls = () => { if (!driving) kick(); };
  controls.addEventListener("change", onControls);
  // A new window shape: resize the lines and spots, and refit Overhead to it.
  const onResize = () => {
    sizeUp();
    if (mode === "overhead") { aim(performance.now(), true); kick(); }
  };
  window.addEventListener("resize", onResize);

  aim(performance.now(), true);
  sizeBall();
  requestDraw();
  emit();

  return {
    play() {
      if (!plan.length) return;
      if (!active) begin(0, performance.now());
      playing = true; emit(); kick();
    },
    pause() { playing = false; emit(); },
    restart() {
      if (!plan.length) return;
      begin(0, performance.now()); playing = true; emit(); kick();
    },
    /** Jump to a shot in the list (index into hole.shots) and play from there. A lost ball can't be jumped to. */
    jumpTo(index: number) {
      const k = plan.findIndex((p) => p.index === index);
      if (k < 0) return;
      begin(k, performance.now()); playing = true; emit(); kick();
    },
    setSpeed(next: 1 | 2) { speed = next; },
    setCamera(next: CameraMode) { mode = next; aim(performance.now()); kick(); },
    dispose() {
      if (raf) cancelAnimationFrame(raf);
      window.removeEventListener("resize", onResize);
      controls.removeEventListener("change", onControls);
      Object.assign(controls, saved);
      scene.remove(group);
      group.traverse((o) => {
        const mesh = o as T.Mesh;
        mesh.geometry?.dispose();
        const mat = mesh.material as T.Material | undefined;
        if (mat && "map" in mat) (mat as T.SpriteMaterial).map?.dispose();
        mat?.dispose();
      });
      dim.dispose(); bright.dispose();
    },
  };
}

export type ReplayStage = ReturnType<typeof startReplayStage>;

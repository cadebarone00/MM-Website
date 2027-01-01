/**
 * Balata Live TV (project_specs.md "Balata Live TV as a golf broadcast", owner 2026-12-31): several players' shots at
 * once for a stat, and a flight down each hole before play. Seen from the air like a broadcast's camera in the sky; the
 * live shots keep their cameras on the ground (roundStage.ts). Browser only.
 */
import * as T from "three";
import { Line2 } from "three/addons/lines/Line2.js";
import { LineGeometry } from "three/addons/lines/LineGeometry.js";
import { LineMaterial } from "three/addons/lines/LineMaterial.js";
import type { StageTools } from "@/components/dev/scenery/scene";
import { placeTags } from "@/components/dev/scenery/topDown";
import { movingShot, shotAt } from "@/lib/courseKit/shotRoll";
import { shotFlightInput } from "@/lib/platform/golfGps/shots/flight";
import { shotStart } from "@/lib/platform/golfGps/shots/model";
import { dispersionViews, onScreen, type Flat, type World } from "@/lib/courseKit/teeBallGraph";
import { asHoleShots } from "@/lib/platform/liveShots";
import type { TvFlight, TvStat } from "@/lib/platform/tvStats";

type View = { eye: World; target: World };
const mix = (a: World, b: World, t: number): World => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, z: a.z + (b.z - a.z) * t });
const gentle = (t: number) => t * t * (3 - 2 * t);
/** The nearest a hole's camera comes (meters back). Sizes on a picture 720 tall; they grow with the screen. The tag matches .tag in LiveShotsLayer.module.css. */
const CLOSEST_M = 95, BALL = 6, TAG_H = 22, TAG_W = 34, LINE = 3;

/** The mouse is put away while a camera flies by itself; the returned function gives it back. */
function takeCamera({ controls }: StageTools) {
  const kept = { enabled: controls.enabled, maxPolarAngle: controls.maxPolarAngle, minPolarAngle: controls.minPolarAngle, minDistance: controls.minDistance, maxDistance: controls.maxDistance };
  Object.assign(controls, { enabled: false, minPolarAngle: 0, maxPolarAngle: Math.PI, minDistance: 0, maxDistance: Infinity });
  return () => { Object.assign(controls, kept); };
}
const lookFrom = ({ camera, controls }: StageTools, v: View) => { camera.position.set(v.eye.x, v.eye.y, v.eye.z); controls.target.set(v.target.x, v.target.y, v.target.z); };
/** Looking down the hole from behind and above, as close as every one of these spots fits (room is kept on the left for the names). */
function holeView(points: Flat[], tee: Flat, pin: Flat, heightAt: (x: number, z: number) => number, fov: number, aspect: number): View {
  const far = Math.hypot(pin.x - tee.x, pin.z - tee.z) || 1, along = { x: (pin.x - tee.x) / far, z: (pin.z - tee.z) / far };
  // How far up the hole, and how far right of its line, each spot is.
  const ups = points.map((p) => (p.x - tee.x) * along.x + (p.z - tee.z) * along.z), rights = points.map((p) => -(p.x - tee.x) * along.z + (p.z - tee.z) * along.x);
  const low = Math.min(...ups), high = Math.max(...ups), right = (Math.min(...rights) + Math.max(...rights)) / 2;
  const spots = points.map((p) => ({ x: p.x, y: heightAt(p.x, p.z), z: p.z })), rise = 0.62;
  let best: View | null = null;
  for (let back = CLOSEST_M; back <= 900; back += 10) for (const aim of [0.35, 0.45, 0.55]) {
    // Aimed a little left of the shots, so they sit right of the names.
    const up = low + (high - low) * aim, side = right - back * 0.14, x = tee.x + along.x * up - along.z * side, z = tee.z + along.z * up + along.x * side, target = { x, y: heightAt(x, z), z };
    const eye = { x: target.x - along.x * back, y: target.y + back * rise, z: target.z - along.z * back };
    best = { eye, target };
    if (spots.every((p) => { const s = onScreen(eye, target, p, fov, aspect); return s.front && s.x > -0.4 && s.x < 0.88 && s.y > -0.9 && s.y < 0.8; })) return best;
  }
  return best!;
}
/** What the lines and cameras need of the course. */
function ground(tools: StageTools) {
  const heightAt = (x: number, z: number) => tools.groundAt(x, -z);
  return { heightAt, flat: (p: { lat: number; lng: number }): Flat => { const [x, north] = tools.local([p.lng, p.lat]); return { x, z: -north }; } };
}

export type BallTag = { id: number; label: string; color: string; x: number; y: number; ballX: number; ballY: number };

/** A stat's shots: each wave flies together, then the balls stay down with the players' initials beside them. `seconds` = how long it is on. */
export function startGroupStage(opts: { tools: StageTools; host: HTMLElement; scene: NonNullable<TvStat["scene"]>; seconds: number; water?(p: Flat): boolean; onTags(tags: BallTag[]): void; onDone(): void }): () => void {
  const { tools, host, scene: shown, seconds } = opts, { heightAt, flat } = ground(tools), giveBack = takeCamera(tools);
  const things = new T.Group(); tools.scene.add(things);
  const ballShape = new T.SphereGeometry(1, 24, 16).translate(0, 1, 0), ballLook = new T.MeshPhongMaterial({ color: "#ffffff", specular: "#ffffff", shininess: 90 });
  const looks = new Map<string, LineMaterial>();
  const lookOf = (color: string) => looks.get(color) ?? looks.set(color, new LineMaterial({ color, linewidth: LINE, transparent: true, opacity: 0.95, depthTest: false })).get(color)!;
  const flights = shown.flights.flatMap((f: TvFlight) => {
    const hole = asHoleShots({ ...f.at, fresh: [], order: 0 }), input = shotFlightInput(hole, f.index), shot = hole.shots[f.index];
    if (!input || !shot?.end) return [];
    const start = flat(shotStart(hole, f.index).point), end = flat(shot.end), moving = movingShot({ start, end, input, lie: shot.penalty ? "penalty" : shot.lie, holed: shot.holed }, heightAt, 1, opts.water), { points } = moving;
    const geometry = new LineGeometry(); geometry.setPositions(points.flatMap((p) => [p.x, p.y + 0.06, p.z]));
    const line = new Line2(geometry, lookOf(f.color)); line.visible = false; line.frustumCulled = false; line.renderOrder = 20;
    const ball = new T.Mesh(ballShape, ballLook); ball.visible = false; ball.position.set(end.x, heightAt(end.x, end.z), end.z);
    things.add(line, ball);
    return [{ ...f, start, end, moving, geometry, line, ball, holed: shot.holed === true }];
  });
  // The pin these shots were played to: big enough to find from the sky.
  const flagShape = new T.BufferGeometry().setAttribute("position", new T.Float32BufferAttribute([0, 1, 0, 0, 0.62, 0, 0.55, 0.81, 0], 3));
  const poleShape = new T.CylinderGeometry(0.022, 0.022, 1, 8).translate(0, 0.5, 0), flagLook = new T.MeshBasicMaterial({ color: "#a3202b", side: T.DoubleSide }), poleLook = new T.MeshBasicMaterial({ color: "#fbf8f1" });
  const flag = new T.Group().add(new T.Mesh(poleShape, poleLook), new T.Mesh(flagShape, flagLook)), cup = flat(shown.flights[0].at.pin);
  flag.position.set(cup.x, heightAt(cup.x, cup.z), cup.z); things.add(flag);
  const last = Math.max(0, ...flights.map((f) => f.wave)), waves = last + 1;
  const first = shown.flights[0].at, tee = flat(first.tee), pin = flat(first.pin), aspect = (host.clientWidth || 16) / (host.clientHeight || 9);
  const all = flights.map((f) => f.end), top = shown.view === "green" ? dispersionViews(all, tee, pin, heightAt, tools.camera.fov, aspect) : null;
  // A whole hole: the camera follows the balls down it, one wave at a time (owner 2026-12-31: closer in).
  const views = Array.from({ length: waves }, (_, k) => holeView(flights.filter((f) => f.wave === k).flatMap((f) => [f.start, f.end]), tee, pin, heightAt, tools.camera.fov, aspect));
  // Time for a look around first and at the end; the waves share the middle.
  const lead = 3.2, tail = Math.min(5, seconds * 0.3), each = Math.min(4, (seconds - lead - tail) / waves), fly = each * 0.8;
  let looking: View = { eye: mix(views[0].target, views[0].eye, 1.12), target: views[0].target };
  let clock = 0, before: number | null = null, over = false, sized = "", told = "";
  const stop = tools.onFrame((now) => {
    if (over) return false;
    const gone = before === null ? 0 : Math.min(0.1, (now - before) / 1000); before = now; clock += gone;
    const w = host.clientWidth || 1, h = host.clientHeight || 1;
    if (sized !== `${w}x${h}`) { sized = `${w}x${h}`; for (const l of looks.values()) { l.resolution.set(w, h); l.linewidth = (LINE * h) / 720; } }
    const scale = h / 720, BALL_PX = BALL * scale;
    if (top) { const t = gentle(Math.min(1, clock / seconds)); looking = { eye: mix(top.start.eye, top.end.eye, t), target: mix(top.start.target, top.end.target, t) }; }
    else { const to = views[Math.min(last, Math.max(0, Math.floor((clock - lead) / each)))], ease = 1 - Math.exp(-gone * 1.1); looking = { eye: mix(looking.eye, to.eye, ease), target: mix(looking.target, to.target, ease) }; }
    const { eye, target } = looking;
    lookFrom(tools, { eye, target });
    const perPx = (2 * Math.tan((tools.camera.fov * Math.PI) / 360)) / h;
    // Turned to the camera and never smaller than about 60 px on a 720 picture.
    flag.scale.setScalar(Math.max(2.2, 60 * scale * perPx * tools.camera.position.distanceTo(flag.position)));
    flag.rotation.y = Math.atan2(eye.x - cup.x, eye.z - cup.z);
    const down: typeof flights = [];
    for (const f of flights) {
      const part = Math.min(1, Math.max(0, (clock - lead - f.wave * each) / fly));
      f.line.visible = part > 0;
      f.geometry.instanceCount = part >= 1 ? Infinity : shotAt(f.moving, part * f.moving.seconds).index + 1;
      // Only where each player's ball is now, so a hole of five shots doesn't end in twenty balls.
      const moved = flights.some((g) => g.at === f.at && g.wave > f.wave && clock >= lead + g.wave * each);
      f.ball.visible = part >= 1 && !moved;
      f.ball.scale.setScalar(Math.max(0.03, BALL_PX * perPx * tools.camera.position.distanceTo(f.ball.position)));
      if (f.ball.visible) down.push(f);
    }
    const spots = down.map((f) => { const p = onScreen(eye, target, f.ball.position, tools.camera.fov, w / h); return { f, front: p.front, at: [((p.x + 1) / 2) * w, ((1 - p.y) / 2) * h - BALL_PX] as [number, number] }; }).filter((s) => s.front);
    const tags = placeTags(spots.map((s) => s.at), spots.map((s) => (s.f.label.length > 2 ? TAG_W + 10 : TAG_W) * scale), TAG_H * scale, BALL_PX + 2);
    const list = spots.map((s, i): BallTag => ({ id: flights.indexOf(s.f), label: s.f.label, color: s.f.color, x: Math.round(tags[i][0]), y: Math.round(tags[i][1]), ballX: Math.round(s.at[0]), ballY: Math.round(s.at[1]) }));
    const text = JSON.stringify(list);
    if (text !== told) { told = text; opts.onTags(list); }
    if (clock >= seconds) { over = true; opts.onDone(); }
    return true;
  });
  tools.redraw();
  return () => {
    over = true; stop(); giveBack(); tools.scene.remove(things);
    flights.forEach((f) => f.geometry.dispose()); looks.forEach((l) => l.dispose()); [ballShape, ballLook, flagShape, poleShape, flagLook, poleLook].forEach((x) => x.dispose());
    tools.redraw();
  };
}

/** Flies down holes one after another, tee to green, before play. `lines` = each hole's middle line, tee first. */
export function startFlyover(opts: { tools: StageTools; lines: [number, number][][]; seconds: number; onHole(index: number): void; onDone(): void }): () => void {
  const { tools, lines, seconds } = opts, { heightAt, flat } = ground(tools), giveBack = takeCamera(tools);
  const ways = lines.map((line) => {
    const points = line.map(([lng, lat]) => flat({ lng, lat })), far = points.slice(1).reduce((all, p, i) => [...all, all[i] + Math.hypot(p.x - points[i].x, p.z - points[i].z)], [0]);
    const length = far[far.length - 1] || 1;
    /** The spot `m` meters along, carrying straight on before the tee and past the green. */
    const along = (m: number): Flat => {
      const i = Math.min(points.length - 2, Math.max(0, far.findIndex((f, n) => n > 0 && f >= m) - 1 < 0 ? (m <= 0 ? 0 : points.length - 2) : far.findIndex((f, n) => n > 0 && f >= m) - 1)), part = (m - far[i]) / ((far[i + 1] - far[i]) || 1);
      return { x: points[i].x + (points[i + 1].x - points[i].x) * part, z: points[i].z + (points[i + 1].z - points[i].z) * part };
    };
    return { length, along };
  });
  let hole = 0, clock = 0, before: number | null = null, over = false, height: number | null = null, look: Flat | null = null;
  opts.onHole(0);
  const stop = tools.onFrame((now) => {
    if (over) return false;
    const gone = before === null ? 0 : Math.min(0.1, (now - before) / 1000); before = now; clock += gone;
    if (clock >= seconds) {
      if (hole + 1 >= ways.length) { over = true; opts.onDone(); return false; }
      hole++; clock = 0; height = null; look = null; opts.onHole(hole);
    }
    const { length, along } = ways[hole], t = gentle(Math.min(1, clock / seconds)), at = -70 + (length - 40) * t, eye = along(at), ahead = along(Math.min(length, at + 150));
    // The turn at a dogleg and the ground's bumps are smoothed out.
    const ease = 1 - Math.exp(-gone * 2.2), want = Math.max(heightAt(eye.x, eye.z), heightAt(ahead.x, ahead.z)) + 34 - 12 * t;
    height = height === null ? want : height + (want - height) * ease;
    look = look === null ? ahead : { x: look.x + (ahead.x - look.x) * ease, z: look.z + (ahead.z - look.z) * ease };
    lookFrom(tools, { eye: { x: eye.x, y: height, z: eye.z }, target: { x: look.x, y: heightAt(look.x, look.z), z: look.z } });
    return true;
  });
  tools.redraw();
  return () => { over = true; stop(); giveBack(); tools.redraw(); };
}

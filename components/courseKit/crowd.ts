/**
 * The little people on the ground (owner 2026-12-20; rules and math in lib/courseKit/crowd.ts): standers inside a crowd
 * area, strollers along the walkways. The same body-and-head blocks as the grandstand crowd. A crowd area draws its own
 * standers (two draw calls). ALL the walkers on a course are one pair of draw calls, because walkways that touch are
 * one network and a walker passes from one to the next. They move at a gentle rate (12 pictures a second), so a
 * course with people on it does not have to be redrawn at full speed. Browser only.
 */
import * as T from "three";
import { CROSSING_REACH_M, crossingSpans, crowdRandom, distanceToLine, FOCUS_REACH_M, joinWalkways, measureLine, spotsInside, stepNetworkWalker, walkerCount, type Crossing, type NetworkWalker, type XZ } from "@/lib/courseKit/crowd";
import type { TournamentPart } from "./tournamentParts";

/** `level` shows a share of the people (0 to 1): the crowd turned down for a quiet moment, up for a big one. */
export type CrowdPart = TournamentPart & { people: number; radius: number; level(share: number): void };

const SHIRTS = ["#f4f1e8", "#f4f1e8", "#e9dcc0", "#1f3a5f", "#7fb2d9", "#b3262b", "#500001", "#2f6b4a", "#e7a3b5", "#e3c24a", "#8a8d91", "#20242b"];
const SKIN = ["#e8c4a0", "#d6a57c", "#b07a52", "#7a4e33"];
/** Seconds between the walkers' own pictures, and between the standers' (who only shift their weight). */
const STEP = 1 / 12, STAND_STEP = 0.5;

/** A pair of instanced meshes (bodies and heads) for up to `count` people, with shirts and builds from `random`. */
function people(count: number, random: () => number) {
  const unit = new T.BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
  const cloth = new T.MeshStandardMaterial({ roughness: 0.9 }), face = new T.MeshStandardMaterial({ roughness: 0.9 });
  const bodies = new T.InstancedMesh(unit, cloth, Math.max(1, count)), heads = new T.InstancedMesh(unit, face, Math.max(1, count));
  const builds: { wide: number; tall: number }[] = [], paint = new T.Color(), dummy = new T.Object3D();
  for (const mesh of [bodies, heads]) { mesh.count = count; mesh.receiveShadow = true; mesh.raycast = () => {}; } // people are never clicked
  for (let i = 0; i < count; i++) {
    builds.push({ wide: 0.36 + random() * 0.08, tall: 1.28 + random() * 0.2 });
    bodies.setColorAt(i, paint.set(SHIRTS[Math.floor(random() * SHIRTS.length)])); heads.setColorAt(i, paint.set(SKIN[Math.floor(random() * SKIN.length)]));
  }
  if (bodies.instanceColor) bodies.instanceColor.needsUpdate = true;
  if (heads.instanceColor) heads.instanceColor.needsUpdate = true;
  return {
    bodies, heads,
    /** Person `i` standing at a spot, turned `yaw`, at `shown` of full size (0 hides it). */
    stand(i: number, x: number, y: number, z: number, yaw: number, shown: number) {
      const b = builds[i];
      dummy.position.set(x, y, z); dummy.rotation.set(0, yaw, 0); dummy.scale.set(b.wide * shown, b.tall * shown, 0.26 * shown); dummy.updateMatrix(); bodies.setMatrixAt(i, dummy.matrix);
      dummy.position.set(x, y + (b.tall + 0.02) * shown, z); dummy.scale.set(0.2 * shown, 0.22 * shown, 0.21 * shown); dummy.updateMatrix(); heads.setMatrixAt(i, dummy.matrix);
    },
    flush() { bodies.instanceMatrix.needsUpdate = true; heads.instanceMatrix.needsUpdate = true; },
    dispose() { bodies.dispose(); heads.dispose(); unit.dispose(); cloth.dispose(); face.dispose(); },
  };
}

/**
 * One crowd area (its standers) or one walkway (only its gold outline: the walkers belong to the whole course, see
 * createWalkerCrowd). `points` are in the course's own flat coordinates.
 */
export function createCrowdPart(
  kind: "crowd_area" | "walkway", points: XZ[],
  o: { widthM: number; people: number; seed: number; outline?: boolean | "dim"; crossings?: number[] },
  heightAt: (x: number, z: number) => number,
): CrowdPart {
  const group = new T.Group(); group.name = `tournament-${kind}`;
  const random = crowdRandom(o.seed), geometries: T.BufferGeometry[] = [], materials: T.Material[] = [];
  const xs = points.map((p) => p.x), zs = points.map((p) => p.z);
  const mid = { x: points.length ? (Math.min(...xs) + Math.max(...xs)) / 2 : 0, z: points.length ? (Math.min(...zs) + Math.max(...zs)) / 2 : 0 };
  const radius = (points.length ? Math.hypot(Math.max(...xs) - Math.min(...xs), Math.max(...zs) - Math.min(...zs)) / 2 : 0) + o.widthM + 3;

  // Standers keep their spot and turn a little.
  const standers = kind === "crowd_area" ? spotsInside(points, o.people, random).map((p) => ({ ...p, y: heightAt(p.x, p.z), yaw: random() * Math.PI * 2, phase: random() * Math.PI * 2 })) : [];
  const count = standers.length, crowd = people(count, random);
  for (const mesh of [crowd.bodies, crowd.heads]) {
    mesh.boundingSphere = new T.Sphere(new T.Vector3(mid.x, heightAt(mid.x, mid.z), mid.z), radius + 4);
    group.add(mesh);
  }
  const pose = (seconds: number) => { standers.forEach((p, i) => crowd.stand(i, p.x, p.y, p.z, p.yaw + Math.sin(seconds * 0.35 + p.phase) * 0.3, 1)); crowd.flush(); };
  pose(0);

  // While building: an outline of where people may be (bright gold for the picked one, fainter for the rest), a dot on
  // every point of the picked one, and a walkway's crossings in red.
  if (o.outline && points.length) {
    const bright = o.outline === true, faint = bright ? 1 : 0.55;
    const gold = new T.LineBasicMaterial({ color: "#e8c66a", depthTest: false, transparent: true, opacity: faint }), dot = new T.MeshBasicMaterial({ color: "#e8c66a", depthTest: false, transparent: true, opacity: faint });
    const red = new T.LineBasicMaterial({ color: "#ff4a3d", depthTest: false, transparent: true });
    materials.push(gold, dot, red);
    const up = (p: XZ) => new T.Vector3(p.x, heightAt(p.x, p.z) + 0.35, p.z);
    const lines: XZ[][] = [];
    if (kind === "crowd_area") lines.push(points.length >= 3 ? [...points, points[0]] : points);
    else if (points.length >= 2) {
      // The walkway's two edges and the line itself, following the ground.
      const line = measureLine(points), steps = Math.max(2, Math.ceil(line.length / 4));
      for (const side of [-o.widthM, 0, o.widthM]) lines.push(Array.from({ length: steps + 1 }, (_, i) => { const at = line.at((line.length * i) / steps); return { x: at.x + at.dz * side, z: at.z - at.dx * side }; }));
    }
    for (const path of lines) {
      const geometry = new T.BufferGeometry().setFromPoints(path.map(up)); geometries.push(geometry);
      const drawn = new T.Line(geometry, gold); drawn.renderOrder = 21; drawn.frustumCulled = false; drawn.raycast = () => {}; group.add(drawn);
    }
    // Crossings: the walkway's edges and middle again in red over each one, with a red bar across each end.
    if (kind === "walkway" && points.length >= 2) {
      const line = measureLine(points);
      for (const span of crossingSpans(points, o.crossings ?? [])) {
        const steps = Math.max(1, Math.ceil((span.to - span.from) / 3)), paths: XZ[][] = [];
        for (const side of [-o.widthM, 0, o.widthM]) paths.push(Array.from({ length: steps + 1 }, (_, i) => { const at = line.at(span.from + ((span.to - span.from) * i) / steps); return { x: at.x + at.dz * side, z: at.z - at.dx * side }; }));
        for (const along of [span.from, span.to]) { const at = line.at(along); paths.push([-o.widthM, o.widthM].map((side) => ({ x: at.x + at.dz * side, z: at.z - at.dx * side }))); }
        for (const path of paths) {
          const geometry = new T.BufferGeometry().setFromPoints(path.map((p) => { const v = up(p); v.y += 0.12; return v; })); geometries.push(geometry);
          const drawn = new T.Line(geometry, red); drawn.renderOrder = 23; drawn.frustumCulled = false; drawn.raycast = () => {}; group.add(drawn);
        }
      }
    }
    // The picked one shows its points; the two ends of a walkway get a bigger dot (they are what joins onto another walkway).
    const ball = new T.SphereGeometry(0.45, 10, 8); geometries.push(ball);
    points.forEach((p, i) => {
      const end = kind === "walkway" && (i === 0 || i === points.length - 1);
      if (!bright && !end) return;
      const m = new T.Mesh(ball, dot); m.position.copy(up(p)); if (end) m.scale.setScalar(2); m.renderOrder = 22; m.raycast = () => {}; group.add(m);
    });
  }

  let last = -1;
  return {
    group, people: count, radius,
    level(share) { const n = Math.round(count * Math.max(0, Math.min(1, share))); crowd.bodies.count = n; crowd.heads.count = n; },
    /** Lets the standers shift a little. True when it changed the picture (four times a second: thousands may be standing). */
    tick(seconds) {
      if (count === 0 || !group.visible) return false;
      if (last < 0) { last = seconds; return false; }
      if (seconds - last < STAND_STEP) return false;
      last = seconds;
      pose(seconds);
      return true;
    },
    dispose() { crowd.dispose(); geometries.forEach((g) => g.dispose()); materials.forEach((m) => m.dispose()); group.clear(); },
  };
}

/**
 * Every walker on the course. Walkways that touch are one network (a walker carries on from one onto the next);
 * a loose end is where people leave the picture and arrive. `focus` draws only the walkers near the hole being looked
 * at, so the walkways never have to be drawn hole by hole; `level` turns the crowd down or up.
 */
export function createWalkerCrowd(heightAt: (x: number, z: number) => number) {
  const group = new T.Group(); group.name = "tournament-walkers";
  let crowd: ReturnType<typeof people> | null = null, walkers: NetworkWalker[] = [];
  let lines: ReturnType<typeof measureLine>[] = [], lengths: number[] = [], widths: number[] = [], links: ReturnType<typeof joinWalkways> = [];
  // Crossings per walkway, and the lines of the holes where shots are being hit right now (their crossings are closed).
  let gates: Crossing[][] = [], playing: XZ[][] = [];
  let share = 1, focusLine: XZ[] | null = null, last = -1;
  function shutGates() {
    gates.forEach((list, i) => list.forEach((gate) => {
      const at = lines[i].at((gate.from + gate.to) / 2);
      gate.closed = playing.some((hole) => distanceToLine(hole, at) <= CROSSING_REACH_M);
    }));
  }
  const random = crowdRandom(20261220);

  function pose(seconds: number, stepped: number) {
    if (!crowd) return;
    const active = Math.round(walkers.length * share);
    walkers.forEach((w, i) => {
      const shown = stepNetworkWalker(w, lengths, links, stepped, random, gates);
      if (i >= active) { crowd!.stand(i, 0, 0, 0, 0, 0); return; }
      const at = lines[w.line].at(w.along), side = Math.max(-widths[w.line], Math.min(widths[w.line], w.side));
      // Left of the heading (dx, dz) is (dz, -dx); a walker keeps to its own side of the line.
      const x = at.x + at.dz * side, z = at.z - at.dx * side;
      if (focusLine && distanceToLine(focusLine, { x, z }) > FOCUS_REACH_M) { crowd!.stand(i, 0, 0, 0, 0, 0); return; }
      // Someone held at a closed crossing stands still (no walking bob), still facing the way they were going.
      crowd!.stand(i, x, heightAt(x, z) + (w.waiting ? 0 : Math.abs(Math.sin(seconds * 5.5 * w.speed + w.phase)) * 0.045), z, Math.atan2(at.dx * w.way, at.dz * w.way), shown);
    });
    crowd.flush();
  }
  return {
    group,
    get people() { return walkers.length; },
    /** Builds the walkers again from the walkways as they are now. `budget` = the most walkers the course may show. */
    rebuild(walkways: { points: XZ[]; widthM: number; people: number; crossings?: number[] }[], budget: number) {
      if (crowd) { group.remove(crowd.bodies, crowd.heads); crowd.dispose(); crowd = null; }
      const usable = walkways.filter((w) => w.points.length >= 2);
      lines = usable.map((w) => measureLine(w.points)); lengths = lines.map((l) => l.length); widths = usable.map((w) => w.widthM);
      links = joinWalkways(usable.map((w) => w.points));
      gates = usable.map((w) => crossingSpans(w.points, w.crossings ?? [])); shutGates();
      const asked = usable.map((w, i) => walkerCount(lengths[i], w.people)), total = asked.reduce((a, b) => a + b, 0), cut = total > budget && total > 0 ? Math.max(0, budget) / total : 1;
      const seeded = crowdRandom(7 + usable.length * 131 + Math.round(lengths.reduce((a, b) => a + b, 0)));
      walkers = [];
      usable.forEach((w, line) => {
        for (let k = Math.floor(asked[line] * cut); k > 0; k--) walkers.push({ line, along: seeded() * lengths[line], side: (seeded() * 2 - 1) * w.widthM, way: seeded() < 0.5 ? 1 : -1, speed: 0.85 + seeded() * 0.5, phase: seeded() * Math.PI * 2 });
      });
      // Shuffled, so turning the crowd down thins every walkway evenly.
      for (let i = walkers.length - 1; i > 0; i--) { const j = Math.floor(seeded() * (i + 1)); [walkers[i], walkers[j]] = [walkers[j], walkers[i]]; }
      if (!walkers.length) return;
      crowd = people(walkers.length, seeded);
      for (const mesh of [crowd.bodies, crowd.heads]) { mesh.frustumCulled = false; group.add(mesh); } // spread over the whole course
      pose(0, 0);
    },
    level(next: number) { share = Math.max(0, Math.min(1, next)); pose(Math.max(0, last), 0); },
    focus(line: XZ[] | null) { focusLine = line && line.length >= 2 ? line : null; pose(Math.max(0, last), 0); },
    /** The lines of the holes where shots are being hit right now: every crossing on those holes is closed. */
    inPlay(holes: XZ[][]) { playing = holes.filter((h) => h.length >= 2); shutGates(); },
    /** Moves the walkers on. True when it changed the picture (about 20 times a second, never more). */
    tick(seconds: number) {
      if (!crowd || walkers.length === 0 || share <= 0) return false;
      if (last < 0) { last = seconds; return false; }
      const gone = seconds - last;
      if (gone < STEP) return false;
      last = seconds;
      pose(seconds, Math.min(gone, 0.5));
      return true;
    },
    dispose() { if (crowd) crowd.dispose(); crowd = null; walkers = []; group.clear(); },
  };
}

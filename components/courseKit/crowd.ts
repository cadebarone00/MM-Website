/**
 * The little people on the ground (owner 2026-12-20; rules and math in lib/courseKit/crowd.ts): standers inside a crowd
 * area, strollers along a walkway. The same body-and-head blocks as the grandstand crowd, two draw calls per area or
 * walkway however many people are in it. They move at a gentle rate (about 20 pictures a second), so a course with
 * people on it does not have to be redrawn at full speed. Browser only.
 */
import * as T from "three";
import { crowdRandom, measureLine, spotsInside, startWalkers, stepWalker, type Walker, type XZ } from "@/lib/courseKit/crowd";
import type { TournamentPart } from "./tournamentParts";

export type CrowdPart = TournamentPart & { people: number; radius: number };

const SHIRTS = ["#f4f1e8", "#f4f1e8", "#e9dcc0", "#1f3a5f", "#7fb2d9", "#b3262b", "#500001", "#2f6b4a", "#e7a3b5", "#e3c24a", "#8a8d91", "#20242b"];
const SKIN = ["#e8c4a0", "#d6a57c", "#b07a52", "#7a4e33"];
/** Seconds between the crowd's own pictures. */
const STEP = 0.05;

export function createCrowdPart(
  kind: "crowd_area" | "walkway", points: XZ[],
  o: { widthM: number; people: number; seed: number; outline?: boolean },
  heightAt: (x: number, z: number) => number,
): CrowdPart {
  const group = new T.Group(); group.name = `tournament-${kind}`;
  const random = crowdRandom(o.seed), geometries: T.BufferGeometry[] = [], materials: T.Material[] = [];
  const xs = points.map((p) => p.x), zs = points.map((p) => p.z);
  const mid = { x: points.length ? (Math.min(...xs) + Math.max(...xs)) / 2 : 0, z: points.length ? (Math.min(...zs) + Math.max(...zs)) / 2 : 0 };
  const radius = (points.length ? Math.hypot(Math.max(...xs) - Math.min(...xs), Math.max(...zs) - Math.min(...zs)) / 2 : 0) + o.widthM + 3;

  // Who is here. Standers keep their spot and turn a little; walkers move along the line.
  const line = measureLine(points);
  const standers = kind === "crowd_area" ? spotsInside(points, o.people, random).map((p) => ({ ...p, y: heightAt(p.x, p.z), yaw: random() * Math.PI * 2, phase: random() * Math.PI * 2 })) : [];
  const walkers: Walker[] = kind === "walkway" && points.length >= 2 ? startWalkers(line.length, o.widthM, o.people, random) : [];
  const count = standers.length + walkers.length;

  const unit = new T.BoxGeometry(1, 1, 1).translate(0, 0.5, 0); geometries.push(unit);
  const cloth = new T.MeshStandardMaterial({ roughness: 0.9 }), face = new T.MeshStandardMaterial({ roughness: 0.9 }); materials.push(cloth, face);
  const bodies = new T.InstancedMesh(unit, cloth, Math.max(1, count)), heads = new T.InstancedMesh(unit, face, Math.max(1, count));
  const builds: { wide: number; tall: number }[] = [], paint = new T.Color(), dummy = new T.Object3D();
  for (const mesh of [bodies, heads]) {
    mesh.count = count; mesh.receiveShadow = true;
    mesh.raycast = () => {};                                          // people are never clicked: an area is picked from the list
    mesh.boundingSphere = new T.Sphere(new T.Vector3(mid.x, heightAt(mid.x, mid.z), mid.z), radius + 4); // fixed: walkers never leave it
    group.add(mesh);
  }
  for (let i = 0; i < count; i++) {
    builds.push({ wide: 0.36 + random() * 0.08, tall: 1.28 + random() * 0.2 });
    bodies.setColorAt(i, paint.set(SHIRTS[Math.floor(random() * SHIRTS.length)])); heads.setColorAt(i, paint.set(SKIN[Math.floor(random() * SKIN.length)]));
  }
  function stand(i: number, x: number, y: number, z: number, yaw: number, shown: number) {
    const b = builds[i];
    dummy.position.set(x, y, z); dummy.rotation.set(0, yaw, 0); dummy.scale.set(b.wide * shown, b.tall * shown, 0.26 * shown); dummy.updateMatrix(); bodies.setMatrixAt(i, dummy.matrix);
    dummy.position.set(x, y + (b.tall + 0.02) * shown, z); dummy.scale.set(0.2 * shown, 0.22 * shown, 0.21 * shown); dummy.updateMatrix(); heads.setMatrixAt(i, dummy.matrix);
  }
  function pose(seconds: number, stepped: number) {
    standers.forEach((p, i) => stand(i, p.x, p.y, p.z, p.yaw + Math.sin(seconds * 0.35 + p.phase) * 0.3, 1));
    walkers.forEach((w, k) => {
      const shown = stepWalker(w, line.length, stepped), at = line.at(w.along);
      // Left of the heading (dx, dz) is (dz, -dx); a walker keeps to its own side of the line.
      const x = at.x + at.dz * w.side, z = at.z - at.dx * w.side;
      stand(standers.length + k, x, heightAt(x, z) + Math.abs(Math.sin(seconds * 5.5 * w.speed + w.phase)) * 0.045, z, Math.atan2(at.dx * w.way, at.dz * w.way), shown);
    });
    bodies.instanceMatrix.needsUpdate = true; heads.instanceMatrix.needsUpdate = true;
  }
  pose(0, 0);
  if (bodies.instanceColor) bodies.instanceColor.needsUpdate = true;
  if (heads.instanceColor) heads.instanceColor.needsUpdate = true;

  // While it is being drawn or is picked: a gold outline of where people may be, and a dot on every point.
  if (o.outline && points.length) {
    const gold = new T.LineBasicMaterial({ color: "#e8c66a", depthTest: false, transparent: true }), dot = new T.MeshBasicMaterial({ color: "#e8c66a", depthTest: false, transparent: true });
    materials.push(gold, dot);
    const up = (p: XZ) => new T.Vector3(p.x, heightAt(p.x, p.z) + 0.35, p.z);
    const lines: XZ[][] = [];
    if (kind === "crowd_area") lines.push(points.length >= 3 ? [...points, points[0]] : points);
    else if (points.length >= 2) {
      // The walkway's two edges, a few meters apart along the line, plus the line itself.
      const steps = Math.max(2, Math.ceil(line.length / 4));
      for (const side of [-o.widthM, 0, o.widthM]) lines.push(Array.from({ length: steps + 1 }, (_, i) => { const at = line.at((line.length * i) / steps); return { x: at.x + at.dz * side, z: at.z - at.dx * side }; }));
    }
    for (const path of lines) {
      const geometry = new T.BufferGeometry().setFromPoints(path.map(up)); geometries.push(geometry);
      const drawn = new T.Line(geometry, gold); drawn.renderOrder = 21; drawn.frustumCulled = false; drawn.raycast = () => {}; group.add(drawn);
    }
    const ball = new T.SphereGeometry(0.45, 10, 8); geometries.push(ball);
    for (const p of points) { const m = new T.Mesh(ball, dot); m.position.copy(up(p)); m.renderOrder = 22; m.raycast = () => {}; group.add(m); }
  }

  let last = -1;
  return {
    group, people: count, radius,
    /** Moves the people on. True when it changed the picture (about 20 times a second, never more). */
    tick(seconds) {
      if (count === 0) return false;
      if (last < 0) { last = seconds; return false; }
      const gone = seconds - last;
      if (gone < STEP) return false;
      last = seconds;
      pose(seconds, Math.min(gone, 0.5));
      return true;
    },
    dispose() { bodies.dispose(); heads.dispose(); geometries.forEach((g) => g.dispose()); materials.forEach((m) => m.dispose()); group.clear(); },
  };
}

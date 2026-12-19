import * as T from "three";
import type { XY } from "@/lib/courseKit/model";
import type { Putt } from "@/lib/courseKit/putt";
import type { HeightAt } from "@/lib/courseKit/terrain";

/** A golf ball is 1.68 in across. The cup is 4 in deep (see pins.ts). */
const BALL_RADIUS = .02134, CUP_DEPTH = .1;
/** The ball waits this long at its spot before the stroke, so the camera can settle behind it. */
const PUTT_LEAD_IN_S = 1.3;
const DROP_S = .26;

/**
 * The ball for a holed putt: it waits, rolls along the solved line on the real surface, then drops into the cup.
 * The part of the ball below the rim is drawn the same way as the inside of the cup (only within the opening's mark),
 * so it can be seen going down.
 */
export function createPuttView() {
  const group = new T.Group(); group.name = "putt"; group.visible = false;
  const geometry = new T.SphereGeometry(BALL_RADIUS, 20, 14);
  const material = new T.MeshStandardMaterial({ color: "#ffffff", roughness: .35, emissive: "#ffffff", emissiveIntensity: .22 });
  const sunkMaterial = new T.MeshBasicMaterial({ color: "#dfe6e6", depthTest: false, depthWrite: false, stencilWrite: true, stencilRef: 2, stencilFuncMask: 2, stencilWriteMask: 0, stencilFunc: T.EqualStencilFunc });
  const shadowMaterial = new T.MeshBasicMaterial({ color: "#0c1a10", transparent: true, opacity: .32, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
  const ball = new T.Mesh(geometry, material), sunk = new T.Mesh(geometry, sunkMaterial), shadow = new T.Mesh(new T.CircleGeometry(BALL_RADIUS * 1.25, 16).rotateX(-Math.PI / 2), shadowMaterial);
  sunk.renderOrder = 9; ball.castShadow = false;
  group.add(shadow, ball, sunk);
  let putt: Putt | null = null, surface: HeightAt = () => 0, startedAt = 0, index = 0;
  const axis = new T.Vector3(), turn = new T.Quaternion(), last = new T.Vector3();

  function begin(next: Putt, on: HeightAt, now: number) {
    putt = next; surface = on; startedAt = now; index = 0; group.visible = true; ball.quaternion.identity();
    const first = next.path[0]; last.set(first.x, 0, first.z);
  }
  /** Moves the ball to where it is at `now`. Returns where it is on the ground, and whether the roll is over. */
  function tick(now: number): { at: XY; rolling: boolean; done: boolean } | null {
    if (!putt) return null;
    const path = putt.path, t = (now - startedAt) / 1000 - PUTT_LEAD_IN_S, end = path[path.length - 1];
    let x = path[0].x, z = path[0].z;
    if (t >= putt.duration) { x = end.x; z = end.z; }
    else if (t > 0) {
      while (index < path.length - 2 && path[index + 1].t <= t) index++;
      const a = path[index], b = path[index + 1], share = Math.max(0, Math.min(1, (t - a.t) / (b.t - a.t || 1)));
      x = a.x + (b.x - a.x) * share; z = a.z + (b.z - a.z) * share;
    }
    // Rolling: the ball turns about the line across its travel, one full turn per circumference.
    const dx = x - last.x, dz = z - last.z, moved = Math.hypot(dx, dz);
    if (moved > 1e-6) { axis.set(dz, 0, -dx).normalize(); turn.setFromAxisAngle(axis, moved / BALL_RADIUS); ball.quaternion.premultiply(turn); last.set(x, 0, z); }
    const ground = surface(x, z), fall = Math.max(0, Math.min(1, (t - putt.duration) / DROP_S));
    const y = ground + BALL_RADIUS - fall * fall * (CUP_DEPTH - .004);
    ball.position.set(x, y, z); sunk.position.copy(ball.position); sunk.quaternion.copy(ball.quaternion);
    sunk.visible = fall > 0; shadow.visible = fall === 0;
    shadow.position.set(x, ground + .004, z);
    return { at: { x, z }, rolling: t > 0 && t < putt.duration, done: t >= putt.duration + DROP_S };
  }
  return {
    group, begin, tick,
    restart(now: number) { if (putt) begin(putt, surface, now); },
    clear() { putt = null; group.visible = false; },
    get active() { return putt !== null; },
    dispose() { geometry.dispose(); shadow.geometry.dispose(); material.dispose(); sunkMaterial.dispose(); shadowMaterial.dispose(); },
  };
}

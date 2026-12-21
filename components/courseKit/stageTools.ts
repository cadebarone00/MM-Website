import * as T from "three";
import type { OrbitControls } from "three/addons/controls/OrbitControls.js";
import type { CourseView } from "@/lib/platform/golfGps/courseMap/courseView";
import type { Position } from "@/lib/platform/golfGps/courseMap/features";
import type { Structure, TournamentOptions } from "@/lib/courseKit/tournament";
import { solvePutt } from "@/lib/courseKit/putt";
import type { createTournament } from "./tournamentRenderer";
import { createPuttView } from "./puttView";
// Types only: renderer.ts imports this file at run time, so this side must never import renderer.ts at run time.
import type { CourseRenderer, TournamentEdit, TournamentEditHandlers } from "./renderer";

export type XZ = { x: number; z: number };

/**
 * Everything the piece editing and the putt test need from a 3D view. The course kit is one such view; another
 * scene can be one too, so the same tools work on both.
 */
export type StageWorld = {
  host: HTMLElement; canvas: HTMLCanvasElement; scene: T.Scene; camera: T.PerspectiveCamera; controls: OrbitControls;
  view: CourseView;
  project(p: Position): XZ; unproject(p: XZ): Position;
  /** Where pieces stand. Read each time: the kit swaps its ground per hole. */
  heightAt(x: number, z: number): number;
  /** Top of the putting surface. */
  greenSurface(x: number, z: number): number;
  /** Exact spot the ray meets the ground, or null when it misses it. */
  groundSpot(ray: T.Raycaster): XZ | null;
  /** Is this spot on ground a piece may stand on? Absent = everywhere (the course kit). */
  onGround?(at: XZ): boolean;
  /** Which way a piece dropped at `at` turns, in degrees as the kit turns pieces (atan2(dx, dz), z = minus north): a target due south is 0, east 90, north 180, west 270. */
  facingDeg(at: XZ): number;
  pinSpots: XZ[];
  pins: { pull(index: number): void };
  /** Move the view (the world animates it its own way). */
  flyTo(position: T.Vector3, target: T.Vector3): void;
  /** True while the world's own camera move is running. */
  flying(): boolean;
  /** Something in the scene changed: update shadows and draw. */
  changed(): void;
  reducedMotion: boolean;
};

export type CourseStage = Pick<CourseRenderer, "setHole" | "setTournament" | "tournamentEdit" | "setPuttTest" | "replayPutt" | "dispose">;

type Tournament = Awaited<ReturnType<typeof createTournament>>;

/**
 * The Tournament Builder's hands on the 3D view (click a placed piece to pick it, drag the picked one over the ground,
 * click bare ground to place) and the putt test (click a green, and a ball rolls from there into the cup).
 */
export function createStageTools(world: StageWorld): {
  tournamentEdit: TournamentEdit;
  setTournament(options?: TournamentOptions): Promise<void>;
  setPuttTest(on: boolean): void;
  replayPutt(): void;
  /** Per frame. True when something is moving and a draw is needed. */
  tick(now: number): boolean;
  /** The ground under the pieces changed (kit: another hole). Re-places the ring and ends a putt. */
  reground(): void;
  /** The user grabbed the view: stop following the ball. */
  released(): void;
  dispose(): void;
} {
  const { host, canvas, scene, camera, controls } = world;
  // Always ask the world: its ground can be swapped at any time, so its functions are never kept.
  const heightAt = (x: number, z: number) => world.heightAt(x, z);
  const greenSurface = (x: number, z: number) => world.greenSurface(x, z);
  let disposed = false;

  // ---- The tournament in the scene.
  let tournament: Tournament | null = null;
  let tournamentRequest = 0;
  /** Settles when the tournament asked for last is in the scene (or failed), so a piece placed meanwhile waits for it. */
  let tournamentLoading: Promise<void> = Promise.resolve();
  function setTournament(options?: TournamentOptions) {
    const run = loadTournament(options);
    tournamentLoading = run.then(showRing, () => {});
    return run;
  }
  // Walking people: how much of the crowd is shown, and the hole whose people are drawn (both outlive a rebuild).
  let crowdShare = 1, focusLine: XZ[] | null = null, playLines: XZ[][] = [], throughSpot: XZ | null = null;
  let boardPage: Parameters<TournamentEdit["boardShows"]>[0] = null;
  const holeLine = (hole: number): XZ[] => {
    const feature = world.view.holes.find((h) => h.number === hole)?.features.find((f) => f.kind === "hole_line" && f.geometry.type === "LineString");
    return feature?.geometry.type === "LineString" ? feature.geometry.coordinates.map((p) => world.project(p)) : [];
  };
  async function loadTournament(options?: TournamentOptions) {
    const request = ++tournamentRequest;
    if (tournament) { scene.remove(tournament.group); tournament.dispose(); tournament = null; world.changed(); }
    host.dataset.tournament = "0";
    if (!options || disposed) return;
    const { createTournament } = await import("./tournamentRenderer");
    if (disposed || request !== tournamentRequest) return;
    const built = await createTournament(world.view, options, world.project, heightAt);
    if (disposed || request !== tournamentRequest) { built.dispose(); return; }
    tournament = built;
    built.crowdLevel(crowdShare); built.focus(focusLine); built.inPlay(playLines); built.seeThrough(throughSpot); built.boardShows(boardPage);
    scene.add(built.group);
    world.changed();
    host.dataset.tournament = String(built.count);
  }

  // ---- Putt test: click a green, and a ball rolls from there into the cup on the real slopes.
  const puttView = createPuttView();
  scene.add(puttView.group);
  let puttOn = false, following = false, puttCup: XZ | null = null, pressed: { x: number; y: number } | null = null;
  const ray = new T.Raycaster(), pointer = new T.Vector2(), behind = new T.Vector3(), wanted = new T.Vector3();
  /** Behind the ball, low, looking at the cup: where a player would crouch to read it. */
  function puttCamera(ball: XZ, cup: XZ, out: T.Vector3) {
    behind.set(ball.x - cup.x, 0, ball.z - cup.z);
    const far = behind.length() || 1;
    behind.multiplyScalar(1 / far);
    const back = Math.min(4.2, Math.max(2.4, far * .35));
    return out.set(ball.x + behind.x * back, greenSurface(ball.x, ball.z) + 1.05 + back * .12, ball.z + behind.z * back);
  }
  function startPutt(from: XZ, cupIndex: number, now: number) {
    const cup = world.pinSpots[cupIndex];
    puttCup = cup;
    world.pins.pull(cupIndex);
    puttView.begin(solvePutt(greenSurface, from, cup), greenSurface, now);
    settleBehind(from, cup);
  }
  function settleBehind(from: XZ, cup: XZ) {
    controls.autoRotate = false;
    following = true;
    const target = new T.Vector3(cup.x, greenSurface(cup.x, cup.z), cup.z), to = puttCamera(from, cup, new T.Vector3());
    // The world flies there its own way (and jumps straight there when motion is reduced).
    world.flyTo(to, target);
  }
  function endPutt() { puttView.clear(); world.pins.pull(-1); puttCup = null; following = false; }

  // ---- Tournament Builder: click a placed piece to pick it, drag the picked one over the ground, click bare ground to place.
  let edit: TournamentEditHandlers | null = null, picked: string | null = null;
  let drag: { id: string; dx: number; dz: number; moved: boolean; structure: Structure } | null = null;
  const ringMaterial = new T.MeshBasicMaterial({ color: "#e8c66a", transparent: true, opacity: .95, depthTest: false, side: T.DoubleSide });
  const ring = new T.Mesh(new T.RingGeometry(.975, 1, 96).rotateX(-Math.PI / 2), ringMaterial);
  ring.name = "picked-ring"; ring.renderOrder = 20; ring.visible = false;
  scene.add(ring);
  /** The gold ring on the ground around the picked piece. Also keeps the page's piece count current. */
  function showRing() {
    const spot = edit && picked ? tournament?.spot(picked) : null;
    ring.visible = !!spot;
    if (spot) {
      const r = spot.radius + 1.5;
      ring.scale.set(r, 1, r);
      ring.position.set(spot.x, heightAt(spot.x, spot.z) + .25, spot.z);
    }
    host.dataset.tournament = String(tournament?.count ?? 0);
    host.dataset.picked = spot && picked ? picked : "";
  }
  function aim(e: PointerEvent) {
    const box = canvas.getBoundingClientRect();
    pointer.set((e.clientX - box.left) / box.width * 2 - 1, -((e.clientY - box.top) / box.height) * 2 + 1);
    ray.setFromCamera(pointer, camera);
  }
  const level = new T.Plane(new T.Vector3(0, 1, 0), 0), levelHit = new T.Vector3();
  /** Where the pointer meets the ground, found on level planes at the ground's own height: cheap enough for every mouse move. */
  function groundUnder(startY: number) {
    let y = startY;
    for (let i = 0; i < 4; i++) {
      level.constant = -y;
      if (!ray.ray.intersectPlane(level, levelHit)) return null;
      y = heightAt(levelHit.x, levelHit.z);
    }
    return { x: levelHit.x, z: levelHit.z };
  }
  /** A spot a piece may use, or null off the world's ground (the level plane goes on past the ground's edge). */
  const usable = (at: XZ | null) => at && (!world.onGround || world.onGround(at)) ? at : null;
  function pieceUnder() {
    const hit = tournament ? ray.intersectObject(tournament.group, true)[0] : undefined;
    return hit && tournament ? tournament.idOf(hit.object) : null;
  }
  function endDrag(e: PointerEvent) {
    const done = drag;
    drag = null;
    controls.enabled = true;
    if (done && canvas.hasPointerCapture(e.pointerId)) canvas.releasePointerCapture(e.pointerId);
    return done;
  }
  function down(e: PointerEvent) {
    pressed = { x: e.clientX, y: e.clientY };
    if (!edit || !tournament || !picked) return;
    aim(e);
    if (pieceUnder() !== picked) return;
    const spot = tournament.spot(picked), structure = tournament.structureOf(picked);
    if (!spot || !structure) return;
    const at = usable(groundUnder(heightAt(spot.x, spot.z)));
    if (!at) return;
    // Holding the picked piece: the view stays still and the piece follows the pointer.
    drag = { id: picked, dx: spot.x - at.x, dz: spot.z - at.z, moved: false, structure };
    controls.enabled = false;
    canvas.setPointerCapture(e.pointerId);
  }
  function move(e: PointerEvent) {
    if (!drag || !pressed || !tournament) return;
    if (!drag.moved && Math.hypot(e.clientX - pressed.x, e.clientY - pressed.y) <= 5) return;
    const spot = tournament.spot(drag.id);
    aim(e);
    const at = groundUnder(spot ? heightAt(spot.x, spot.z) : 0);
    if (!at) return;   // off the ground: the piece stays where it last was
    // Where the piece itself would stand (the pointer plus the grab offset) must be on the world's ground too.
    const to = usable({ x: at.x + drag.dx, z: at.z + drag.dz });
    if (!to) return;
    drag.moved = true;
    drag.structure = { ...drag.structure, position: world.unproject(to) };
    tournament.preview(drag.structure);
    showRing();
  }
  function cancel(e: PointerEvent) {
    const done = endDrag(e);
    pressed = null;
    if (done?.moved) {
      const built = tournament?.structureOf(done.id);
      if (built) tournament?.preview(built);
      showRing();
    }
  }
  function up(e: PointerEvent) {
    const was = pressed, done = endDrag(e);
    pressed = null;
    if (done?.moved) { edit?.onMove(done.id, done.structure.position); return; }
    if (!was || Math.hypot(e.clientX - was.x, e.clientY - was.y) > 5) return;   // a drag is looking around, not a click
    if (edit) {
      aim(e);
      const id = pieceUnder();
      if (id) { edit.onPick(id); return; }
      const at = usable(world.groundSpot(ray) ?? groundUnder(0));
      if (!at) return;   // off the ground: nothing is placed
      edit.onGround(world.unproject(at), world.facingDeg(at));
      return;
    }
    if (!puttOn) return;
    aim(e);
    const hit = world.groundSpot(ray);
    if (!hit) return;
    // The nearest cup, if the click is anywhere around its green.
    let nearest = -1, gap = 45;
    world.pinSpots.forEach((p, i) => { const d = Math.hypot(p.x - hit.x, p.z - hit.z); if (d < gap) { gap = d; nearest = i; } });
    if (nearest < 0) return;
    startPutt({ x: hit.x, z: hit.z }, nearest, performance.now());
  }
  canvas.addEventListener("pointerdown", down);
  canvas.addEventListener("pointerup", up);
  canvas.addEventListener("pointermove", move);
  canvas.addEventListener("pointercancel", cancel);

  const tournamentEdit: TournamentEdit = {
    enable(handlers) {
      edit = handlers;
      if (!handlers) { picked = null; drag = null; controls.enabled = true; }
      host.style.cursor = puttOn && !handlers ? "crosshair" : "";
      showRing();
    },
    select(id) { picked = id; showRing(); },
    preview(structure) { tournament?.preview(structure); showRing(); },
    async commit(structure) {
      await tournamentLoading;
      if (disposed) return true;
      if (!tournament) return false;
      tournament.set(structure);
      world.changed();
      showRing();
      return true;
    },
    remove(id) {
      tournament?.remove(id);
      if (picked === id) picked = null;
      world.changed();
      showRing();
    },
    crowdLevel(share) { crowdShare = share; tournament?.crowdLevel(share); world.changed(); },
    focusHole(hole) {
      const line = hole === null ? [] : holeLine(hole);
      focusLine = line.length >= 2 ? line : null;
      tournament?.focus(focusLine); world.changed();
    },
    inPlay(holes) { playLines = holes.map(holeLine).filter((l) => l.length >= 2); tournament?.inPlay(playLines); },
    seeThrough(spot) { throughSpot = spot ? world.project(spot) : null; tournament?.seeThrough(throughSpot); world.changed(); },
    boardShows(page) { boardPage = page; tournament?.boardShows(page); world.changed(); },
    greenSlopes() { /* the enhanced 3D's own (sceneryWorld.ts); the course kit has no fine greens */ },
  };

  return {
    tournamentEdit,
    setTournament,
    setPuttTest(on) {
      puttOn = on;
      host.style.cursor = on && !edit ? "crosshair" : "";
      if (!on) endPutt();
    },
    replayPutt() {
      if (!puttView.active || !puttCup) return;
      const now = performance.now();
      puttView.restart(now);
      const first = puttView.tick(now);
      if (first) settleBehind(first.at, puttCup);
    },
    tick(now) {
      if (disposed) return false;
      let moving = false;
      // Always ticked as before; it only asks for a draw when a piece in it actually moves (flags), so an empty or still
      // tournament leaves a draw-on-demand scene idle. The course kit draws every frame anyway and ignores this.
      if (tournament && !world.reducedMotion && tournament.tick(now / 1000)) moving = true;
      if (tournament?.look(camera, host.clientHeight || 1)) moving = true;
      const ball = puttView.tick(now);
      // Once the camera has settled, it trails the ball toward the hole (until you grab the view yourself).
      if (ball && puttCup && following && !world.flying() && ball.rolling) camera.position.lerp(puttCamera(ball.at, puttCup, wanted), .045);
      if (ball && !ball.done) moving = true;
      return moving;
    },
    reground() { endPutt(); showRing(); },
    released() { following = false; },
    dispose() {
      if (disposed) return;
      disposed = true;
      tournamentRequest++;
      if (tournament) { scene.remove(tournament.group); tournament.dispose(); tournament = null; }
      canvas.removeEventListener("pointerdown", down);
      canvas.removeEventListener("pointerup", up);
      canvas.removeEventListener("pointermove", move);
      canvas.removeEventListener("pointercancel", cancel);
      puttView.dispose();
      scene.remove(puttView.group, ring);
      ring.geometry.dispose();
      ringMaterial.dispose();
      host.style.cursor = "";
    },
  };
}

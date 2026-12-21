import * as T from "three";
import type { CourseView } from "@/lib/platform/golfGps/courseMap/courseView";
import type { Position } from "@/lib/platform/golfGps/courseMap/features";
import { polygonsOf } from "@/lib/platform/golfGps/shots/lie";
import { pinSpot } from "@/lib/courseKit/pins";
import { courseLook } from "@/lib/courseKit/surfaces";
import { suggestView, viewTargets, type HoleEnds } from "@/lib/courseKit/tournamentSetup";
import { startScenery, type StageTools } from "@/components/dev/scenery/scene";
import type { WholeCourseFile } from "@/components/dev/scenery/wholeCourse";
import { createPins } from "./pins";
import { onLateArt } from "./sponsorArt";
import { createStageTools, type CourseStage, type StageWorld, type XZ } from "./stageTools";

export type { XZ };

/** Cam's enhanced pictures lie this far above his bare ground mesh, so pieces, the ball and cups stand on that. */
export const SURFACE_LIFT = 0.2;
/** The top of a putting surface: a hair above the pictures, so the cup's opening mark is never under them. */
export const GREEN_LIFT = 0.23;

/**
 * Where the cups go on Cam's scene: the middle of each green drawn in HQ (the same spot the course kit uses).
 * A green is often listed under two holes (a shared green), so each shape is counted once by its id.
 */
export function sceneryPinSpots(view: CourseView, project: (p: Position) => XZ): XZ[] {
  const seen = new Set<string>(), spots: XZ[] = [];
  for (const hole of view.holes) for (const feature of hole.features) {
    if (feature.kind !== "green" || seen.has(feature.id)) continue;
    seen.add(feature.id);
    for (const rings of polygonsOf(feature)) {
      const spot = pinSpot(rings.map((ring) => ring.map(project)));
      if (spot) spots.push(spot);
    }
  }
  return spots;
}

/**
 * Which way a piece dropped at `lngLat` turns: toward the nearest tee or green (the spot its suggested view looks at).
 * Same number the course kit gives (renderer.ts facingDeg, tournament.ts propose): pieces are built with their front
 * on +z and turned by this many degrees about "up", so 0 faces south, 90 east, 180 north, 270 west. Null when the
 * course has no hole lines to face.
 */
export function sceneryFacing(ends: HoleEnds[], lngLat: Position): number | null {
  const target = suggestView(ends, lngLat)?.target;
  if (!target) return null;
  const meters = Math.PI * 6371008.8 / 180, c = Math.cos(lngLat[1] * Math.PI / 180);
  const east = (target[0] - lngLat[0]) * meters * c, south = -(target[1] - lngLat[1]) * meters;
  const deg = Math.atan2(east, south) * 180 / Math.PI;
  return ((deg % 360) + 360) % 360;
}

/**
 * The Tournament Builder and the putt test on Cam's whole-course scene (scene.ts with its `stage` option). The same
 * tools as on the course kit (stageTools.ts); this file only tells them where things are on Cam's ground.
 * Building it is slow (many seconds of CPU for a whole course), so call it after the page has shown its loading line.
 */
export function createSceneryStage(host: HTMLElement, file: WholeCourseFile, view: CourseView, onReady: () => void, onFailed: () => void): CourseStage & { overview(): void; tools: StageTools } {
  const scenery = startScenery(host, file.scenery, file.shapes, undefined, { photo: file.photo, pictures: file.pictures, ready: onReady, failed: onFailed });
  const tools = scenery.stageTools;
  if (!tools) { scenery.dispose(); throw new Error("The scene did not hand out its stage tools"); }
  // Anything that fails after the scene is up (odd view data) must not leave its canvas and graphics context behind.
  try { return stageOn(host, view, scenery, tools); } catch (error) { scenery.dispose(); throw error; }
}

/** The stage's own parts on a scene that is already up. */
function stageOn(host: HTMLElement, view: CourseView, scenery: ReturnType<typeof startScenery>, tools: StageTools): CourseStage & { overview(): void; tools: StageTools } {
  const { scene, camera, controls, canvas } = tools;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Cam's helpers take (x, north); the course kit's tools take (x, z) with z = minus north.
  const project = (p: Position): XZ => { const [x, north] = tools.local(p); return { x, z: -north }; };
  const unproject = (p: XZ): Position => tools.lngLat([p.x, -p.z]);
  const heightAt = (x: number, z: number) => tools.groundAt(x, -z) + SURFACE_LIFT;
  const greenSurface = (x: number, z: number) => tools.groundAt(x, -z) + GREEN_LIFT;
  const ends = viewTargets(view);
  // The ground mesh's own extent in x and z (it never moves): pieces and drops stay on it, no margin past its edge.
  const groundBox = new T.Box3().setFromObject(tools.ground);

  // The cups and flagsticks: in the scene from the start, shown only while Putt test is on.
  const pinSpots = sceneryPinSpots(view, project);
  const pins = createPins(pinSpots, greenSurface, courseLook(view.id).flag);
  pins.group.visible = false;
  scene.add(pins.group);

  // The world's own camera move (the putt's "settle behind the ball"), 1.1 s like the course kit's.
  let move: { from: T.Vector3; to: T.Vector3; lookFrom: T.Vector3; lookTo: T.Vector3; start: number } | null = null;
  const world: StageWorld = {
    host, canvas, scene, camera, controls, view, project, unproject, heightAt, greenSurface,
    groundSpot(ray) { const hit = ray.intersectObject(tools.ground)[0]; return hit ? { x: hit.point.x, z: hit.point.z } : null; },
    onGround: (at) => at.x >= groundBox.min.x && at.x <= groundBox.max.x && at.z >= groundBox.min.z && at.z <= groundBox.max.z,
    facingDeg: (at) => sceneryFacing(ends, unproject(at)) ?? 0,
    pinSpots, pins,
    flyTo(position, target) {
      if (reduced) { camera.position.copy(position); controls.target.copy(target); controls.update(); move = null; tools.redraw(); return; }
      move = { from: camera.position.clone(), to: position.clone(), lookFrom: controls.target.clone(), lookTo: target.clone(), start: performance.now() };
      tools.redraw();
    },
    flying: () => !!move,
    changed: () => tools.shadows(),
    reducedMotion: reduced,
  };
  const stage = createStageTools(world);

  // Every frame the scene asks whether anything moves; it draws only when something does.
  const stopFrames = tools.onFrame((now) => {
    let moving = false;
    if (move) {
      const t = Math.min(1, (now - move.start) / 1100), s = t * t * (3 - 2 * t);
      camera.position.lerpVectors(move.from, move.to, s); controls.target.lerpVectors(move.lookFrom, move.lookTo, s);
      if (t === 1) move = null;
      moving = true;
    }
    if (stage.tick(now)) moving = true;
    // The flags wave only while they are shown (Putt test on), so an idle course still draws nothing.
    if (pins.group.visible && !reduced) { pins.tick(now / 1000); moving = true; }
    return moving;
  });
  // Grabbing the view stops the camera move and stops following the ball.
  const grabbed = () => { move = null; stage.released(); };
  controls.addEventListener("start", grabbed);
  // The tools move the picked piece and its ring under the pointer without saying so (the course kit draws every
  // frame anyway). This scene draws on demand, so while building, every pointer move asks for a draw.
  let building = false;
  const pointerMoved = () => { if (building) tools.redraw(); };
  canvas.addEventListener("pointermove", pointerMoved);
  canvas.addEventListener("pointerup", pointerMoved);
  canvas.addEventListener("pointercancel", pointerMoved); // a cancelled drag puts the piece and its ring back
  // A logo or sponsor picture that was still loading gets painted after the last draw: draw once more so it shows.
  const stopLateArt = onLateArt(() => tools.redraw());

  const edit = stage.tournamentEdit;
  const tournamentEdit: CourseStage["tournamentEdit"] = {
    enable(handlers) { building = !!handlers; edit.enable(handlers); tools.redraw(); },
    select(id) { edit.select(id); tools.redraw(); },
    preview(structure) { edit.preview(structure); tools.redraw(); },
    async commit(structure) { const done = await edit.commit(structure); tools.redraw(); return done; },
    remove(id) { edit.remove(id); tools.redraw(); },
    crowdLevel(share) { edit.crowdLevel(share); tools.redraw(); },
    focusHole(hole) { edit.focusHole(hole); tools.redraw(); },
    inPlay(holes) { edit.inPlay(holes); tools.redraw(); },
    seeThrough(spot) { edit.seeThrough(spot); tools.redraw(); },
    boardShows(page) { edit.boardShows(page); tools.redraw(); },
  };

  let disposed = false;
  return {
    tools,
    tournamentEdit,
    setTournament: (options) => stage.setTournament(options),
    // The first hole it is told about flies down from the whole course, so the view always matches the picked hole (owner 2026-12-20).
    // Only the people near the picked hole are drawn, so walkways never have to be made hole by hole.
    setHole(n) { scenery.selectHole(n); edit.focusHole(n); },
    overview() { tools.overview(); },
    // The flagsticks cast shadows and this scene redraws shadows only when told: showing or hiding them must redraw
    // the shadows too, or they would be missing while shown and left behind on the ground once hidden.
    setPuttTest(on) { pins.group.visible = on; stage.setPuttTest(on); tools.shadows(); },
    replayPutt() { stage.replayPutt(); tools.redraw(); },
    dispose() {
      if (disposed) return;
      disposed = true;
      stopFrames();
      stopLateArt();
      controls.removeEventListener("start", grabbed);
      canvas.removeEventListener("pointermove", pointerMoved);
      canvas.removeEventListener("pointerup", pointerMoved);
      canvas.removeEventListener("pointercancel", pointerMoved);
      stage.dispose();
      scene.remove(pins.group);
      pins.group.traverse((o) => { if (o instanceof T.Mesh) o.geometry.dispose(); });
      pins.materials.forEach((m) => m.dispose());
      pins.textures.forEach((t) => t.dispose());
      scenery.dispose();
      delete host.dataset.tournament; delete host.dataset.picked;
    },
  };
}

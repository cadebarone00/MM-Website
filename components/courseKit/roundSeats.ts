import type { HoleView } from "@/lib/platform/golfGps/courseMap/courseView";
import type { HoleShots } from "@/lib/platform/golfGps/shots/model";
import { grandstandSpec, standFloorUp, standSeat } from "@/lib/courseKit/grandstands";
import { pieceStructure, type SetupPiece, type TournamentSetup } from "@/lib/courseKit/tournamentSetup";
import type { StageTools } from "@/components/dev/scenery/scene";
import type { CourseStage } from "./stageTools";
import type { TeeBallSeat } from "./teeBallStage";

/** Watching a round on the 3D course: the grandstands to watch from, and the round's own tees and pins (HQ's Play a Round and Balata Live). */
export type Stand = SetupPiece & { stand: NonNullable<SetupPiece["stand"]> };

export const lineOf = (hole: HoleView): [number, number][] => {
  const feature = hole.features.find((f) => f.kind === "hole_line" && f.geometry.type === "LineString");
  return feature?.geometry.type === "LineString" ? (feature.geometry.coordinates as [number, number][]) : [];
};
/** The grandstands to watch a hole from: the ones set to watch it, or, when none is, every stand within 450 m of its green. */
export function standsWatching(saved: TournamentSetup | null, hole: number, line: [number, number][]): Stand[] {
  const all = (saved?.pieces ?? []).filter((p): p is Stand => p.kind === "grandstand" && !!p.stand);
  const watching = all.filter((p) => p.views?.some((v) => v.hole === hole));
  if (watching.length > 0 || line.length < 2) return watching;
  const [glng, glat] = line[line.length - 1], meters = (Math.PI * 6371008.8) / 180, east = meters * Math.cos((glat * Math.PI) / 180);
  return all.filter((p) => Math.hypot((p.position[0] - glng) * east, (p.position[1] - glat) * meters) <= 450);
}
/** A seat in a stand: eyes in the stand, looking at what it watches on this hole (or straight out its front). */
export function seatIn(tools: StageTools, piece: Stand, hole: number, line: [number, number][]): TeeBallSeat {
  const [x, north] = tools.local(piece.position), turn = (piece.rotationDeg * Math.PI) / 180, where = standSeat(piece.stand);
  // A piece's front (its own +Z) points along (sin turn, cos turn) in the scene's x and z (z runs south).
  const ex = x + Math.sin(turn) * where.forward, ez = -north + Math.cos(turn) * where.forward;
  const eye = { x: ex, y: tools.groundAt(x, north) + standFloorUp(grandstandSpec(piece.stand), { x, z: -north }, turn, (sx, sz) => tools.groundAt(sx, -sz), piece.lift) + where.up, z: ez };
  const watches = piece.views?.find((v) => v.hole === hole)?.lookAt;
  const point = watches === "tee" ? line[0] : watches === "green" ? line[line.length - 1] : watches === "fairway" ? line[Math.floor((line.length - 1) / 2)] : null;
  if (!point) return { eye, lookAt: { x: ex + Math.sin(turn) * 100, y: eye.y - 12, z: ez + Math.cos(turn) * 100 } };
  const [tx, tn] = tools.local(point);
  return { eye, lookAt: { x: tx, y: tools.groundAt(tx, tn) + 1, z: -tn } };
}

/**
 * Stands the round's own tee markers and flagstick on every hole it has. `replace`: a real round's spots win over the
 * layout's presets on those holes; otherwise a hole that has a preset keeps it. Returns the undo.
 */
export function standRoundSpots(edit: CourseStage["tournamentEdit"], saved: TournamentSetup | null, round: readonly HoleShots[], replace: boolean): () => void {
  const theme = saved?.theme ?? "maroonMasters";
  const spots = (saved?.pieces ?? []).filter((p) => (p.kind === "tee_spot" || p.kind === "pin_spot") && round.some((h) => h.hole === p.hole));
  const preset = replace ? spots : [];
  preset.forEach((p) => edit.remove(p.id));
  const mine: string[] = [];
  for (const h of round) {
    const meters = (Math.PI * 6371008.8) / 180, east = meters * Math.cos((h.tee.lat * Math.PI) / 180);
    // The tee's two markers stand square to the way the hole plays: its front faces the pin.
    const turn = ((Math.atan2((h.pin.lng - h.tee.lng) * east, -(h.pin.lat - h.tee.lat) * meters) * 180) / Math.PI + 360) % 360;
    for (const [type, at, rotationDeg] of [["tee_spot", h.tee, turn], ["pin_spot", h.pin, 0]] as const) {
      if (!replace && spots.some((p) => p.kind === type && p.hole === h.hole)) continue;
      const id = `phone-${type}-${h.hole}`;
      mine.push(id);
      void edit.commit({ id, type, hole: h.hole, position: [at.lng, at.lat], rotationDeg, lift: 0, placed: true }).catch((error) => console.error("Phone tee or pin could not be drawn", error));
    }
  }
  return () => {
    mine.forEach((id) => edit.remove(id));
    preset.forEach((p) => void edit.commit(pieceStructure(p, theme)).catch(() => {}));
  };
}

/**
 * Turns a course saved from HQ (/api/admin/course-library/<id>) into the shapes file the 3D scripts read.
 * Keeps only each shape's kind, holes and outline: this repo is public, so no user ids or dates.
 *   npx tsx scripts/scenery/exportShapes.ts --course=arnold-palmer saved-from-hq.json
 */
import { readFileSync, writeFileSync } from "node:fs";
import { courseFromArgs } from "./courses";

type Feature = { id: string; kind: string; holes: number[]; geometry: { type: string; coordinates: unknown } };
export type HqExport = { course: { id: string; holes: { number: number; features: Feature[] }[] } };
const KINDS = ["tee", "fairway", "green", "bunker", "water", "penalty_area", "hole_line"];

export function shapesFromExport(file: HqExport) {
  const seen = new Set<string>(); // a shape shared by two holes is listed under both
  const kept = file.course.holes.flatMap((h) => h.features).filter((f) => KINDS.includes(f.kind) && !seen.has(f.id) && seen.add(f.id));
  for (const { number } of file.course.holes) for (const kind of ["hole_line", "tee", "green"])
    if (!kept.some((f) => f.kind === kind && f.holes.includes(number))) throw new Error(`Hole ${number} has no ${kind}.`);
  return { type: "FeatureCollection", features: kept.map((f) => ({ type: "Feature", properties: { kind: f.kind, holes: f.holes }, geometry: { type: f.geometry.type, coordinates: f.geometry.coordinates } })) };
}

if (process.argv[1]?.endsWith("exportShapes.ts")) {
  const { course, rest } = courseFromArgs(process.argv.slice(2));
  const file = JSON.parse(readFileSync(rest[0], "utf8")) as HqExport;
  if (file.course.id !== course.id) throw new Error(`That file is course ${file.course.id}, not ${course.name}.`);
  const shapes = shapesFromExport(file);
  writeFileSync(course.shapes, JSON.stringify(shapes));
  console.log(`${shapes.features.length} shapes saved to ${course.shapes}`);
}

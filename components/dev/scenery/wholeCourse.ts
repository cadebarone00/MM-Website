// The whole-course files for desktop (one course file, one saved base photo, small copies of the pictures)
// and the little pure math for loading pictures nearest-first. Built by scripts/scenery/courseWhole.ts.
import type { SceneryData, TracedShapes } from "./scene";

export type PictureFiles = { small: string; full: string }; // site paths: a 512 px copy, and the full-size picture
export type WholeCourseFile = { scenery: SceneryData; shapes: TracedShapes; photo: string; pictures: Record<string, PictureFiles> }; // picture keys: "hole-<n>", "square-<n>"
export type Box = { cx: number; cy: number; side: number }; // a square picture's middle and side, in course meters

export const wholeCoursePath = (folder: string) => `/course-3d/${folder}/course.json`;

/** Nearest box middle to where the camera looks comes first; equal distances go by key so the order never flickers. */
export function pictureQueue<T extends { key: string; box: Box }>(pictures: T[], at: [number, number]): T[] {
  const far = (p: T) => Math.hypot(p.box.cx - at[0], p.box.cy - at[1]);
  return [...pictures].sort((a, b) => far(a) - far(b) || (a.key < b.key ? -1 : a.key > b.key ? 1 : 0));
}

/** True when two squares overlap or share an edge. */
export function boxesTouch(a: Box, b: Box): boolean {
  const reach = (a.side + b.side) / 2;
  return Math.abs(a.cx - b.cx) <= reach && Math.abs(a.cy - b.cy) <= reach;
}

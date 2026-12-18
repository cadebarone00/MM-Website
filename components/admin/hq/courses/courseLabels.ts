import type { MapFeatureKind } from "@/lib/platform/golfGps/courseMap/features";

/** Checklist wording, in the order the shapes get drawn. */
export const KIND_LABELS: Record<MapFeatureKind, string> = {
  tee: "Tee boxes", green: "Green", hole_line: "Hole line", fairway: "Fairway", bunker: "Bunkers", water: "Water", penalty_area: "Penalty areas",
  trees: "Tree areas", tree: "Single trees", bushes: "Bush areas", cart_path: "Cart paths", course_boundary: "Course boundary", out_of_bounds: "Out of bounds",
};

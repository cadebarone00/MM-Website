import type { CourseCard } from "../build-course-sql.ts";

/**
 * Gus Wortham Park Golf Course, Houston, TX: GolfPass scorecard. Par 71. The hole card says Back / Regular / Middle /
 * Forward; the tee list says Blue / White / Red / Green with the same totals: saved as Blue / White / Red / Green.
 */
export const course: CourseCard = {
  slug: "gus-wortham-park-golf-course-houston-tx",
  name: "Gus Wortham Park Golf Course",
  city: "Houston", state: "TX", timezone: "America/Chicago", added: "2026-11-30",
  attribution: "Entered by The Maroon from the GolfPass scorecard page (looked up by Claude for the owner, 2026-11-30)",
  note: "Looked up 2026-11-30 (GolfPass). Men's handicaps; men's ratings, women's for Red and Green.",
  par: [4, 5, 5, 4, 3, 4, 4, 3, 4, 3, 4, 4, 4, 4, 4, 3, 5, 4],
  strokeIndex: [15, 3, 1, 7, 13, 5, 9, 17, 11, 18, 4, 16, 12, 6, 10, 14, 2, 8],
  tees: [
    { name: "Blue", color: "blue", men: [71.2, 126], yards: [339, 472, 519, 454, 201, 460, 393, 146, 325, 153, 447, 302, 317, 387, 376, 230, 497, 370], total: 6388 },
    { name: "White", color: "white", men: [69.6, 121], yards: [324, 460, 497, 430, 181, 438, 383, 123, 302, 126, 417, 284, 306, 373, 347, 205, 473, 346], total: 6015 },
    { name: "Red", color: "red", men: [67.1, 118], women: [72.0, 124], yards: [307, 441, 485, 412, 133, 410, 357, 110, 272, 102, 364, 262, 277, 358, 318, 190, 443, 311], total: 5552 },
    { name: "Green", color: "green", men: [64.0, 113], women: [68.2, 116], yards: [249, 407, 444, 390, 116, 355, 315, 101, 175, 69, 313, 235, 251, 325, 294, 158, 415, 275], total: 4887 },
  ],
};

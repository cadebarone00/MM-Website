import type { CourseCard } from "../build-course-sql.ts";

/**
 * Pinehurst Resort, Pinehurst, NC: No. 3 from GolfPass. Par 68. Every tee matches its rating.
 */
export const course: CourseCard = {
  slug: "pinehurst-no-3-nc",
  name: "Pinehurst No. 3",
  city: "Pinehurst", state: "NC", timezone: "America/New_York", added: "2026-11-30",
  attribution: "Entered by The Maroon from the GolfPass scorecard page (looked up by Claude for the owner, 2026-11-30)",
  note: "Looked up 2026-11-30 (GolfPass). Men's handicaps; men's and women's ratings.",
  par: [4, 3, 4, 3, 4, 3, 4, 3, 4, 4, 5, 3, 5, 3, 4, 4, 4, 4],
  strokeIndex: [11, 15, 1, 7, 13, 9, 5, 17, 3, 2, 16, 6, 18, 12, 14, 10, 8, 4],
  tees: [
    { name: "White", color: "white", men: [64.9, 112], women: [70.0, 117], yards: [283, 119, 346, 151, 296, 166, 327, 111, 327, 338, 502, 196, 423, 191, 328, 319, 346, 386], total: 5155 },
    { name: "Green", color: "green", men: [63.7, 105], women: [68.4, 113], yards: [263, 109, 316, 124, 285, 149, 304, 99, 311, 321, 458, 177, 411, 177, 316, 297, 336, 370], total: 4823 },
    { name: "Red", color: "red", men: [62.0, 100], women: [65.7, 109], yards: [251, 98, 307, 113, 276, 134, 278, 83, 283, 309, 429, 124, 403, 128, 296, 267, 306, 262], total: 4347 },
    { name: "Yellow", color: "yellow", men: [59.9, 93], women: [61.7, 97], yards: [193, 60, 267, 82, 187, 97, 252, 76, 244, 238, 389, 119, 329, 109, 256, 241, 251, 252], total: 3642 },
  ],
};

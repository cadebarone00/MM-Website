import type { CourseCard } from "../build-course-sql.ts";

/**
 * Kingwood Cove Golf Club, Kingwood, TX: GolfPass scorecard. Par 71. Blue adds to 6722 but the rated Championship tee is
 * 6711, so Blue isn't rated; White = Regular (6211); Red's rating is for a women's par 72, so not stored.
 */
export const course: CourseCard = {
  slug: "kingwood-cove-golf-club-tx",
  name: "Kingwood Cove Golf Club",
  city: "Kingwood", state: "TX", timezone: "America/Chicago", added: "2026-11-30",
  attribution: "Entered by The Maroon from the GolfPass scorecard page (looked up by Claude for the owner, 2026-11-30)",
  note: "Looked up 2026-11-30 (GolfPass). Men's handicaps; only White rated (Regular).",
  par: [4, 4, 4, 3, 5, 4, 3, 4, 4, 5, 4, 3, 5, 4, 4, 3, 4, 4],
  strokeIndex: [14, 8, 10, 18, 2, 12, 16, 4, 6, 3, 13, 17, 1, 5, 15, 11, 9, 7],
  tees: [
    { name: "Blue", color: "blue", yards: [368, 388, 402, 190, 532, 371, 208, 360, 399, 527, 379, 201, 587, 443, 357, 206, 384, 420], total: 6722 },
    { name: "White", color: "white", men: [69.8, 114], yards: [348, 361, 385, 163, 510, 352, 176, 327, 375, 510, 346, 184, 560, 409, 328, 185, 322, 370], total: 6211 },
    { name: "Red", color: "red", yards: [320, 338, 368, 145, 488, 333, 163, 277, 355, 488, 266, 163, 445, 376, 308, 164, 259, 345], total: 5601 },
  ],
};

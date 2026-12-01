import type { CourseCard } from "../build-course-sql.ts";

/**
 * Mission Hills Country Club, Rancho Mirage, CA (Palm Springs area), Pete Dye Challenge course: GolfPass scorecard. Par 72. Gold adds to
 * 6975 (rated as 6955) and Silver to 5538 (rated as 5543), so those and the combos are unrated.
 */
export const course: CourseCard = {
  slug: "mission-hills-pete-dye-rancho-mirage-ca",
  name: "Mission Hills CC - Pete Dye Challenge",
  city: "Rancho Mirage", state: "CA", timezone: "America/Los_Angeles", added: "2026-11-30",
  attribution: "Entered by The Maroon from the GolfPass scorecard page (looked up by Claude for the owner, 2026-11-30)",
  note: "Looked up 2026-11-30 (GolfPass). Men's handicaps; combo tees and tees whose holes don't add up to the rated length are unrated.",
  par: [4, 4, 3, 5, 4, 3, 4, 4, 5, 4, 3, 4, 4, 5, 4, 5, 3, 4],
  strokeIndex: [13, 1, 7, 17, 3, 11, 5, 9, 15, 6, 12, 14, 2, 18, 8, 16, 10, 4],
  tees: [
    { name: "Gold", color: "gold", yards: [352, 396, 215, 521, 453, 185, 457, 381, 563, 476, 176, 367, 465, 521, 353, 529, 167, 398], total: 6975 },
    { name: "Blue", color: "blue", men: [72.6, 138], yards: [352, 388, 206, 484, 415, 166, 413, 361, 538, 426, 176, 346, 412, 505, 353, 498, 157, 372], total: 6568 },
    { name: "Blue/White", color: "combo", yards: [325, 388, 164, 484, 375, 166, 413, 333, 501, 426, 154, 318, 412, 505, 333, 470, 157, 372], total: 6296 },
    { name: "White", color: "white", men: [70.1, 132], women: [76.0, 141], yards: [325, 362, 164, 477, 375, 155, 373, 333, 501, 380, 154, 318, 380, 482, 333, 470, 140, 343], total: 6065 },
    { name: "White/Silver", color: "combo", yards: [325, 314, 164, 426, 375, 127, 302, 333, 501, 331, 154, 318, 338, 448, 333, 470, 117, 328], total: 5704 },
    { name: "Silver", color: "silver", yards: [325, 314, 154, 426, 352, 127, 302, 308, 499, 331, 132, 277, 338, 448, 327, 433, 117, 328], total: 5538 },
    { name: "Silver/Red", color: "combo", yards: [271, 314, 154, 426, 301, 127, 302, 308, 423, 331, 132, 277, 338, 400, 294, 433, 117, 284], total: 5232 },
    { name: "Red", color: "red", women: [70.3, 124], yards: [271, 311, 131, 426, 301, 102, 296, 263, 423, 325, 119, 277, 318, 400, 294, 421, 117, 284], total: 5079 },
  ],
};

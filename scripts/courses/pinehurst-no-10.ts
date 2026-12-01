import type { CourseCard } from "../build-course-sql.ts";

/**
 * Pinehurst Resort, Pinehurst, NC: No. 10 (in Aberdeen) from GolfPass. Par 70. Every rated tee matches except White (adds to 6439,
 * rated as 6431), which is unrated.
 */
export const course: CourseCard = {
  slug: "pinehurst-no-10-nc",
  name: "Pinehurst No. 10",
  city: "Aberdeen", state: "NC", timezone: "America/New_York", added: "2026-11-30",
  attribution: "Entered by The Maroon from the GolfPass scorecard page (looked up by Claude for the owner, 2026-11-30)",
  note: "Looked up 2026-11-30 (GolfPass). Men's handicaps; men's and women's ratings; White unrated.",
  par: [4, 3, 5, 4, 4, 4, 3, 4, 4, 5, 3, 5, 4, 3, 4, 4, 3, 4],
  strokeIndex: [5, 13, 11, 15, 9, 1, 17, 7, 3, 6, 14, 16, 2, 10, 12, 4, 18, 8],
  tees: [
    { name: "Blue", color: "blue", men: [74.1, 142], yards: [447, 182, 555, 342, 400, 489, 150, 385, 468, 634, 182, 544, 508, 264, 385, 477, 175, 433], total: 7020 },
    { name: "Blue/White", color: "combo", men: [72.7, 139], yards: [400, 182, 532, 342, 400, 437, 150, 385, 439, 585, 170, 544, 483, 224, 385, 443, 175, 433], total: 6709 },
    { name: "White", color: "white", yards: [400, 163, 532, 308, 374, 437, 122, 357, 439, 585, 170, 494, 483, 224, 361, 443, 142, 405], total: 6439 },
    { name: "White/Green", color: "combo", men: [69.9, 134], yards: [351, 163, 492, 308, 374, 415, 122, 357, 431, 536, 147, 494, 448, 213, 361, 352, 142, 405], total: 6111 },
    { name: "Green", color: "green", men: [68.2, 129], women: [73.5, 140], yards: [351, 129, 492, 300, 348, 415, 100, 268, 431, 536, 147, 450, 448, 213, 353, 352, 107, 345], total: 5785 },
    { name: "Green/Red", color: "combo", men: [65.6, 122], women: [70.4, 130], yards: [336, 129, 443, 300, 348, 364, 100, 268, 309, 428, 123, 450, 344, 174, 353, 312, 107, 345], total: 5233 },
    { name: "Red", color: "red", men: [64.3, 117], women: [69.0, 124], yards: [336, 100, 443, 260, 306, 364, 82, 242, 309, 428, 123, 415, 344, 174, 319, 312, 101, 327], total: 4985 },
  ],
};

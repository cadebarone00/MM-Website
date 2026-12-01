import type { CourseCard } from "../build-course-sql.ts";

/**
 * Kingwood Country Club, Island course, Kingwood, TX: GolfPass scorecard. Par 72. Combo tees have no rating; women's
 * ratings are for a par 74, so not stored.
 */
export const course: CourseCard = {
  slug: "kingwood-country-club-island-tx",
  name: "Kingwood CC - Island",
  city: "Kingwood", state: "TX", timezone: "America/Chicago", added: "2026-11-30",
  attribution: "Entered by The Maroon from the GolfPass scorecard page (looked up by Claude for the owner, 2026-11-30)",
  note: "Looked up 2026-11-30 (GolfPass). Men's handicaps and ratings; combo tees unrated.",
  par: [5, 4, 3, 4, 4, 5, 4, 3, 4, 4, 5, 3, 4, 4, 4, 4, 3, 5],
  strokeIndex: [12, 10, 18, 14, 6, 8, 2, 16, 4, 5, 7, 17, 13, 11, 3, 9, 15, 1],
  tees: [
    { name: "Gold", color: "gold", men: [74.4, 135], yards: [514, 412, 168, 407, 395, 568, 430, 194, 451, 446, 583, 186, 419, 410, 461, 413, 224, 572], total: 7253 },
    { name: "Gold/Blue", color: "combo", yards: [514, 412, 130, 407, 370, 568, 407, 172, 430, 411, 583, 186, 386, 410, 445, 413, 200, 572], total: 7016 },
    { name: "Blue", color: "blue", men: [72.8, 128], yards: [482, 380, 130, 381, 370, 520, 407, 172, 430, 411, 569, 170, 386, 381, 445, 388, 200, 555], total: 6777 },
    { name: "Blue/White", color: "combo", yards: [482, 380, 130, 381, 355, 520, 393, 130, 420, 402, 558, 170, 386, 381, 430, 388, 175, 536], total: 6617 },
    { name: "White", color: "white", men: [71.1, 124], yards: [447, 350, 117, 356, 355, 490, 393, 130, 420, 402, 558, 154, 366, 360, 430, 368, 175, 536], total: 6407 },
    { name: "White/Silver", color: "combo", yards: [447, 350, 117, 325, 316, 490, 349, 130, 403, 354, 486, 154, 366, 360, 402, 368, 144, 502], total: 6063 },
    { name: "Silver", color: "silver", men: [68.4, 118], yards: [427, 334, 88, 325, 316, 410, 349, 120, 403, 354, 486, 144, 332, 340, 402, 345, 144, 502], total: 5821 },
  ],
};

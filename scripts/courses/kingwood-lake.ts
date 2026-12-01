import type { CourseCard } from "../build-course-sql.ts";

/**
 * Kingwood Country Club, Lake course, Kingwood, TX: GolfPass scorecard. Par 72. Combo and Green tees have no rating;
 * women's ratings are for a par 73, so not stored.
 */
export const course: CourseCard = {
  slug: "kingwood-country-club-lake-tx",
  name: "Kingwood CC - Lake",
  city: "Kingwood", state: "TX", timezone: "America/Chicago", added: "2026-11-30",
  attribution: "Entered by The Maroon from the GolfPass scorecard page (looked up by Claude for the owner, 2026-11-30)",
  note: "Looked up 2026-11-30 (GolfPass). Men's handicaps and ratings; combo and Green tees unrated.",
  par: [4, 5, 4, 3, 5, 3, 5, 3, 4, 5, 4, 4, 3, 4, 3, 4, 4, 5],
  strokeIndex: [7, 9, 5, 13, 3, 15, 1, 17, 11, 6, 10, 14, 16, 12, 18, 4, 2, 8],
  tees: [
    { name: "Gold", color: "gold", men: [73.0, 124], yards: [414, 521, 403, 212, 545, 198, 567, 182, 405, 521, 440, 372, 186, 385, 173, 430, 447, 532], total: 6933 },
    { name: "Gold/Blue", color: "combo", yards: [381, 521, 389, 199, 545, 198, 567, 158, 405, 521, 389, 372, 149, 385, 148, 395, 407, 532], total: 6661 },
    { name: "Blue", color: "blue", men: [70.5, 122], yards: [381, 482, 389, 199, 494, 173, 557, 158, 350, 459, 389, 337, 149, 371, 148, 395, 407, 482], total: 6320 },
    { name: "Blue/White", color: "combo", yards: [336, 482, 361, 187, 494, 153, 541, 158, 350, 419, 389, 337, 134, 371, 148, 380, 394, 482], total: 6116 },
    { name: "White", color: "white", men: [68.8, 121], yards: [336, 458, 361, 187, 475, 153, 541, 148, 315, 419, 380, 327, 134, 344, 138, 380, 394, 470], total: 5960 },
    { name: "White/Silver", color: "combo", yards: [336, 458, 309, 140, 437, 153, 484, 148, 315, 419, 357, 327, 108, 344, 138, 340, 360, 429], total: 5602 },
    { name: "Silver", color: "silver", men: [65.0, 108], yards: [297, 397, 309, 140, 437, 118, 484, 119, 282, 392, 357, 282, 108, 317, 116, 340, 360, 429], total: 5284 },
    { name: "Green", color: "green", yards: [205, 310, 240, 105, 325, 95, 320, 70, 220, 320, 240, 220, 55, 220, 65, 210, 270, 315], total: 3805 },
  ],
};

import type { CourseCard } from "../build-course-sql.ts";

/**
 * Forest Park Country Club, Martinsville, VA: GolfPass scorecard hole yardages. The listed ratings are for different
 * lengths (Blue 6624 vs the card's 6676, White 6233 vs 6335, Gold 5876 vs 5803, Red 5410 vs 5313), so no tee was rated at first; newest ratings added by name or length on 2026-11-30 (see note).
 */
export const course: CourseCard = {
  slug: "forest-park-country-club-martinsville-va",
  name: "Forest Park Country Club (Martinsville)",
  city: "Martinsville", state: "VA", timezone: "America/New_York", added: "2026-11-30",
  attribution: "Entered by The Maroon from the GolfPass scorecard page (looked up by Claude for the owner, 2026-11-30)",
  note: "Looked up 2026-11-30 (GolfPass). Men's handicaps; no ratings (listed ratings don't match the card's yardages). Ratings 2026-11-30 (owner: use the newest data): newest published rating put on the matching tee (same name, or closest length) where the card's yardage is within about 1.5% of the rated length; the rest stay unrated.",
  par: [4, 5, 4, 3, 4, 4, 5, 3, 4, 4, 4, 4, 5, 3, 4, 4, 3, 5],
  strokeIndex: [11, 7, 9, 18, 3, 16, 6, 14, 13, 12, 1, 10, 15, 2, 4, 5, 17, 8],
  tees: [
    { name: "Blue", color: "blue", men: [71.9, 121], yards: [384, 541, 419, 198, 399, 344, 521, 206, 365, 396, 369, 409, 579, 164, 356, 411, 161, 454], total: 6676 },
    { name: "White", color: "white", yards: [358, 523, 396, 167, 393, 330, 493, 186, 365, 384, 351, 387, 546, 147, 348, 377, 146, 438], total: 6335 },
    { name: "Gold", color: "gold", men: [68.4, 114], yards: [351, 506, 342, 125, 378, 324, 425, 182, 361, 376, 282, 345, 471, 143, 342, 311, 129, 410], total: 5803 },
    { name: "Red", color: "red", yards: [276, 425, 314, 125, 333, 318, 386, 178, 294, 358, 278, 270, 438, 140, 336, 311, 123, 410], total: 5313 },
    { name: "Pink", color: "pink", yards: [246, 395, 229, 125, 271, 257, 337, 174, 290, 305, 274, 270, 408, 137, 298, 293, 119, 366], total: 4794 },
  ],
};

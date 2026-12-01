import type { CourseCard } from "../build-course-sql.ts";

/**
 * Kingwood Country Club, Marsh course, Kingwood, TX: GolfPass scorecard. Par 72. Combo tees have no rating.
 */
export const course: CourseCard = {
  slug: "kingwood-country-club-marsh-tx",
  name: "Kingwood CC - Marsh",
  city: "Kingwood", state: "TX", timezone: "America/Chicago", added: "2026-11-30",
  attribution: "Entered by The Maroon from the GolfPass scorecard page (looked up by Claude for the owner, 2026-11-30)",
  note: "Looked up 2026-11-30 (GolfPass). Men's handicaps; men's ratings, women's for White and Silver; combo tees unrated.",
  par: [4, 4, 5, 4, 3, 4, 4, 3, 5, 4, 4, 5, 4, 3, 4, 4, 3, 5],
  strokeIndex: [7, 9, 1, 5, 17, 11, 13, 15, 3, 4, 14, 2, 8, 16, 10, 12, 18, 6],
  tees: [
    { name: "Gold", color: "gold", men: [72.4, 130], yards: [403, 382, 530, 384, 174, 382, 377, 162, 514, 425, 395, 526, 415, 191, 420, 404, 175, 495], total: 6754 },
    { name: "Gold/Blue", color: "combo", yards: [403, 363, 530, 358, 150, 348, 346, 162, 514, 425, 345, 526, 390, 191, 364, 369, 175, 495], total: 6454 },
    { name: "Blue", color: "blue", men: [69.3, 125], yards: [372, 363, 500, 358, 150, 348, 346, 138, 473, 377, 345, 483, 390, 173, 364, 369, 161, 474], total: 6184 },
    { name: "Blue/White", color: "combo", yards: [372, 348, 488, 324, 150, 333, 346, 138, 459, 369, 345, 483, 372, 155, 364, 369, 161, 424], total: 6000 },
    { name: "White", color: "white", men: [67.8, 121], women: [75.1, 134], yards: [362, 348, 488, 324, 137, 333, 337, 127, 459, 369, 312, 472, 372, 155, 345, 354, 147, 424], total: 5865 },
    { name: "White/Silver", color: "combo", yards: [330, 317, 458, 297, 137, 333, 337, 127, 459, 369, 312, 434, 327, 112, 327, 333, 147, 424], total: 5580 },
    { name: "Silver", color: "silver", men: [65.7, 107], women: [71.7, 123], yards: [330, 317, 458, 297, 121, 303, 299, 78, 421, 363, 301, 434, 327, 112, 327, 333, 120, 372], total: 5313 },
  ],
};

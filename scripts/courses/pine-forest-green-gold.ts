import type { CourseCard } from "../build-course-sql.ts";

/**
 * Pine Forest Country Club (27 holes: Gold, White, Green nines), Houston, TX: Green/Gold from GolfPass = the Green nine then the Gold nine.
 * The card's tees (1945 … Green) don't match its ratings list (Blue 6903-6970 …), so no tee is rated.
 */
export const course: CourseCard = {
  slug: "pine-forest-country-club-green-gold-houston-tx",
  name: "Pine Forest CC - Green/Gold",
  city: "Houston", state: "TX", timezone: "America/Chicago", added: "2026-11-30",
  attribution: "Entered by The Maroon from the GolfPass scorecard page (looked up by Claude for the owner, 2026-11-30)",
  note: "Looked up 2026-11-30 (GolfPass). Men's handicaps; no ratings (the ratings list doesn't match the card's tees).",
  par: [5, 4, 4, 5, 3, 4, 3, 4, 4, 5, 3, 4, 4, 5, 4, 3, 4, 4],
  strokeIndex: [3, 7, 9, 1, 15, 13, 17, 11, 5, 6, 16, 2, 14, 4, 10, 18, 12, 8],
  tees: [
    { name: "1945", color: "black", yards: [506, 376, 457, 577, 210, 429, 177, 376, 378, 556, 203, 410, 395, 530, 404, 216, 404, 401], total: 7005 },
    { name: "1945/White", color: "combo", yards: [506, 376, 427, 577, 180, 398, 157, 376, 347, 479, 178, 410, 395, 530, 404, 201, 375, 384], total: 6700 },
    { name: "White", color: "white", yards: [484, 360, 427, 542, 180, 398, 157, 343, 347, 479, 178, 384, 346, 511, 387, 201, 375, 384], total: 6483 },
    { name: "White/Gold", color: "combo", yards: [484, 360, 413, 542, 164, 362, 143, 343, 319, 455, 160, 384, 346, 511, 387, 195, 353, 372], total: 6293 },
    { name: "Gold", color: "gold", yards: [466, 350, 413, 518, 164, 362, 143, 324, 319, 455, 160, 361, 344, 495, 373, 195, 353, 372], total: 6167 },
    { name: "Gold/Green", color: "combo", yards: [466, 350, 361, 518, 114, 308, 113, 324, 264, 409, 116, 361, 344, 495, 373, 132, 314, 281], total: 5643 },
    { name: "Green", color: "green", yards: [415, 300, 361, 437, 114, 308, 113, 280, 264, 409, 116, 299, 264, 453, 299, 132, 314, 281], total: 5159 },
  ],
};

import type { CourseCard } from "../build-course-sql.ts";

/**
 * Pine Forest Country Club (27 holes: Gold, White, Green nines), Houston, TX: Gold/White from GolfPass = the Gold nine then the White nine.
 * The card's tees (1945 … Green) don't match its ratings list (Blue 6903-6970 …), so no tee is rated.
 */
export const course: CourseCard = {
  slug: "pine-forest-country-club-gold-white-houston-tx",
  name: "Pine Forest CC - Gold/White",
  city: "Houston", state: "TX", timezone: "America/Chicago", added: "2026-11-30",
  attribution: "Entered by The Maroon from the GolfPass scorecard page (looked up by Claude for the owner, 2026-11-30)",
  note: "Looked up 2026-11-30 (GolfPass). Men's handicaps; no ratings (the ratings list doesn't match the card's tees).",
  par: [5, 3, 4, 4, 5, 4, 3, 4, 4, 5, 4, 4, 3, 4, 5, 3, 4, 4],
  strokeIndex: [5, 15, 1, 13, 3, 9, 17, 11, 7, 6, 4, 12, 18, 14, 2, 16, 10, 8],
  tees: [
    { name: "1945", color: "black", yards: [556, 203, 410, 395, 530, 404, 216, 404, 401, 551, 365, 444, 218, 416, 543, 174, 429, 419], total: 7078 },
    { name: "1945/White", color: "combo", yards: [479, 178, 410, 395, 530, 404, 201, 375, 384, 494, 365, 408, 186, 416, 519, 174, 379, 398], total: 6695 },
    { name: "White", color: "white", yards: [479, 178, 384, 346, 511, 387, 201, 375, 384, 494, 342, 408, 186, 372, 519, 151, 379, 398], total: 6494 },
    { name: "White/Gold", color: "combo", yards: [455, 160, 384, 346, 511, 387, 195, 353, 372, 474, 342, 335, 171, 372, 497, 151, 316, 370], total: 6191 },
    { name: "Gold", color: "gold", yards: [455, 160, 361, 344, 495, 373, 195, 353, 372, 474, 328, 335, 171, 321, 497, 142, 316, 370], total: 6062 },
    { name: "Gold/Green", color: "combo", yards: [409, 116, 361, 344, 495, 373, 132, 314, 281, 362, 328, 290, 118, 321, 416, 142, 297, 313], total: 5412 },
    { name: "Green", color: "green", yards: [409, 116, 299, 264, 453, 299, 132, 314, 281, 362, 298, 290, 118, 296, 416, 123, 297, 313], total: 5080 },
  ],
};

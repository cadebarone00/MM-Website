import type { CourseCard } from "../build-course-sql.ts";

/**
 * Pine Forest Country Club (27 holes: Gold, White, Green nines), Houston, TX: White/Green from GolfPass = the Green nine then the White nine (as GolfPass prints it).
 * The card's tees (1945 … Green) don't match its ratings list (Blue 6903-6970 …), so no tee is rated.
 */
export const course: CourseCard = {
  slug: "pine-forest-country-club-white-green-houston-tx",
  name: "Pine Forest CC - White/Green",
  city: "Houston", state: "TX", timezone: "America/Chicago", added: "2026-11-30",
  attribution: "Entered by The Maroon from the GolfPass scorecard page (looked up by Claude for the owner, 2026-11-30)",
  note: "Looked up 2026-11-30 (GolfPass). Men's handicaps; no ratings (the ratings list doesn't match the card's tees).",
  par: [5, 4, 4, 5, 3, 4, 3, 4, 4, 5, 4, 4, 3, 4, 5, 3, 4, 4],
  strokeIndex: [3, 7, 9, 1, 15, 13, 17, 11, 5, 6, 4, 12, 18, 14, 2, 16, 10, 8],
  tees: [
    { name: "1945", color: "black", yards: [506, 376, 457, 577, 210, 429, 177, 376, 378, 551, 365, 444, 218, 416, 543, 174, 429, 419], total: 7045 },
    { name: "1945/White", color: "combo", yards: [506, 376, 427, 577, 180, 398, 157, 376, 347, 494, 365, 408, 186, 416, 519, 174, 379, 398], total: 6683 },
    { name: "White", color: "white", yards: [484, 360, 427, 542, 180, 398, 157, 343, 347, 494, 342, 408, 186, 372, 519, 151, 379, 398], total: 6487 },
    { name: "White/Gold", color: "combo", yards: [484, 360, 413, 542, 164, 362, 143, 343, 319, 474, 342, 335, 171, 372, 497, 151, 316, 370], total: 6158 },
    { name: "Gold", color: "gold", yards: [466, 350, 413, 518, 164, 362, 143, 324, 319, 474, 328, 335, 171, 321, 497, 142, 316, 370], total: 6013 },
    { name: "Gold/Green", color: "combo", yards: [466, 350, 361, 518, 114, 308, 113, 324, 264, 362, 328, 290, 118, 321, 416, 142, 297, 313], total: 5405 },
    { name: "Green", color: "green", yards: [415, 300, 361, 437, 114, 308, 113, 280, 264, 362, 298, 290, 118, 296, 416, 123, 297, 313], total: 5105 },
  ],
};

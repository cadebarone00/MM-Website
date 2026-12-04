import type { CourseCard } from "../build-course-sql.ts";

/**
 * Butterfield Trail Golf Club, El Paso, TX (Tom Fazio, 2007): GolfPass scorecard. Par 72. Iron rated though its holes add
 * up to 7309 and the rating says 7307 (2 yds: a typo). Copper has men's and women's ratings. GolfPass's Bronze row is a copy
 * of Copper (6008, but rated at 5053), so Bronze is left off.
 */
export const course: CourseCard = {
  slug: "butterfield-trail-golf-club-el-paso-tx",
  name: "Butterfield Trail Golf Club",
  city: "El Paso", state: "TX", timezone: "America/Denver", added: "2026-12-03",
  attribution: "Entered by The Maroon from the GolfPass scorecard page (looked up by Claude for the owner, 2026-12-03)",
  note: "Looked up 2026-12-03 (GolfPass). Men's handicaps.",
  par: [4, 5, 4, 3, 4, 5, 3, 4, 4, 3, 4, 4, 4, 5, 4, 4, 3, 5],
  strokeIndex: [10, 2, 4, 12, 16, 8, 18, 6, 14, 15, 7, 13, 9, 5, 17, 1, 11, 3],
  tees: [
    { name: "Iron", color: "black", men: [72.8, 130], yards: [433, 543, 476, 226, 365, 600, 186, 453, 403, 170, 456, 376, 450, 520, 343, 510, 233, 566], total: 7309 },
    { name: "Gold", color: "gold", men: [71.1, 127], yards: [410, 530, 450, 200, 346, 573, 163, 430, 376, 143, 430, 351, 426, 490, 323, 480, 201, 543], total: 6865 },
    { name: "Silver", color: "silver", men: [69.2, 123], yards: [395, 510, 426, 190, 325, 533, 153, 406, 353, 133, 408, 326, 400, 473, 303, 453, 173, 520], total: 6480 },
    { name: "Copper", color: "copper", men: [66.9, 117], women: [72.3, 129], yards: [358, 453, 403, 175, 308, 523, 135, 386, 323, 119, 393, 308, 369, 456, 268, 418, 153, 460], total: 6008 },
  ],
};

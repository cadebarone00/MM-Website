import type { CourseCard } from "../build-course-sql.ts";

/**
 * Ascarate Golf Course (the main 18), El Paso, TX: GolfPass scorecard. Par 71. White and Red rated from GolfLink's card (same
 * hole yardages: White 68.3 / 115, Red 65.2 / 110, women 68.8 / 118). Black and Blue unrated: GolfLink's ratings are for 6892 /
 * 6510, GolfPass's holes add up to 6897 / 6502. Silver (3922) has no rating. The 9-hole Delta course isn't included.
 */
export const course: CourseCard = {
  slug: "ascarate-golf-course-el-paso-tx",
  name: "Ascarate Golf Course",
  city: "El Paso", state: "TX", timezone: "America/Denver", added: "2026-12-03",
  attribution: "Entered by The Maroon from the GolfPass scorecard page, ratings from GolfLink (looked up by Claude for the owner, 2026-12-03)",
  note: "Looked up 2026-12-03 (GolfPass card; White / Red ratings from GolfLink). Men's handicaps.",
  par: [4, 4, 3, 4, 3, 4, 4, 4, 5, 4, 3, 5, 4, 5, 4, 3, 4, 4],
  strokeIndex: [9, 13, 15, 3, 1, 11, 5, 17, 7, 18, 14, 12, 16, 4, 2, 10, 6, 8],
  tees: [
    { name: "Black", color: "black", yards: [385, 425, 183, 415, 253, 399, 374, 320, 600, 377, 204, 521, 377, 566, 440, 197, 420, 441], total: 6897 },
    { name: "Blue", color: "blue", yards: [371, 371, 170, 402, 218, 367, 369, 307, 548, 370, 191, 494, 372, 544, 418, 182, 402, 406], total: 6502 },
    { name: "White", color: "white", men: [68.3, 115], yards: [361, 353, 159, 389, 204, 345, 361, 297, 538, 363, 170, 478, 355, 536, 365, 164, 382, 391], total: 6211 },
    { name: "Red", color: "red", men: [65.2, 110], women: [68.8, 118], yards: [346, 333, 99, 301, 194, 333, 350, 287, 472, 307, 161, 470, 346, 457, 360, 94, 309, 337], total: 5556 },
    { name: "Silver", color: "silver", yards: [262, 206, 62, 181, 111, 210, 144, 182, 377, 257, 95, 334, 239, 400, 360, 63, 209, 230], total: 3922 },
  ],
};

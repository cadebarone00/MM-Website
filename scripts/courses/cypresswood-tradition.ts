import type { CourseCard } from "../build-course-sql.ts";

/**
 * Cypresswood Golf Club, Tradition course, Spring, TX (Houston): GolfPass scorecard. Par 72. Silver's holes add to 5396 but
 * its rating is for 5441, so Silver isn't rated. Copper adds to 4786 (rated as 4785, women's).
 */
export const course: CourseCard = {
  slug: "cypresswood-tradition-spring-tx",
  name: "Cypresswood - Tradition",
  city: "Spring", state: "TX", timezone: "America/Chicago", added: "2026-11-30",
  attribution: "Entered by The Maroon from the GolfPass scorecard page (looked up by Claude for the owner, 2026-11-30)",
  note: "Looked up 2026-11-30 (GolfPass). Men's handicaps; Silver unrated (5396 vs 5441); Copper women's rating (1 yard off).",
  par: [4, 4, 3, 4, 5, 4, 5, 3, 4, 4, 3, 5, 4, 3, 4, 4, 4, 5],
  strokeIndex: [7, 17, 11, 1, 3, 13, 9, 15, 5, 14, 8, 10, 6, 18, 12, 2, 16, 4],
  tees: [
    { name: "Black", color: "black", men: [74.6, 140], yards: [463, 384, 203, 448, 606, 376, 528, 196, 453, 405, 236, 543, 464, 185, 394, 472, 318, 546], total: 7220 },
    { name: "Blue", color: "blue", men: [72.0, 135], yards: [373, 356, 195, 422, 565, 343, 508, 169, 409, 370, 211, 518, 423, 169, 357, 439, 291, 520], total: 6638 },
    { name: "White", color: "white", men: [69.9, 125], women: [75.5, 135], yards: [348, 328, 169, 398, 547, 311, 482, 169, 394, 348, 187, 468, 395, 151, 328, 378, 265, 496], total: 6162 },
    { name: "Silver", color: "silver", yards: [348, 328, 129, 328, 461, 277, 482, 107, 305, 315, 153, 413, 348, 106, 328, 318, 215, 435], total: 5396 },
    { name: "Copper", color: "copper", women: [67.8, 117], yards: [296, 287, 117, 242, 411, 277, 388, 107, 284, 315, 131, 400, 318, 76, 245, 291, 215, 386], total: 4786 },
  ],
};

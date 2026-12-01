import type { CourseCard } from "../build-course-sql.ts";

/**
 * PGA West, Stadium Course (Pete Dye), La Quinta, CA: GolfPass scorecard. Par 72. Every rated tee matches; Black/Blue,
 * White/Gold and Red/Silver have no rating.
 */
export const course: CourseCard = {
  slug: "pga-west-stadium-la-quinta-ca",
  name: "PGA West - Stadium",
  city: "La Quinta", state: "CA", timezone: "America/Los_Angeles", added: "2026-11-30",
  attribution: "Entered by The Maroon from the GolfPass scorecard page (looked up by Claude for the owner, 2026-11-30)",
  note: "Looked up 2026-11-30 (GolfPass). Men's handicaps; men's and women's ratings; three combo tees unrated.",
  par: [4, 4, 4, 3, 5, 3, 4, 5, 4, 4, 5, 4, 3, 4, 4, 5, 3, 4],
  strokeIndex: [9, 15, 3, 17, 7, 5, 11, 13, 1, 6, 8, 18, 10, 12, 4, 16, 14, 2],
  tees: [
    { name: "Black", color: "black", men: [75.8, 148], women: [82.5, 154], yards: [445, 371, 471, 192, 535, 255, 346, 559, 452, 416, 617, 363, 214, 389, 468, 600, 168, 439], total: 7300 },
    { name: "Black/Blue", color: "combo", yards: [382, 371, 448, 170, 535, 223, 346, 559, 430, 416, 591, 363, 195, 389, 436, 600, 146, 405], total: 7005 },
    { name: "Blue", color: "blue", men: [73.1, 140], women: [79.3, 147], yards: [382, 348, 448, 170, 514, 223, 309, 526, 430, 380, 591, 347, 195, 372, 436, 517, 146, 405], total: 6739 },
    { name: "Blue/White", color: "combo", men: [71.2, 136], women: [77.2, 142], yards: [358, 348, 383, 170, 514, 187, 309, 526, 382, 351, 530, 347, 167, 372, 404, 517, 131, 387], total: 6383 },
    { name: "White", color: "white", men: [70.2, 133], women: [75.9, 139], yards: [358, 328, 383, 151, 496, 187, 295, 486, 382, 351, 530, 308, 167, 348, 404, 474, 131, 387], total: 6166 },
    { name: "White/Gold", color: "combo", yards: [334, 328, 356, 133, 496, 146, 295, 486, 362, 327, 482, 308, 167, 328, 367, 474, 131, 318], total: 5838 },
    { name: "Gold", color: "gold", men: [67.9, 125], women: [73.9, 134], yards: [334, 320, 356, 133, 460, 146, 281, 471, 362, 327, 482, 287, 153, 328, 367, 463, 112, 318], total: 5700 },
    { name: "Gold/Red", color: "combo", men: [66.4, 120], women: [71.7, 130], yards: [334, 320, 327, 111, 437, 133, 281, 429, 313, 327, 442, 287, 105, 328, 338, 428, 112, 318], total: 5370 },
    { name: "Red", color: "red", men: [65.1, 115], women: [69.9, 127], yards: [304, 290, 327, 111, 437, 133, 240, 429, 313, 294, 442, 249, 105, 293, 338, 428, 83, 276], total: 5092 },
    { name: "Red/Silver", color: "combo", yards: [239, 230, 262, 111, 437, 112, 240, 429, 231, 237, 442, 249, 105, 209, 270, 428, 83, 232], total: 4546 },
    { name: "Silver", color: "silver", men: [60.7, 103], women: [64.2, 114], yards: [239, 230, 262, 106, 335, 112, 190, 358, 231, 237, 350, 220, 94, 209, 270, 343, 66, 232], total: 4084 },
  ],
};

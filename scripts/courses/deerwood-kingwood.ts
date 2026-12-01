import type { CourseCard } from "../build-course-sql.ts";

/**
 * Deerwood Club, Kingwood, TX: GolfPass scorecard. Par 72. Ratings matched by length: Black = Professional (7196), Gold =
 * Forward (5422). Combo and Silver tees have no rating.
 */
export const course: CourseCard = {
  slug: "deerwood-club-kingwood-tx",
  name: "Deerwood Club (Kingwood)",
  city: "Kingwood", state: "TX", timezone: "America/Chicago", added: "2026-11-30",
  attribution: "Entered by The Maroon from the GolfPass scorecard page (looked up by Claude for the owner, 2026-11-30)",
  note: "Looked up 2026-11-30 (GolfPass). Men's handicaps; ratings matched by length; combo and Silver unrated.",
  par: [4, 4, 4, 3, 5, 4, 5, 3, 4, 5, 4, 3, 4, 4, 4, 5, 3, 4],
  strokeIndex: [14, 2, 10, 18, 8, 16, 6, 12, 4, 3, 11, 15, 1, 5, 13, 9, 17, 7],
  tees: [
    { name: "Black", color: "black", men: [75.2, 131], yards: [420, 468, 397, 170, 565, 381, 511, 196, 459, 610, 419, 210, 453, 420, 371, 513, 191, 442], total: 7196 },
    { name: "Black/Green", color: "combo", yards: [369, 428, 397, 170, 524, 381, 511, 166, 406, 610, 389, 150, 425, 384, 371, 513, 191, 442], total: 6827 },
    { name: "Green", color: "green", men: [72.5, 124], yards: [369, 428, 369, 136, 524, 364, 488, 166, 406, 552, 389, 150, 425, 384, 355, 478, 175, 418], total: 6576 },
    { name: "Green/White", color: "combo", yards: [349, 396, 349, 136, 483, 364, 488, 166, 386, 514, 389, 150, 397, 348, 355, 478, 175, 393], total: 6316 },
    { name: "White", color: "white", men: [70.5, 123], women: [76.0, 138], yards: [349, 396, 349, 120, 483, 346, 465, 136, 386, 514, 372, 135, 397, 348, 340, 460, 150, 393], total: 6139 },
    { name: "Blue", color: "blue", men: [68.8, 118], women: [74.3, 134], yards: [329, 370, 315, 120, 483, 328, 465, 126, 346, 476, 347, 135, 372, 312, 299, 460, 150, 368], total: 5801 },
    { name: "Gold", color: "gold", men: [67.0, 116], women: [72.2, 126], yards: [329, 324, 315, 95, 442, 328, 442, 106, 319, 476, 308, 111, 285, 312, 289, 438, 135, 368], total: 5422 },
    { name: "Silver", color: "silver", yards: [226, 242, 196, 48, 312, 270, 338, 106, 220, 396, 215, 63, 205, 182, 152, 330, 78, 277], total: 3856 },
  ],
};

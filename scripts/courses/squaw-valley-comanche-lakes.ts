import type { CourseCard } from "../build-course-sql.ts";

/**
 * Squaw Valley Golf Course, Comanche Lakes, Glen Rose, TX: from the GolfPass scorecard (owner asked Claude to look it
 * up, 2026-11-30). Par 72. Men's ratings; Red has only a women's rating.
 */
export const course: CourseCard = {
  slug: "squaw-valley-comanche-lakes-glen-rose-tx",
  name: "Squaw Valley Golf Course - Comanche Lakes",
  city: "Glen Rose", state: "TX", timezone: "America/Chicago", added: "2026-11-30",
  attribution: "Entered by The Maroon from the GolfPass scorecard page (found by Claude for the owner, 2026-11-30)",
  note: "Looked up 2026-11-30 (GolfPass). Men's handicaps; men's ratings, women's for Red.",
  par: [4, 5, 3, 4, 4, 5, 3, 4, 4, 4, 3, 4, 3, 5, 4, 4, 4, 5],
  strokeIndex: [5, 11, 15, 17, 3, 13, 9, 7, 1, 18, 8, 2, 14, 12, 6, 4, 10, 16],
  tees: [
    { name: "Gold", color: "gold", men: [73.9, 132], yards: [445, 540, 176, 357, 434, 520, 205, 387, 461, 332, 195, 464, 177, 535, 421, 431, 411, 509], total: 7000 },
    { name: "Blue", color: "blue", men: [72.2, 127], yards: [389, 528, 167, 334, 407, 496, 186, 364, 446, 318, 182, 452, 172, 515, 395, 409, 386, 487], total: 6633 },
    { name: "White", color: "white", men: [69.9, 121], yards: [369, 503, 132, 303, 370, 477, 154, 331, 425, 283, 169, 412, 162, 478, 367, 387, 356, 465], total: 6143 },
    { name: "Black", color: "black", men: [68.3, 118], yards: [349, 466, 102, 281, 336, 459, 115, 305, 404, 247, 150, 380, 128, 446, 337, 333, 322, 437], total: 5597 },
    { name: "Red", color: "red", women: [70.3, 119], yards: [327, 438, 100, 263, 301, 433, 108, 274, 368, 223, 90, 359, 110, 412, 304, 314, 281, 411], total: 5116 },
  ],
};

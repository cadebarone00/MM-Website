import type { CourseCard } from "../build-course-sql.ts";

/**
 * Granada Golf Course, Hot Springs Village, AR: GolfPass scorecard. Par 72. Combo and Orange tees have no rating.
 */
export const course: CourseCard = {
  slug: "hot-springs-village-granada-ar",
  name: "Hot Springs Village - Granada",
  city: "Hot Springs Village", state: "AR", timezone: "America/Chicago", added: "2026-11-30",
  attribution: "Entered by The Maroon from the GolfPass scorecard page (looked up by Claude for the owner, 2026-11-30)",
  note: "Looked up 2026-11-30 (GolfPass). Men's handicaps; men's ratings, women's for White / Silver / Gold; combos and Orange unrated.",
  par: [5, 4, 4, 4, 5, 3, 4, 3, 4, 4, 3, 5, 3, 4, 5, 4, 4, 4],
  strokeIndex: [3, 13, 1, 5, 7, 17, 9, 15, 11, 14, 16, 8, 18, 10, 2, 12, 4, 6],
  tees: [
    { name: "Black", color: "black", men: [74.7, 137], yards: [561, 330, 451, 424, 509, 204, 419, 205, 400, 340, 197, 500, 175, 430, 582, 413, 461, 436], total: 7037 },
    { name: "Blue", color: "blue", men: [72.2, 132], yards: [535, 312, 423, 401, 484, 180, 398, 182, 373, 319, 169, 467, 113, 407, 557, 382, 434, 399], total: 6535 },
    { name: "Blue/White", color: "combo", yards: [535, 287, 396, 372, 484, 180, 363, 182, 343, 294, 169, 467, 113, 376, 557, 344, 402, 360], total: 6224 },
    { name: "White", color: "white", men: [70.1, 126], women: [74.8, 131], yards: [504, 287, 396, 372, 458, 157, 363, 164, 343, 294, 146, 450, 110, 376, 504, 344, 402, 360], total: 6030 },
    { name: "White/Silver", color: "combo", yards: [504, 274, 369, 349, 458, 157, 351, 164, 319, 271, 146, 450, 110, 344, 504, 340, 366, 343], total: 5819 },
    { name: "Silver", color: "silver", men: [68.3, 118], women: [73.6, 128], yards: [481, 274, 369, 349, 428, 132, 351, 145, 319, 271, 126, 435, 107, 344, 432, 340, 366, 343], total: 5612 },
    { name: "Gold", color: "gold", men: [65.4, 114], women: [70.1, 121], yards: [435, 232, 318, 290, 393, 112, 303, 125, 267, 263, 102, 380, 97, 327, 421, 316, 335, 295], total: 5011 },
    { name: "Orange", color: "orange", yards: [359, 224, 259, 266, 317, 104, 235, 111, 219, 190, 103, 316, 92, 241, 402, 236, 298, 241], total: 4213 },
  ],
};

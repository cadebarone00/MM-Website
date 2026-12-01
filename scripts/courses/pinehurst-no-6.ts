import type { CourseCard } from "../build-course-sql.ts";

/**
 * Pinehurst Resort, Pinehurst, NC: No. 6 from GolfPass. Par 72. Every rated tee matches; Cardinal has no rating.
 */
export const course: CourseCard = {
  slug: "pinehurst-no-6-nc",
  name: "Pinehurst No. 6",
  city: "Pinehurst", state: "NC", timezone: "America/New_York", added: "2026-11-30",
  attribution: "Entered by The Maroon from the GolfPass scorecard page (looked up by Claude for the owner, 2026-11-30)",
  note: "Looked up 2026-11-30 (GolfPass). Men's handicaps; men's and women's ratings; Cardinal unrated.",
  par: [4, 5, 3, 4, 4, 5, 3, 4, 4, 5, 4, 4, 3, 4, 5, 3, 4, 4],
  strokeIndex: [3, 13, 15, 7, 1, 17, 11, 9, 5, 18, 8, 2, 12, 6, 16, 14, 10, 4],
  tees: [
    { name: "Gold", color: "gold", men: [74.7, 139], yards: [441, 537, 198, 402, 415, 515, 213, 385, 441, 500, 417, 413, 212, 391, 499, 223, 415, 436], total: 7053 },
    { name: "Blue", color: "blue", men: [72.6, 134], yards: [411, 529, 176, 379, 391, 492, 171, 371, 420, 500, 398, 359, 186, 368, 490, 181, 387, 425], total: 6634 },
    { name: "White", color: "white", men: [70.7, 125], yards: [381, 515, 163, 342, 366, 467, 159, 344, 401, 442, 376, 344, 172, 340, 465, 149, 357, 397], total: 6180 },
    { name: "Fazio", color: "silver", men: [69.5, 122], yards: [355, 461, 136, 310, 366, 467, 159, 344, 381, 442, 355, 344, 146, 340, 465, 149, 332, 355], total: 5907 },
    { name: "Green", color: "green", men: [68.3, 120], women: [73.5, 128], yards: [355, 461, 136, 310, 339, 452, 151, 324, 381, 403, 355, 322, 146, 313, 413, 135, 332, 355], total: 5683 },
    { name: "Cardinal", color: "red", yards: [322, 461, 136, 310, 324, 452, 131, 294, 335, 403, 355, 269, 146, 272, 413, 135, 306, 291], total: 5355 },
    { name: "Red", color: "red", men: [64.3, 112], women: [69.7, 120], yards: [322, 422, 112, 239, 324, 397, 131, 294, 335, 377, 278, 269, 132, 272, 399, 92, 306, 291], total: 4992 },
    { name: "Yellow", color: "yellow", men: [62.2, 105], women: [65.6, 108], yards: [234, 330, 112, 239, 240, 338, 131, 275, 250, 314, 278, 200, 100, 272, 340, 92, 235, 220], total: 4200 },
  ],
};

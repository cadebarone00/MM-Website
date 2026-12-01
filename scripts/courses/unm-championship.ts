import type { CourseCard } from "../build-course-sql.ts";

/**
 * University of New Mexico Championship Golf Course, Albuquerque, NM: GolfPass scorecard. Par 72. Every tee matches its
 * rating.
 */
export const course: CourseCard = {
  slug: "unm-championship-albuquerque-nm",
  name: "UNM Championship Golf Course",
  city: "Albuquerque", state: "NM", timezone: "America/Denver", added: "2026-11-30",
  attribution: "Entered by The Maroon from the GolfPass scorecard page (looked up by Claude for the owner, 2026-11-30)",
  note: "Looked up 2026-11-30 (GolfPass). Men's handicaps; men's and women's ratings.",
  par: [5, 4, 3, 4, 4, 4, 4, 3, 5, 4, 3, 4, 4, 5, 4, 3, 4, 5],
  strokeIndex: [11, 13, 17, 15, 3, 5, 1, 9, 7, 2, 16, 10, 4, 6, 8, 18, 14, 12],
  tees: [
    { name: "Black/Lobo", color: "black", men: [75.2, 134], yards: [544, 454, 163, 376, 492, 428, 520, 267, 606, 517, 220, 402, 508, 579, 360, 198, 377, 544], total: 7555 },
    { name: "Gold", color: "gold", men: [74.2, 131], yards: [535, 432, 154, 363, 459, 414, 483, 251, 580, 480, 207, 393, 458, 557, 349, 196, 368, 522], total: 7201 },
    { name: "Blue", color: "blue", men: [72.3, 128], yards: [527, 422, 147, 357, 413, 404, 460, 231, 573, 456, 189, 385, 443, 536, 341, 184, 358, 487], total: 6913 },
    { name: "White", color: "white", men: [70.5, 126], yards: [506, 397, 141, 349, 404, 386, 425, 170, 549, 451, 155, 378, 388, 508, 336, 178, 343, 475], total: 6539 },
    { name: "Silver", color: "silver", men: [67.7, 119], women: [72.7, 136], yards: [489, 372, 136, 342, 370, 315, 375, 139, 474, 407, 144, 326, 374, 497, 274, 153, 301, 422], total: 5910 },
    { name: "Cherry", color: "red", men: [65.3, 114], women: [69.8, 129], yards: [420, 309, 127, 306, 324, 315, 375, 139, 474, 344, 113, 267, 307, 426, 274, 145, 293, 422], total: 5380 },
  ],
};

import type { CourseCard } from "../build-course-sql.ts";

/**
 * Lone Star Golf Club, El Paso, TX: GolfPass scorecard. Par 71. Black / Blue / White rated (their yardages add up to the
 * rated lengths). Silver has no rating; GolfPass's Red (W) rating is for 5299 yds, not this 4406-yd Red, so Red is unrated.
 */
export const course: CourseCard = {
  slug: "lone-star-golf-club-el-paso-tx",
  name: "Lone Star Golf Club",
  city: "El Paso", state: "TX", timezone: "America/Denver", added: "2026-12-03",
  attribution: "Entered by The Maroon from the GolfPass scorecard page (looked up by Claude for the owner, 2026-12-03)",
  note: "Looked up 2026-12-03 (GolfPass). Men's handicaps.",
  par: [4, 5, 3, 4, 4, 4, 3, 5, 4, 4, 4, 4, 3, 4, 3, 4, 4, 5],
  strokeIndex: [12, 2, 18, 4, 14, 8, 16, 6, 10, 9, 1, 17, 5, 7, 15, 3, 13, 11],
  tees: [
    { name: "Black", color: "black", men: [69.8, 124], yards: [321, 546, 181, 384, 369, 388, 186, 513, 391, 369, 438, 364, 206, 414, 196, 434, 377, 526], total: 6603 },
    { name: "Blue", color: "blue", men: [69.4, 122], yards: [314, 528, 162, 375, 355, 370, 174, 503, 380, 355, 424, 360, 187, 394, 181, 407, 363, 468], total: 6300 },
    { name: "White", color: "white", men: [68.4, 120], yards: [302, 511, 140, 364, 342, 346, 160, 482, 362, 344, 407, 302, 170, 372, 166, 389, 346, 450], total: 5955 },
    { name: "Silver", color: "silver", yards: [292, 493, 116, 344, 332, 307, 147, 398, 343, 333, 343, 256, 162, 316, 148, 367, 335, 373], total: 5405 },
    { name: "Red", color: "red", yards: [227, 387, 116, 344, 257, 248, 101, 337, 250, 245, 275, 256, 120, 243, 116, 252, 256, 376], total: 4406 },
  ],
};

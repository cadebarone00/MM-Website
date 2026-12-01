import type { CourseCard } from "../build-course-sql.ts";

/**
 * Kohanaiki Club, Kailua-Kona, HI: GolfPass scorecard. Par 72. Every tee matches its rating.
 */
export const course: CourseCard = {
  slug: "kohanaiki-club-kailua-kona-hi",
  name: "Kohanaiki",
  city: "Kailua-Kona", state: "HI", timezone: "Pacific/Honolulu", added: "2026-11-30",
  attribution: "Entered by The Maroon from the GolfPass scorecard page (looked up by Claude for the owner, 2026-11-30)",
  note: "Looked up 2026-11-30 (GolfPass). Men's handicaps; men's and women's ratings.",
  par: [5, 3, 4, 4, 3, 4, 4, 5, 4, 4, 4, 5, 3, 4, 4, 3, 5, 4],
  strokeIndex: [18, 16, 6, 8, 10, 4, 2, 14, 12, 15, 17, 5, 11, 7, 3, 13, 9, 1],
  tees: [
    { name: "Championship", color: "black", men: [75.7, 138], yards: [516, 198, 481, 437, 233, 452, 421, 533, 371, 405, 374, 637, 202, 374, 430, 225, 594, 446], total: 7329 },
    { name: "Jones", color: "blue", men: [73.2, 134], yards: [495, 172, 438, 403, 219, 426, 400, 503, 345, 378, 338, 613, 182, 348, 410, 182, 548, 432], total: 6832 },
    { name: "Jones Composite", color: "combo", men: [72.4, 131], yards: [495, 172, 407, 403, 196, 398, 400, 480, 345, 378, 305, 580, 154, 348, 410, 182, 516, 411], total: 6580 },
    { name: "Member", color: "white", men: [71.3, 128], women: [76.9, 143], yards: [477, 149, 407, 368, 175, 398, 379, 480, 332, 348, 305, 543, 154, 310, 382, 165, 516, 411], total: 6299 },
    { name: "Member Composite", color: "combo", men: [69.2, 126], yards: [477, 149, 375, 341, 154, 378, 338, 480, 332, 320, 305, 502, 127, 310, 356, 147, 498, 411], total: 6000 },
    { name: "Pinetres", color: "green", men: [66.5, 116], women: [71.6, 129], yards: [460, 149, 339, 341, 154, 331, 338, 402, 266, 320, 305, 432, 127, 276, 334, 147, 420, 319], total: 5460 },
    { name: "Forward", color: "red", men: [65.0, 112], women: [69.7, 122], yards: [402, 117, 339, 309, 135, 331, 338, 363, 242, 285, 279, 432, 127, 276, 284, 136, 420, 311], total: 5126 },
  ],
};

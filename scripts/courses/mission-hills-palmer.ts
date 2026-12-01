import type { CourseCard } from "../build-course-sql.ts";

/**
 * Mission Hills Country Club, Rancho Mirage, CA (Palm Springs area), Arnold Palmer course: GolfPass scorecard. Par 72. Gold, Blue,
 * White rated (White adds to 6137, rated as 6138). Silver (5729 vs 5834) and Red (5476 vs 5497) and combos unrated.
 */
export const course: CourseCard = {
  slug: "mission-hills-arnold-palmer-rancho-mirage-ca",
  name: "Mission Hills CC - Arnold Palmer",
  city: "Rancho Mirage", state: "CA", timezone: "America/Los_Angeles", added: "2026-11-30",
  attribution: "Entered by The Maroon from the GolfPass scorecard page (looked up by Claude for the owner, 2026-11-30)",
  note: "Looked up 2026-11-30 (GolfPass). Men's handicaps; combo tees and tees whose holes don't add up to the rated length are unrated.",
  par: [4, 4, 5, 3, 4, 5, 3, 4, 4, 4, 3, 4, 4, 4, 5, 4, 3, 5],
  strokeIndex: [11, 5, 9, 15, 3, 7, 17, 13, 1, 16, 18, 2, 6, 14, 8, 4, 10, 12],
  tees: [
    { name: "Gold", color: "gold", men: [72.9, 132], yards: [406, 418, 518, 166, 413, 517, 174, 372, 434, 404, 175, 393, 405, 384, 494, 408, 208, 545], total: 6834 },
    { name: "Blue", color: "blue", men: [71.3, 128], yards: [401, 411, 512, 156, 393, 492, 145, 355, 415, 370, 175, 379, 389, 374, 481, 387, 190, 474], total: 6499 },
    { name: "White", color: "white", men: [69.9, 126], yards: [385, 382, 480, 147, 384, 488, 141, 341, 402, 354, 152, 346, 367, 369, 451, 324, 167, 457], total: 6137 },
    { name: "White/Silver", color: "combo", yards: [385, 337, 480, 137, 384, 450, 141, 341, 378, 354, 152, 319, 320, 369, 442, 313, 139, 457], total: 5898 },
    { name: "Silver", color: "silver", yards: [363, 337, 463, 137, 372, 450, 122, 322, 378, 344, 132, 319, 320, 350, 442, 313, 139, 426], total: 5729 },
    { name: "Silver/Red", color: "combo", yards: [306, 331, 423, 137, 372, 436, 122, 322, 376, 344, 132, 319, 291, 340, 442, 313, 136, 409], total: 5551 },
    { name: "Red", color: "red", yards: [306, 331, 423, 123, 367, 436, 119, 298, 376, 339, 121, 312, 291, 350, 433, 306, 136, 409], total: 5476 },
  ],
};

import type { CourseCard } from "../build-course-sql.ts";

/**
 * Hawks Creek Golf Club, Fort Worth, TX: GolfPass scorecard. Par 72. Every tee matches its rating (Silver: women's).
 */
export const course: CourseCard = {
  slug: "hawks-creek-golf-club-fort-worth-tx",
  name: "Hawks Creek Golf Club",
  city: "Fort Worth", state: "TX", timezone: "America/Chicago", added: "2026-11-30",
  attribution: "Entered by The Maroon from the GolfPass scorecard page (looked up by Claude for the owner, 2026-11-30)",
  note: "Looked up 2026-11-30 (GolfPass). Men's handicaps; men's ratings, women's for Silver.",
  par: [4, 4, 4, 3, 5, 4, 3, 4, 5, 3, 4, 5, 4, 4, 4, 4, 3, 5],
  strokeIndex: [11, 7, 3, 13, 17, 1, 15, 9, 5, 14, 4, 16, 8, 2, 12, 10, 18, 6],
  tees: [
    { name: "Gold", color: "gold", men: [74.0, 137], yards: [337, 375, 406, 192, 468, 428, 190, 381, 547, 215, 501, 475, 441, 444, 371, 412, 139, 576], total: 6898 },
    { name: "Blue", color: "blue", men: [71.8, 133], yards: [328, 364, 398, 174, 454, 380, 170, 365, 525, 180, 460, 455, 421, 423, 339, 401, 129, 549], total: 6515 },
    { name: "White", color: "white", men: [69.6, 127], yards: [302, 323, 384, 155, 437, 344, 148, 336, 486, 150, 425, 425, 387, 394, 331, 368, 123, 522], total: 6040 },
    { name: "Silver", color: "silver", women: [72.9, 133], yards: [276, 291, 303, 137, 375, 295, 126, 320, 469, 120, 395, 400, 368, 355, 301, 348, 101, 468], total: 5448 },
  ],
};

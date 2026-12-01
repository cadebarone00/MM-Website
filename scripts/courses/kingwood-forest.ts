import type { CourseCard } from "../build-course-sql.ts";

/**
 * Kingwood Country Club, Forest course, Kingwood, TX: GolfPass scorecard. Par 72. Combo tees have no rating; Silver adds
 * to 5564 (rated as 5565).
 */
export const course: CourseCard = {
  slug: "kingwood-country-club-forest-tx",
  name: "Kingwood CC - Forest",
  city: "Kingwood", state: "TX", timezone: "America/Chicago", added: "2026-11-30",
  attribution: "Entered by The Maroon from the GolfPass scorecard page (looked up by Claude for the owner, 2026-11-30)",
  note: "Looked up 2026-11-30 (GolfPass). Men's handicaps; men's ratings, women's for White and Silver; combo tees unrated.",
  par: [4, 4, 5, 3, 5, 3, 4, 4, 4, 5, 3, 4, 4, 3, 4, 4, 5, 4],
  strokeIndex: [13, 7, 3, 17, 1, 15, 5, 9, 11, 10, 16, 8, 14, 18, 6, 12, 2, 4],
  tees: [
    { name: "Gold", color: "gold", men: [74.0, 138], yards: [371, 425, 522, 202, 530, 158, 478, 414, 426, 510, 210, 343, 369, 178, 473, 392, 602, 455], total: 7058 },
    { name: "Gold/Blue", color: "combo", yards: [371, 389, 522, 176, 530, 158, 445, 395, 426, 484, 177, 343, 334, 147, 437, 392, 602, 455], total: 6783 },
    { name: "Blue", color: "blue", men: [71.5, 129], yards: [346, 389, 495, 176, 508, 134, 445, 395, 386, 484, 177, 322, 334, 147, 437, 373, 574, 428], total: 6550 },
    { name: "Blue/White", color: "combo", yards: [346, 365, 469, 176, 508, 134, 416, 360, 350, 484, 155, 322, 334, 147, 411, 373, 551, 381], total: 6282 },
    { name: "White", color: "white", men: [69.9, 124], women: [76.2, 142], yards: [323, 365, 469, 142, 482, 114, 416, 360, 350, 465, 155, 305, 322, 121, 411, 350, 551, 381], total: 6082 },
    { name: "White/Silver", color: "combo", yards: [323, 325, 469, 142, 455, 114, 389, 345, 350, 465, 124, 305, 322, 121, 388, 315, 508, 355], total: 5815 },
    { name: "Silver", color: "silver", men: [67.5, 118], women: [72.2, 125], yards: [289, 325, 434, 119, 455, 97, 389, 345, 311, 439, 124, 288, 282, 101, 388, 315, 508, 355], total: 5564 },
  ],
};

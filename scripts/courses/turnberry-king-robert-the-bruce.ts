import type { CourseCard } from "../build-course-sql.ts";

/**
 * Trump Turnberry, King Robert the Bruce, Turnberry, Ayrshire, Scotland: from the GolfPass scorecard (owner asked
 * Claude to look it up, 2026-11-30). Par 72. Men's ratings for Black, White, Yellow; Red has only a women's rating.
 */
export const course: CourseCard = {
  slug: "trump-turnberry-king-robert-the-bruce",
  name: "Trump Turnberry - King Robert the Bruce",
  city: "Turnberry", state: "Ayrshire", country: "GB", timezone: "Europe/London", added: "2026-11-30",
  attribution: "Entered by The Maroon from the GolfPass scorecard page (found by Claude for the owner, 2026-11-30)",
  note: "Looked up 2026-11-30 (GolfPass). Men's par and handicaps; men's ratings Black/White/Yellow, women's for Red.",
  par: [5, 3, 4, 4, 4, 3, 4, 5, 4, 3, 5, 3, 4, 5, 4, 3, 4, 5],
  strokeIndex: [8, 16, 18, 6, 4, 14, 10, 12, 2, 17, 5, 13, 7, 9, 3, 15, 1, 11],
  tees: [
    { name: "Black", color: "black", men: [74.8, 130], yards: [618, 180, 332, 407, 461, 188, 406, 534, 451, 166, 586, 206, 426, 536, 481, 177, 494, 554], total: 7203 },
    { name: "White", color: "white", men: [72.0, 125], women: [78.2, 139], yards: [541, 163, 321, 393, 449, 178, 383, 485, 406, 159, 556, 177, 368, 507, 426, 146, 424, 512], total: 6594 },
    { name: "Yellow", color: "yellow", men: [70.6, 123], women: [76.5, 135], yards: [518, 153, 318, 381, 407, 168, 363, 468, 389, 148, 540, 158, 352, 500, 416, 126, 408, 486], total: 6299 },
    { name: "Red", color: "red", women: [73.7, 129], yards: [475, 141, 310, 365, 361, 157, 343, 423, 356, 142, 483, 133, 307, 426, 403, 113, 388, 441], total: 5767 },
  ],
};

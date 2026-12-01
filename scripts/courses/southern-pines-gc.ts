import type { CourseCard } from "../build-course-sql.ts";

/**
 * Southern Pines Golf Club, Southern Pines, NC: GolfPass scorecard. Par 71. Only Red matches its rated length; Blue
 * (6268 vs 6354), White (6005 vs 6086) and Gold (5701 vs 5724) are unrated.
 */
export const course: CourseCard = {
  slug: "southern-pines-golf-club-nc",
  name: "Southern Pines Golf Club",
  city: "Southern Pines", state: "NC", timezone: "America/New_York", added: "2026-11-30",
  attribution: "Entered by The Maroon from the GolfPass scorecard page (looked up by Claude for the owner, 2026-11-30)",
  note: "Looked up 2026-11-30 (GolfPass). Men's handicaps; only Red rated.",
  par: [4, 5, 3, 4, 5, 4, 3, 4, 3, 4, 4, 4, 4, 3, 5, 4, 4, 4],
  strokeIndex: [11, 7, 13, 3, 5, 1, 17, 9, 15, 10, 14, 2, 8, 18, 6, 16, 4, 12],
  tees: [
    { name: "Blue", color: "blue", yards: [361, 486, 197, 385, 534, 423, 163, 373, 181, 333, 312, 410, 400, 172, 476, 312, 410, 340], total: 6268 },
    { name: "White", color: "white", yards: [353, 474, 173, 368, 507, 405, 145, 362, 164, 322, 288, 405, 388, 162, 460, 303, 397, 329], total: 6005 },
    { name: "Gold", color: "gold", yards: [337, 466, 153, 351, 474, 397, 140, 333, 144, 321, 274, 389, 360, 147, 443, 282, 387, 303], total: 5701 },
    { name: "Red", color: "red", men: [65.6, 114], women: [71.1, 125], yards: [299, 438, 132, 351, 474, 390, 89, 292, 125, 295, 242, 390, 315, 136, 424, 280, 345, 301], total: 5318 },
  ],
};

import type { CourseCard } from "../build-course-sql.ts";

/**
 * Cortez Golf Course, Hot Springs Village, AR: GolfPass scorecard. Par 72. Black adds to 6679 but its rating is for 6672,
 * so Black isn't rated. Combo and Orange tees have no rating.
 */
export const course: CourseCard = {
  slug: "hot-springs-village-cortez-ar",
  name: "Hot Springs Village - Cortez",
  city: "Hot Springs Village", state: "AR", timezone: "America/Chicago", added: "2026-11-30",
  attribution: "Entered by The Maroon from the GolfPass scorecard page (looked up by Claude for the owner, 2026-11-30)",
  note: "Looked up 2026-11-30 (GolfPass). Men's handicaps; Black unrated (6679 vs 6672); combos and Orange unrated.",
  par: [4, 5, 4, 4, 4, 3, 5, 3, 4, 4, 5, 3, 4, 4, 4, 4, 3, 5],
  strokeIndex: [9, 1, 11, 15, 7, 17, 5, 13, 3, 2, 8, 16, 6, 12, 10, 14, 18, 4],
  tees: [
    { name: "Black", color: "black", yards: [394, 529, 387, 370, 379, 160, 515, 169, 404, 427, 513, 162, 417, 388, 385, 369, 181, 530], total: 6679 },
    { name: "Blue", color: "blue", men: [71.7, 137], yards: [383, 514, 373, 364, 372, 146, 480, 161, 366, 408, 479, 150, 396, 379, 360, 362, 169, 492], total: 6354 },
    { name: "Blue/White", color: "combo", yards: [361, 514, 339, 318, 350, 146, 480, 161, 346, 376, 479, 150, 370, 362, 345, 346, 169, 492], total: 6104 },
    { name: "White", color: "white", men: [70.4, 128], women: [75.6, 139], yards: [361, 495, 339, 318, 350, 141, 452, 147, 346, 376, 464, 142, 370, 362, 345, 346, 161, 472], total: 5987 },
    { name: "Silver/White", color: "combo", yards: [344, 495, 327, 311, 342, 141, 452, 147, 326, 331, 464, 142, 289, 339, 333, 334, 161, 472], total: 5750 },
    { name: "Silver", color: "silver", men: [67.9, 124], women: [73.3, 135], yards: [344, 478, 327, 311, 342, 129, 426, 127, 326, 331, 416, 132, 289, 339, 333, 334, 150, 454], total: 5588 },
    { name: "Gold", color: "gold", men: [65.2, 118], women: [70.8, 123], yards: [309, 359, 250, 269, 320, 98, 407, 101, 271, 299, 406, 115, 284, 331, 324, 325, 132, 441], total: 5041 },
    { name: "Orange", color: "orange", yards: [250, 301, 218, 221, 197, 93, 332, 92, 218, 245, 344, 100, 242, 226, 226, 251, 91, 362], total: 4009 },
  ],
};

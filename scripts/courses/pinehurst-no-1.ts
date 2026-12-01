import type { CourseCard } from "../build-course-sql.ts";

/**
 * Pinehurst Resort, Pinehurst, NC: No. 1 from GolfPass. Par 70. Blue and White rated. Green adds to 5420 (rated as 5466);
 * Red and Yellow are rated for a par 72, so those are unrated.
 */
export const course: CourseCard = {
  slug: "pinehurst-no-1-nc",
  name: "Pinehurst No. 1",
  city: "Pinehurst", state: "NC", timezone: "America/New_York", added: "2026-11-30",
  attribution: "Entered by The Maroon from the GolfPass scorecard page (looked up by Claude for the owner, 2026-11-30)",
  note: "Looked up 2026-11-30 (GolfPass). Men's handicaps; Blue / White rated only.",
  par: [4, 4, 4, 5, 3, 4, 3, 4, 3, 4, 4, 3, 4, 4, 4, 4, 4, 5],
  strokeIndex: [3, 1, 7, 17, 11, 5, 15, 13, 9, 14, 2, 10, 6, 12, 8, 4, 16, 18],
  tees: [
    { name: "Blue", color: "blue", men: [68.4, 118], yards: [391, 401, 353, 466, 173, 375, 167, 366, 148, 367, 410, 222, 414, 337, 352, 390, 331, 426], total: 6089 },
    { name: "White", color: "white", men: [67.4, 113], women: [73.0, 126], yards: [365, 391, 345, 458, 143, 355, 161, 338, 126, 357, 394, 218, 369, 324, 345, 381, 318, 418], total: 5806 },
    { name: "Green", color: "green", yards: [319, 358, 345, 422, 118, 355, 143, 338, 126, 327, 394, 157, 331, 324, 324, 303, 318, 418], total: 5420 },
    { name: "Red", color: "red", yards: [319, 358, 331, 422, 118, 281, 143, 249, 109, 327, 385, 136, 369, 316, 324, 303, 288, 389], total: 5167 },
    { name: "Yellow", color: "yellow", yards: [237, 358, 250, 340, 90, 215, 104, 249, 106, 242, 262, 136, 331, 227, 235, 227, 288, 300], total: 4197 },
  ],
};

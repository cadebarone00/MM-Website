import type { CourseCard } from "../build-course-sql.ts";

/**
 * Pinehurst Resort, Pinehurst, NC: No. 4 from GolfPass. Par 72. Every rated tee matches; the combo tees have no rating.
 */
export const course: CourseCard = {
  slug: "pinehurst-no-4-nc",
  name: "Pinehurst No. 4",
  city: "Pinehurst", state: "NC", timezone: "America/New_York", added: "2026-11-30",
  attribution: "Entered by The Maroon from the GolfPass scorecard page (looked up by Claude for the owner, 2026-11-30)",
  note: "Looked up 2026-11-30 (GolfPass). Men's handicaps; men's and women's ratings; combo tees unrated.",
  par: [4, 5, 4, 3, 4, 3, 4, 4, 5, 4, 3, 4, 5, 3, 4, 4, 5, 4],
  strokeIndex: [7, 13, 11, 17, 1, 9, 3, 15, 5, 4, 18, 10, 8, 12, 16, 14, 6, 2],
  tees: [
    { name: "Orange", color: "orange", men: [74.9, 138], yards: [450, 512, 431, 153, 489, 217, 439, 409, 527, 432, 174, 453, 529, 216, 398, 321, 590, 487], total: 7227 },
    { name: "Blue", color: "blue", men: [73.7, 135], yards: [420, 498, 411, 140, 481, 200, 421, 402, 517, 420, 165, 440, 521, 207, 386, 298, 573, 461], total: 6961 },
    { name: "Blue/White", color: "combo", yards: [404, 498, 378, 140, 460, 184, 421, 402, 517, 392, 165, 387, 521, 179, 331, 298, 573, 408], total: 6658 },
    { name: "White", color: "white", men: [70.8, 131], women: [76.9, 140], yards: [404, 473, 378, 119, 460, 184, 404, 374, 484, 392, 137, 387, 504, 179, 331, 274, 536, 408], total: 6428 },
    { name: "White/Green", color: "combo", yards: [382, 473, 378, 119, 355, 159, 380, 374, 464, 392, 137, 360, 504, 161, 331, 274, 510, 376], total: 6129 },
    { name: "Green", color: "green", men: [68.5, 123], women: [73.8, 133], yards: [382, 443, 359, 100, 355, 159, 380, 350, 464, 362, 124, 360, 474, 161, 245, 260, 510, 376], total: 5864 },
    { name: "Green/Red", color: "combo", yards: [319, 443, 276, 100, 341, 132, 356, 331, 464, 345, 124, 340, 455, 161, 245, 260, 426, 329], total: 5447 },
    { name: "Red", color: "red", men: [65.4, 116], women: [70.1, 124], yards: [319, 402, 276, 83, 341, 132, 356, 331, 436, 345, 102, 340, 455, 115, 228, 244, 426, 329], total: 5260 },
  ],
};

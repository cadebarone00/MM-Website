import type { CourseCard } from "../build-course-sql.ts";

/**
 * Mid South Club, Southern Pines, NC: GolfPass scorecard. Par 71. Every rated tee matches; combos and Purple have no
 * rating; women's ratings are for a par 72, so not stored.
 */
export const course: CourseCard = {
  slug: "mid-south-club-southern-pines-nc",
  name: "Mid South Club",
  city: "Southern Pines", state: "NC", timezone: "America/New_York", added: "2026-11-30",
  attribution: "Entered by The Maroon from the GolfPass scorecard page (looked up by Claude for the owner, 2026-11-30)",
  note: "Looked up 2026-11-30 (GolfPass). Men's handicaps and ratings; combos and Purple unrated.",
  par: [4, 4, 3, 5, 4, 3, 4, 4, 5, 4, 3, 4, 4, 4, 5, 4, 3, 4],
  strokeIndex: [12, 4, 18, 10, 2, 16, 14, 8, 6, 11, 17, 1, 9, 3, 13, 7, 15, 5],
  tees: [
    { name: "Gold", color: "gold", men: [73.8, 144], yards: [398, 401, 180, 533, 390, 178, 416, 430, 542, 410, 175, 470, 442, 452, 548, 398, 205, 435], total: 7003 },
    { name: "Blue", color: "blue", men: [71.9, 134], yards: [378, 357, 165, 525, 376, 159, 386, 418, 528, 388, 157, 431, 417, 425, 510, 370, 188, 399], total: 6577 },
    { name: "Blue/White", color: "combo", yards: [349, 357, 154, 525, 376, 147, 386, 391, 508, 365, 151, 407, 417, 375, 505, 370, 170, 399], total: 6352 },
    { name: "White", color: "white", men: [69.9, 128], yards: [349, 330, 154, 499, 366, 147, 352, 391, 508, 365, 151, 407, 385, 375, 505, 348, 170, 368], total: 6170 },
    { name: "White/Green", color: "combo", yards: [319, 315, 154, 465, 339, 147, 352, 337, 508, 365, 151, 386, 385, 358, 505, 348, 157, 358], total: 5949 },
    { name: "Green", color: "green", men: [68.0, 117], yards: [319, 315, 113, 465, 339, 125, 342, 337, 455, 305, 126, 386, 349, 358, 476, 330, 157, 358], total: 5655 },
    { name: "Green/Red", color: "combo", yards: [319, 315, 113, 419, 339, 125, 282, 290, 455, 305, 126, 347, 307, 278, 476, 271, 157, 335], total: 5259 },
    { name: "Red", color: "red", men: [63.5, 111], yards: [266, 239, 110, 419, 248, 104, 282, 290, 390, 295, 100, 347, 307, 278, 381, 271, 111, 335], total: 4773 },
    { name: "Purple", color: "purple", yards: [257, 241, 83, 304, 241, 102, 204, 240, 332, 268, 97, 255, 256, 276, 310, 256, 106, 308], total: 4136 },
  ],
};

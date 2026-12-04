import type { CourseCard } from "../build-course-sql.ts";

/**
 * Picacho Hills Country Club, Las Cruces, NM (Joe Finger, 1979): GolfPass scorecard. Par 72. Every tee rated (all add up
 * to their rated lengths); women's ratings where GolfPass lists a (W) tee.
 */
export const course: CourseCard = {
  slug: "picacho-hills-country-club-las-cruces-nm",
  name: "Picacho Hills Country Club",
  city: "Las Cruces", state: "NM", timezone: "America/Denver", added: "2026-12-03",
  attribution: "Entered by The Maroon from the GolfPass scorecard page (looked up by Claude for the owner, 2026-12-03)",
  note: "Looked up 2026-12-03 (GolfPass). Men's handicaps.",
  par: [4, 4, 4, 3, 4, 3, 5, 4, 5, 4, 5, 4, 5, 4, 3, 4, 3, 4],
  strokeIndex: [9, 1, 7, 15, 17, 13, 5, 11, 3, 12, 8, 2, 10, 14, 18, 4, 16, 6],
  tees: [
    { name: "Gold", color: "gold", men: [73.4, 137], yards: [389, 462, 400, 194, 368, 203, 527, 383, 547, 418, 599, 428, 544, 375, 149, 383, 158, 413], total: 6940 },
    { name: "Blue", color: "blue", men: [71.4, 138], yards: [365, 428, 384, 162, 343, 185, 517, 372, 522, 390, 538, 391, 529, 364, 130, 367, 151, 374], total: 6512 },
    { name: "Blue/White", color: "combo", men: [70.7, 137], yards: [365, 411, 384, 125, 343, 170, 492, 372, 522, 373, 538, 391, 520, 347, 130, 352, 134, 374], total: 6343 },
    { name: "White", color: "white", men: [69.6, 132], women: [75.4, 142], yards: [346, 411, 380, 125, 322, 170, 492, 361, 499, 373, 462, 362, 520, 347, 118, 352, 134, 358], total: 6132 },
    { name: "White/Red", color: "combo", men: [68.4, 124], women: [73.8, 140], yards: [346, 372, 380, 125, 258, 170, 428, 296, 499, 373, 444, 328, 520, 269, 118, 260, 134, 336], total: 5656 },
    { name: "Red", color: "red", men: [66.8, 117], women: [72.8, 135], yards: [325, 372, 375, 106, 258, 114, 428, 296, 459, 296, 444, 328, 404, 269, 107, 260, 118, 336], total: 5295 },
    { name: "Green", color: "green", men: [62.7, 111], women: [67.1, 121], yards: [321, 289, 259, 87, 236, 111, 370, 291, 414, 257, 388, 272, 351, 221, 103, 210, 115, 283], total: 4578 },
  ],
};

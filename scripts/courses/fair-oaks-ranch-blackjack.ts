import type { CourseCard } from "../build-course-sql.ts";

/**
 * Fair Oaks Ranch Golf & Country Club, Blackjack course, Fair Oaks Ranch, TX: GolfPass scorecard; every hole yardage
 * matches the club's own Blackjack page (Gold = 6991; GolfPass's tee list rounds it to 7000, rating 74.6 / 129 kept).
 * Ranch, Oaks and Copper/Black have no rating listed.
 */
export const course: CourseCard = {
  slug: "fair-oaks-ranch-blackjack-tx",
  name: "Fair Oaks Ranch - Blackjack",
  city: "Fair Oaks Ranch", state: "TX", timezone: "America/Chicago", added: "2026-11-30",
  attribution: "Entered by The Maroon from the GolfPass scorecard page, yardages matching the club's own course page (looked up by Claude for the owner, 2026-11-30)",
  note: "Looked up 2026-11-30. Men's handicaps; GolfPass per-tee ratings (Gold listed at 7000, card 6991); Ranch / Oaks / Copper-Black unrated.",
  par: [5, 4, 3, 4, 4, 5, 3, 4, 4, 5, 4, 4, 3, 4, 5, 4, 3, 4],
  strokeIndex: [7, 5, 17, 9, 13, 1, 15, 3, 11, 10, 12, 2, 16, 14, 4, 8, 18, 6],
  tees: [
    { name: "Gold", color: "gold", men: [74.6, 129], yards: [560, 368, 221, 407, 418, 558, 171, 422, 457, 534, 396, 366, 183, 385, 576, 382, 172, 415], total: 6991 },
    { name: "Ranch", color: "silver", yards: [530, 368, 200, 407, 418, 558, 142, 395, 403, 534, 370, 366, 158, 385, 576, 337, 172, 359], total: 6678 },
    { name: "Blue", color: "blue", men: [72.0, 125], yards: [530, 356, 200, 390, 399, 540, 142, 395, 403, 517, 370, 345, 158, 354, 552, 337, 147, 359], total: 6494 },
    { name: "Oaks", color: "green", yards: [530, 328, 171, 390, 363, 540, 142, 365, 368, 492, 370, 345, 124, 354, 487, 337, 147, 330], total: 6183 },
    { name: "White", color: "white", men: [69.1, 119], women: [73.9, 123], yards: [480, 328, 171, 343, 363, 513, 129, 365, 368, 492, 325, 322, 124, 315, 487, 296, 119, 330], total: 5870 },
    { name: "Copper", color: "copper", women: [70.1, 113], yards: [423, 283, 123, 319, 310, 480, 87, 320, 332, 437, 276, 287, 115, 278, 467, 277, 100, 322], total: 5236 },
    { name: "Copper/Black", color: "combo", yards: [423, 283, 123, 319, 310, 413, 87, 320, 332, 437, 276, 287, 82, 278, 369, 277, 100, 300], total: 5016 },
  ],
};

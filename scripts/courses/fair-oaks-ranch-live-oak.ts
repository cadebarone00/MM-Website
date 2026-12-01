import type { CourseCard } from "../build-course-sql.ts";

/**
 * Fair Oaks Ranch Golf & Country Club, Live Oak course, Fair Oaks Ranch, TX: GolfPass scorecard; every hole yardage
 * matches the club's own Live Oak page (Invited Clubs). Per-tee ratings from GolfPass (the club page only gives one
 * course figure, 74.6 / 139). Ranch, Oaks and Copper/Black have no rating listed.
 */
export const course: CourseCard = {
  slug: "fair-oaks-ranch-live-oak-tx",
  name: "Fair Oaks Ranch - Live Oak",
  city: "Fair Oaks Ranch", state: "TX", timezone: "America/Chicago", added: "2026-11-30",
  attribution: "Entered by The Maroon from the GolfPass scorecard page, yardages matching the club's own course page (looked up by Claude for the owner, 2026-11-30)",
  note: "Looked up 2026-11-30. Men's handicaps; GolfPass per-tee ratings (men's; women's for White and Copper); Ranch / Oaks / Copper-Black unrated.",
  par: [4, 3, 4, 4, 4, 5, 3, 4, 5, 5, 4, 3, 4, 4, 4, 3, 5, 4],
  strokeIndex: [17, 3, 9, 7, 11, 1, 15, 13, 5, 6, 14, 8, 18, 10, 2, 12, 4, 16],
  tees: [
    { name: "Gold", color: "gold", men: [73.9, 132], yards: [384, 172, 402, 361, 414, 571, 189, 462, 517, 546, 403, 200, 455, 381, 454, 177, 502, 417], total: 7007 },
    { name: "Ranch", color: "silver", yards: [341, 172, 379, 361, 390, 571, 158, 432, 517, 496, 403, 181, 421, 381, 436, 177, 502, 399], total: 6717 },
    { name: "Blue", color: "blue", men: [71.5, 129], yards: [341, 146, 379, 329, 390, 542, 158, 432, 498, 496, 378, 181, 421, 353, 436, 155, 474, 399], total: 6508 },
    { name: "Oaks", color: "green", yards: [341, 146, 379, 317, 367, 542, 128, 407, 498, 496, 345, 160, 421, 353, 382, 155, 421, 375], total: 6233 },
    { name: "White", color: "white", men: [68.9, 122], women: [76.1, 142], yards: [320, 126, 353, 317, 367, 512, 128, 407, 471, 471, 345, 160, 400, 340, 382, 133, 421, 375], total: 6028 },
    { name: "Copper", color: "copper", women: [70.8, 129], yards: [278, 112, 323, 256, 278, 421, 112, 348, 409, 420, 305, 138, 329, 277, 309, 115, 369, 316], total: 5115 },
    { name: "Copper/Black", color: "combo", yards: [278, 112, 323, 256, 278, 421, 88, 348, 409, 420, 277, 111, 329, 277, 309, 115, 342, 316], total: 5009 },
  ],
};

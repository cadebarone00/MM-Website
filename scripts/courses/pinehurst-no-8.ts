import type { CourseCard } from "../build-course-sql.ts";

/**
 * Pinehurst Resort, Pinehurst, NC: No. 8 from GolfPass. Par 72. The hole card is shorter than every rated length (Gold 7063 vs
 * 7099, Blue 6652 vs 6694 …), so no tee was rated at first; newest ratings added by name or length on 2026-11-30 (see note).
 */
export const course: CourseCard = {
  slug: "pinehurst-no-8-nc",
  name: "Pinehurst No. 8",
  city: "Pinehurst", state: "NC", timezone: "America/New_York", added: "2026-11-30",
  attribution: "Entered by The Maroon from the GolfPass scorecard page (looked up by Claude for the owner, 2026-11-30)",
  note: "Looked up 2026-11-30 (GolfPass). Men's handicaps; ratings by length/name match. Ratings 2026-11-30 (owner: use the newest data): newest published rating put on the matching tee (same name, or closest length) where the card's yardage is within about 1.5% of the rated length; the rest stay unrated.",
  par: [4, 5, 4, 4, 3, 5, 4, 3, 4, 4, 5, 4, 3, 4, 3, 4, 5, 4],
  strokeIndex: [15, 9, 11, 5, 17, 1, 13, 7, 3, 6, 4, 18, 12, 8, 16, 10, 14, 2],
  tees: [
    { name: "Gold", color: "gold", men: [74.1, 137], yards: [358, 552, 379, 462, 140, 598, 366, 228, 437, 439, 575, 365, 209, 432, 188, 393, 497, 445], total: 7063 },
    { name: "Blue", color: "blue", men: [72.3, 131], yards: [332, 524, 364, 433, 116, 580, 341, 199, 414, 412, 565, 353, 186, 384, 165, 374, 486, 424], total: 6652 },
    { name: "Blue/White", color: "combo", yards: [332, 524, 349, 433, 116, 558, 341, 176, 390, 412, 544, 353, 163, 384, 165, 329, 486, 424], total: 6479 },
    { name: "White", color: "white", men: [70.3, 128], yards: [320, 498, 349, 402, 96, 558, 319, 176, 390, 382, 544, 325, 163, 375, 142, 329, 465, 414], total: 6247 },
    { name: "White/Green", color: "combo", yards: [320, 498, 334, 402, 96, 424, 319, 151, 324, 382, 505, 325, 163, 345, 142, 329, 465, 392], total: 5916 },
    { name: "Green", color: "green", men: [68.0, 121], women: [73.7, 131], yards: [302, 484, 334, 375, 83, 424, 309, 151, 324, 352, 505, 290, 132, 345, 127, 309, 454, 392], total: 5692 },
    { name: "Green/Red", color: "combo", yards: [302, 484, 297, 338, 83, 424, 309, 151, 318, 335, 426, 290, 132, 303, 127, 289, 454, 298], total: 5360 },
    { name: "Red", color: "red", women: [70.4, 124], yards: [281, 419, 297, 338, 80, 415, 267, 83, 318, 335, 426, 278, 126, 303, 113, 289, 398, 298], total: 5064 },
  ],
};

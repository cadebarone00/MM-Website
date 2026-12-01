import type { CourseCard } from "../build-course-sql.ts";

/**
 * Pinehurst Resort, Pinehurst, NC: No. 5 from GolfPass. Par 72. The hole card is shorter than every rated length (Gold 6771 vs
 * 6828, Blue 6554 vs 6617 …), so no tee was rated at first; newest ratings added by name or length on 2026-11-30 (see note).
 */
export const course: CourseCard = {
  slug: "pinehurst-no-5-nc",
  name: "Pinehurst No. 5",
  city: "Pinehurst", state: "NC", timezone: "America/New_York", added: "2026-11-30",
  attribution: "Entered by The Maroon from the GolfPass scorecard page (looked up by Claude for the owner, 2026-11-30)",
  note: "Looked up 2026-11-30 (GolfPass). Men's handicaps; ratings by length/name match. Ratings 2026-11-30 (owner: use the newest data): newest published rating put on the matching tee (same name, or closest length) where the card's yardage is within about 1.5% of the rated length; the rest stay unrated.",
  par: [4, 5, 4, 4, 3, 4, 4, 4, 4, 4, 4, 3, 5, 3, 4, 5, 4, 4],
  strokeIndex: [7, 3, 15, 1, 17, 11, 13, 5, 9, 6, 16, 18, 2, 10, 8, 4, 12, 14],
  tees: [
    { name: "Gold", color: "gold", men: [73.1, 135], yards: [412, 494, 391, 417, 165, 405, 369, 427, 384, 368, 381, 186, 515, 184, 423, 502, 380, 368], total: 6771 },
    { name: "Blue", color: "blue", men: [72.0, 132], yards: [406, 489, 354, 395, 165, 405, 349, 417, 375, 359, 376, 181, 501, 176, 390, 494, 363, 359], total: 6554 },
    { name: "White", color: "white", men: [69.8, 126], women: [75.9, 136], yards: [377, 459, 327, 383, 154, 391, 324, 385, 366, 335, 323, 156, 466, 155, 369, 466, 346, 338], total: 6120 },
    { name: "Maples", color: "silver", yards: [337, 459, 327, 349, 154, 365, 324, 334, 366, 300, 323, 156, 433, 122, 369, 416, 346, 306], total: 5786 },
    { name: "Green", color: "green", men: [67.4, 119], women: [73.0, 129], yards: [337, 449, 312, 349, 130, 365, 313, 334, 357, 300, 310, 136, 433, 122, 348, 416, 325, 306], total: 5642 },
    { name: "Red", color: "red", men: [64.9, 112], women: [70.2, 121], yards: [314, 423, 290, 321, 108, 318, 285, 286, 317, 291, 287, 112, 409, 106, 318, 402, 301, 277], total: 5165 },
    { name: "Yellow", color: "yellow", yards: [224, 364, 290, 256, 108, 234, 285, 221, 287, 210, 238, 93, 339, 88, 268, 345, 241, 263], total: 4354 },
  ],
};

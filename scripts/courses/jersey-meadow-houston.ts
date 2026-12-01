import type { CourseCard } from "../build-course-sql.ts";

/**
 * Jersey Meadow Golf Course, Houston (Jersey Village), TX: GolfPass scorecard hole yardages. Par 70. The tee list (Black 6671,
 * Blue 6277, White 5640, Green 4931) doesn't match the hole card (Blue 6645, White 6249, Gold 5721, Green 4737), so no
 * tee is rated. The 3045-yard Fun tee is left off.
 */
export const course: CourseCard = {
  slug: "jersey-meadow-golf-course-houston-tx",
  name: "Jersey Meadow Golf Course",
  city: "Houston", state: "TX", timezone: "America/Chicago", added: "2026-11-30",
  attribution: "Entered by The Maroon from the GolfPass scorecard page (looked up by Claude for the owner, 2026-11-30)",
  note: "Looked up 2026-11-30 (GolfPass). Men's handicaps; ratings by length match; Fun tee left off. Ratings 2026-11-30 (owner: use the newest data): newest published rating put on the matching tee (same name, or closest length) where the card's yardage is within about 1.5% of the rated length; the rest stay unrated.",
  par: [4, 4, 4, 3, 4, 3, 5, 3, 4, 4, 3, 4, 5, 4, 4, 4, 4, 4],
  strokeIndex: [11, 9, 7, 15, 3, 17, 5, 13, 1, 4, 18, 14, 8, 6, 12, 16, 2, 10],
  tees: [
    { name: "Blue", color: "blue", men: [72.4, 129], yards: [428, 444, 410, 198, 390, 166, 520, 183, 400, 431, 186, 384, 515, 404, 415, 367, 421, 383], total: 6645 },
    { name: "White", color: "white", men: [70.3, 122], women: [75.6, 123], yards: [411, 422, 385, 172, 377, 151, 481, 172, 351, 416, 169, 369, 505, 388, 399, 342, 371, 368], total: 6249 },
    { name: "Gold", color: "gold", men: [67.5, 118], women: [72.2, 118], yards: [349, 396, 365, 145, 347, 141, 466, 152, 292, 389, 144, 348, 429, 376, 373, 318, 340, 351], total: 5721 },
    { name: "Green", color: "green", yards: [309, 323, 302, 109, 230, 107, 446, 105, 215, 294, 115, 301, 390, 338, 267, 259, 315, 312], total: 4737 },
  ],
};

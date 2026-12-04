import type { CourseCard } from "../build-course-sql.ts";

/**
 * Red Hawk Golf Club, Las Cruces, NM (Ken Dye, 2011): GolfPass scorecard. Par 72. Ratings by tee name from GolfPass, for slightly
 * older lengths (owner 2026-12-03: "use old ratings"): Black 7523, Red 6688, Blue 6068, White 5502 vs hole yardages 7575 /
 * 6765 / 6112 / 5616. White has only a women's rating; Gold (rated) has no hole yardages, so it's left off.
 */
export const course: CourseCard = {
  slug: "red-hawk-golf-club-las-cruces-nm",
  name: "Red Hawk Golf Club",
  city: "Las Cruces", state: "NM", timezone: "America/Denver", added: "2026-12-03",
  attribution: "Entered by The Maroon from the GolfPass scorecard page (looked up by Claude for the owner, 2026-12-03)",
  note: "Looked up 2026-12-03 (GolfPass). Men's handicaps. Ratings are for slightly older lengths (owner OK'd).",
  par: [4, 4, 3, 4, 5, 4, 3, 5, 4, 4, 5, 4, 3, 4, 5, 3, 4, 4],
  strokeIndex: [13, 11, 3, 5, 17, 9, 7, 15, 1, 14, 10, 8, 2, 18, 16, 12, 6, 4],
  tees: [
    { name: "Black", color: "black", men: [74.9, 133], yards: [425, 449, 247, 494, 606, 350, 177, 584, 477, 443, 600, 490, 201, 334, 556, 201, 477, 464], total: 7575 },
    { name: "Red", color: "red", men: [70.9, 126], yards: [388, 406, 208, 452, 553, 310, 147, 539, 436, 391, 526, 435, 176, 298, 505, 158, 422, 415], total: 6765 },
    { name: "Blue", color: "blue", men: [68.2, 124], women: [73.4, 133], yards: [356, 371, 172, 400, 506, 280, 120, 491, 398, 354, 485, 397, 154, 264, 467, 134, 381, 382], total: 6112 },
    { name: "White", color: "white", women: [70.0, 122], yards: [328, 336, 146, 374, 461, 259, 98, 448, 363, 316, 465, 371, 138, 249, 433, 120, 355, 356], total: 5616 },
  ],
};

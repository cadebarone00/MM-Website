import type { CourseCard } from "../build-course-sql.ts";

/**
 * Essex Fells Country Club, Essex Fells, NJ: GolfPass scorecard hole yardages. Par 70. Every tee is a little off its
 * rated length (Blue 6531 vs 6514, White 6163 vs 6135, Gold 5473 vs 5470, Red 5338 vs 5345), so no tee was rated at first; newest ratings added by name or length on 2026-11-30 (see note).
 */
export const course: CourseCard = {
  slug: "essex-fells-country-club-nj",
  name: "Essex Fells Country Club",
  city: "Essex Fells", state: "NJ", timezone: "America/New_York", added: "2026-11-30",
  attribution: "Entered by The Maroon from the GolfPass scorecard page (looked up by Claude for the owner, 2026-11-30)",
  note: "Looked up 2026-11-30 (GolfPass). Men's handicaps; ratings by name match. Ratings 2026-11-30 (owner: use the newest data): newest published rating put on the matching tee (same name, or closest length) where the card's yardage is within about 1.5% of the rated length; the rest stay unrated.",
  par: [5, 4, 3, 4, 4, 3, 4, 4, 4, 3, 5, 3, 4, 4, 4, 4, 4, 4],
  strokeIndex: [13, 9, 17, 5, 3, 15, 11, 1, 7, 12, 18, 16, 8, 6, 4, 2, 10, 14],
  tees: [
    { name: "Blue", color: "blue", men: [72.2, 137], yards: [519, 342, 181, 385, 400, 193, 377, 458, 347, 222, 508, 179, 378, 422, 453, 448, 363, 356], total: 6531 },
    { name: "Blue/White", color: "combo", yards: [503, 342, 181, 365, 400, 174, 377, 444, 347, 203, 485, 179, 378, 393, 445, 434, 363, 356], total: 6369 },
    { name: "White", color: "white", men: [70.1, 131], yards: [503, 317, 167, 365, 385, 174, 342, 444, 332, 203, 485, 157, 365, 393, 445, 434, 336, 316], total: 6163 },
    { name: "White/Gold", color: "combo", yards: [419, 317, 167, 305, 318, 174, 279, 423, 266, 203, 445, 157, 365, 332, 412, 426, 336, 278], total: 5622 },
    { name: "Gold", color: "gold", men: [67.2, 123], yards: [419, 259, 142, 305, 318, 159, 279, 423, 266, 187, 445, 152, 360, 332, 412, 426, 311, 278], total: 5473 },
    { name: "Red", color: "red", yards: [405, 257, 116, 300, 304, 141, 259, 420, 264, 175, 441, 149, 357, 330, 416, 425, 304, 275], total: 5338 },
  ],
};

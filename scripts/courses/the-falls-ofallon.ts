import type { CourseCard } from "../build-course-sql.ts";

/**
 * The Falls Golf Club, O'Fallon, MO: from the GolfPass scorecard (owner asked Claude to look it up, 2026-11-30). Par 71.
 * (The Falls in New Ulm, TX has closed.) Men's ratings for every tee; women's for Green and Red.
 */
export const course: CourseCard = {
  slug: "the-falls-golf-club-ofallon-mo",
  name: "The Falls Golf Club",
  city: "O'Fallon", state: "MO", timezone: "America/Chicago", added: "2026-11-30",
  attribution: "Entered by The Maroon from the GolfPass scorecard page (found by Claude for the owner, 2026-11-30)",
  note: "Looked up 2026-11-30 (GolfPass). Men's handicaps; men's ratings, women's for Green and Red.",
  par: [4, 4, 4, 3, 4, 5, 4, 3, 5, 4, 4, 3, 4, 3, 5, 4, 3, 5],
  strokeIndex: [13, 11, 5, 17, 3, 7, 1, 15, 9, 2, 4, 14, 10, 16, 6, 12, 18, 8],
  tees: [
    { name: "Gold", color: "gold", men: [72.0, 128], yards: [416, 412, 388, 178, 419, 524, 434, 193, 491, 380, 392, 181, 370, 184, 530, 342, 178, 511], total: 6523 },
    { name: "Blue", color: "blue", men: [69.9, 126], yards: [392, 389, 351, 160, 389, 488, 402, 173, 449, 364, 365, 165, 345, 160, 510, 330, 168, 500], total: 6100 },
    { name: "White", color: "white", men: [67.9, 121], yards: [372, 373, 340, 135, 365, 467, 369, 150, 434, 341, 338, 145, 311, 143, 483, 319, 150, 463], total: 5698 },
    { name: "Green", color: "green", men: [65.5, 108], women: [70.2, 121], yards: [325, 310, 302, 120, 334, 448, 325, 135, 430, 330, 300, 105, 305, 135, 421, 310, 140, 437], total: 5212 },
    { name: "Red", color: "red", men: [63.5, 105], women: [67.8, 114], yards: [319, 305, 268, 116, 310, 387, 315, 129, 361, 307, 288, 103, 254, 124, 362, 267, 114, 400], total: 4729 },
  ],
};

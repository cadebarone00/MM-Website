import type { CourseCard } from "../build-course-sql.ts";

/**
 * Oak Hills Country Club, San Antonio, TX: from the GolfPass scorecard (owner asked Claude to look it up, 2026-11-30).
 * Par 71. Oaks: hole yardages add to 6734 (the tee list says 6736). Acorn, Senior Tournament and Gold have no rating listed.
 */
export const course: CourseCard = {
  slug: "oak-hills-country-club-san-antonio-tx",
  name: "Oak Hills Country Club",
  city: "San Antonio", state: "TX", timezone: "America/Chicago", added: "2026-11-30",
  attribution: "Entered by The Maroon from the GolfPass scorecard page (found by Claude for the owner, 2026-11-30)",
  note: "Looked up 2026-11-30 (GolfPass). Men's handicaps and ratings; Oaks uses its hole yardages (6734); Acorn / Senior Tournament / Gold unrated.",
  par: [4, 3, 4, 4, 5, 4, 4, 4, 3, 5, 4, 4, 3, 4, 5, 4, 4, 3],
  strokeIndex: [9, 15, 3, 11, 5, 7, 1, 13, 17, 10, 2, 6, 16, 14, 4, 8, 12, 18],
  tees: [
    { name: "Tillinghast", color: "black", men: [74.3, 142], yards: [374, 178, 463, 424, 615, 368, 463, 311, 174, 504, 464, 485, 254, 329, 525, 380, 371, 204], total: 6886 },
    { name: "Oaks", color: "gold", men: [73.5, 139], yards: [374, 178, 447, 385, 615, 368, 447, 311, 174, 504, 464, 454, 214, 329, 523, 380, 371, 196], total: 6734 },
    { name: "Black", color: "black", men: [72.9, 137], yards: [351, 171, 447, 385, 595, 351, 447, 311, 159, 504, 458, 454, 214, 329, 523, 368, 361, 196], total: 6624 },
    { name: "Hills", color: "silver", men: [71.9, 135], yards: [334, 171, 421, 359, 595, 351, 432, 311, 143, 504, 417, 438, 182, 329, 523, 356, 346, 196], total: 6408 },
    { name: "Blue", color: "blue", men: [71.1, 134], yards: [334, 152, 421, 359, 571, 337, 432, 296, 143, 481, 417, 438, 182, 303, 497, 356, 346, 183], total: 6248 },
    { name: "Acorn", color: "white", yards: [319, 152, 383, 339, 571, 337, 402, 296, 128, 481, 375, 401, 162, 303, 497, 333, 320, 183], total: 5982 },
    { name: "Green", color: "green", men: [69.3, 126], yards: [319, 142, 383, 339, 527, 285, 402, 277, 128, 472, 375, 401, 162, 295, 485, 333, 320, 167], total: 5812 },
    { name: "Senior Tournament", color: "silver", yards: [319, 142, 383, 339, 527, 285, 352, 277, 128, 441, 375, 344, 162, 295, 485, 333, 320, 167], total: 5674 },
    { name: "Gold", color: "gold", yards: [304, 127, 323, 293, 472, 250, 352, 235, 100, 441, 343, 344, 138, 266, 460, 302, 270, 135], total: 5155 },
  ],
};

import type { CourseCard } from "../build-course-sql.ts";

/**
 * The Bandit Golf Club, New Braunfels, TX: from the GolfPass scorecard (owner asked Claude to look it up, 2026-11-30).
 * Par 71. The 6909-yard tee is "Black" on the hole card and "Gold" in the tee list: saved as Black.
 */
export const course: CourseCard = {
  slug: "the-bandit-golf-club-new-braunfels-tx",
  name: "The Bandit Golf Club",
  city: "New Braunfels", state: "TX", timezone: "America/Chicago", added: "2026-11-30",
  attribution: "Entered by The Maroon from the GolfPass scorecard page (found by Claude for the owner, 2026-11-30)",
  note: "Looked up 2026-11-30 (GolfPass). Men's handicaps; men's ratings, women's for Stone and Copper; 6909 tee named Black.",
  par: [4, 3, 4, 3, 4, 5, 4, 3, 5, 4, 3, 5, 4, 4, 3, 5, 4, 4],
  strokeIndex: [10, 18, 12, 14, 6, 8, 4, 16, 2, 9, 17, 5, 11, 3, 13, 1, 7, 15],
  tees: [
    { name: "Black", color: "black", men: [73.7, 134], yards: [417, 189, 468, 185, 369, 624, 424, 155, 533, 421, 241, 520, 341, 403, 209, 550, 401, 459], total: 6909 },
    { name: "Green", color: "green", men: [70.9, 128], yards: [399, 163, 425, 162, 322, 574, 407, 137, 491, 381, 214, 485, 317, 384, 188, 522, 379, 418], total: 6368 },
    { name: "Blue", color: "blue", men: [68.6, 124], yards: [336, 138, 406, 143, 309, 492, 388, 108, 452, 358, 199, 465, 295, 361, 168, 502, 355, 372], total: 5847 },
    { name: "Stone", color: "silver", men: [65.4, 110], women: [70.2, 121], yards: [306, 138, 366, 136, 260, 415, 349, 108, 352, 334, 163, 439, 295, 326, 141, 465, 333, 278], total: 5204 },
    { name: "Copper", color: "copper", men: [62.7, 105], women: [66.0, 113], yards: [296, 117, 292, 92, 200, 370, 285, 89, 326, 255, 104, 429, 276, 246, 100, 385, 268, 278], total: 4408 },
  ],
};

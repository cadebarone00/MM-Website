import type { CourseCard } from "../build-course-sql.ts";

/**
 * Cypresswood Golf Club, Cypress course, Spring, TX (Houston): GolfPass scorecard. Par 72. Every tee matches its rating.
 */
export const course: CourseCard = {
  slug: "cypresswood-cypress-spring-tx",
  name: "Cypresswood - Cypress",
  city: "Spring", state: "TX", timezone: "America/Chicago", added: "2026-11-30",
  attribution: "Entered by The Maroon from the GolfPass scorecard page (looked up by Claude for the owner, 2026-11-30)",
  note: "Looked up 2026-11-30 (GolfPass). Men's handicaps; men's ratings, women's for Silver.",
  par: [5, 4, 4, 4, 3, 4, 3, 5, 4, 4, 4, 4, 4, 3, 5, 3, 5, 4],
  strokeIndex: [3, 13, 11, 7, 15, 9, 17, 1, 5, 6, 10, 12, 14, 18, 2, 16, 4, 8],
  tees: [
    { name: "Blue", color: "blue", men: [72.8, 127], yards: [514, 396, 387, 426, 182, 417, 160, 563, 427, 416, 409, 388, 349, 149, 586, 193, 531, 413], total: 6906 },
    { name: "Forest", color: "green", men: [70.3, 120], yards: [485, 335, 326, 375, 155, 361, 137, 527, 352, 381, 368, 354, 320, 117, 546, 160, 490, 379], total: 6168 },
    { name: "Silver", color: "silver", men: [68.1, 116], women: [72.2, 126], yards: [456, 328, 297, 337, 119, 337, 137, 499, 321, 277, 315, 319, 320, 117, 515, 127, 461, 342], total: 5624 },
    { name: "Copper", color: "copper", men: [67.3, 114], yards: [401, 268, 257, 265, 79, 302, 83, 419, 284, 257, 296, 249, 295, 92, 445, 93, 375, 284], total: 4744 },
  ],
};

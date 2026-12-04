import type { CourseCard } from "../build-course-sql.ts";

/**
 * Horizon Golf Club (Horizon Golf & Conference Center), Horizon City, TX: GolfPass scorecard. Par 70. Ratings from GolfPass for an older
 * par-71 layout (owner 2026-12-03: "use old ratings"): Black 6760, Blue 6375, White 6028 vs hole yardages 6886 / 6433 /
 * 6043. Women's: Gold (W) 4931, par 70 = our Red (4752), by nearest length. Silver has no rating.
 */
export const course: CourseCard = {
  slug: "horizon-golf-club-horizon-city-tx",
  name: "Horizon Golf Club",
  city: "Horizon City", state: "TX", timezone: "America/Denver", added: "2026-12-03",
  attribution: "Entered by The Maroon from the GolfPass scorecard page (looked up by Claude for the owner, 2026-12-03)",
  note: "Looked up 2026-12-03 (GolfPass). Men's handicaps. Ratings are from an older layout (owner OK'd).",
  par: [4, 4, 3, 4, 4, 5, 4, 4, 3, 4, 4, 3, 4, 4, 4, 3, 4, 5],
  strokeIndex: [15, 1, 13, 3, 5, 7, 17, 9, 11, 6, 18, 14, 8, 2, 4, 16, 10, 12],
  tees: [
    { name: "Black", color: "black", men: [71.4, 122], yards: [337, 449, 201, 446, 432, 578, 410, 443, 196, 470, 338, 169, 372, 448, 476, 149, 440, 532], total: 6886 },
    { name: "Blue", color: "blue", men: [69.6, 118], yards: [331, 419, 187, 418, 406, 540, 348, 376, 188, 438, 327, 160, 361, 409, 455, 143, 410, 517], total: 6433 },
    { name: "White", color: "white", men: [67.7, 115], yards: [326, 384, 173, 369, 353, 514, 338, 343, 180, 408, 316, 152, 350, 391, 426, 137, 383, 500], total: 6043 },
    { name: "Silver", color: "silver", yards: [306, 351, 143, 331, 322, 425, 328, 311, 124, 362, 280, 144, 293, 319, 355, 114, 345, 456], total: 5309 },
    { name: "Red", color: "red", women: [67.3, 118], yards: [300, 328, 111, 301, 311, 390, 261, 237, 120, 357, 243, 136, 236, 282, 322, 105, 315, 397], total: 4752 },
  ],
};

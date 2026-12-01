import type { CourseCard } from "../build-course-sql.ts";

/**
 * Indian Wells Country Club, Indian Wells, CA (Palm Springs area), Cove course: GolfPass scorecard. Par 72. Every rated tee matches;
 * Gold/Silver and Silver have no rating.
 */
export const course: CourseCard = {
  slug: "indian-wells-country-club-cove-ca",
  name: "Indian Wells CC - Cove",
  city: "Indian Wells", state: "CA", timezone: "America/Los_Angeles", added: "2026-11-30",
  attribution: "Entered by The Maroon from the GolfPass scorecard page (looked up by Claude for the owner, 2026-11-30)",
  note: "Looked up 2026-11-30 (GolfPass). Men's handicaps; men's and women's ratings; Gold/Silver and Silver unrated.",
  par: [4, 5, 4, 3, 5, 3, 4, 4, 4, 4, 3, 5, 4, 4, 4, 4, 3, 5],
  strokeIndex: [16, 14, 2, 12, 8, 6, 18, 10, 4, 13, 17, 7, 3, 5, 9, 1, 15, 11],
  tees: [
    { name: "Black", color: "black", men: [71.8, 124], yards: [315, 478, 406, 196, 508, 228, 341, 365, 405, 340, 167, 548, 391, 405, 357, 415, 173, 499], total: 6537 },
    { name: "Black/White", color: "combo", men: [71.2, 122], yards: [315, 478, 386, 196, 491, 202, 341, 365, 386, 340, 167, 533, 381, 379, 350, 405, 173, 499], total: 6387 },
    { name: "White", color: "white", men: [70.4, 120], women: [76.3, 135], yards: [301, 462, 386, 163, 491, 202, 325, 351, 386, 315, 151, 533, 381, 379, 350, 405, 151, 472], total: 6204 },
    { name: "White/Gold", color: "combo", men: [68.8, 115], women: [74.2, 131], yards: [301, 434, 347, 163, 443, 161, 325, 351, 326, 315, 151, 505, 344, 338, 350, 359, 151, 454], total: 5818 },
    { name: "Gold", color: "gold", men: [67.5, 115], women: [72.9, 126], yards: [289, 434, 347, 141, 443, 161, 301, 322, 326, 277, 138, 505, 344, 338, 338, 359, 123, 454], total: 5640 },
    { name: "Gold/Silver", color: "combo", yards: [289, 364, 278, 141, 385, 121, 301, 322, 326, 277, 115, 445, 283, 304, 338, 265, 123, 380], total: 5057 },
    { name: "Silver", color: "silver", yards: [289, 364, 278, 104, 385, 121, 255, 261, 290, 277, 115, 445, 283, 304, 284, 265, 123, 380], total: 4823 },
  ],
};

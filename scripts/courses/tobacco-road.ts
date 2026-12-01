import type { CourseCard } from "../build-course-sql.ts";

/**
 * Tobacco Road Golf Club, Sanford, NC: GolfPass scorecard. Par 71. Every tee matches its rating; Disc/Plow has none.
 */
export const course: CourseCard = {
  slug: "tobacco-road-golf-club-sanford-nc",
  name: "Tobacco Road Golf Club",
  city: "Sanford", state: "NC", timezone: "America/New_York", added: "2026-11-30",
  attribution: "Entered by The Maroon from the GolfPass scorecard page (looked up by Claude for the owner, 2026-11-30)",
  note: "Looked up 2026-11-30 (GolfPass). Men's handicaps; men's and women's ratings; Disc/Plow unrated.",
  par: [5, 4, 3, 5, 4, 3, 4, 3, 4, 4, 5, 4, 5, 3, 4, 4, 3, 4],
  strokeIndex: [3, 11, 17, 9, 15, 13, 7, 5, 1, 6, 10, 14, 2, 8, 12, 16, 18, 4],
  tees: [
    { name: "Ripper", color: "black", men: [72.5, 145], yards: [558, 392, 152, 535, 333, 148, 411, 178, 427, 441, 531, 419, 573, 194, 365, 326, 142, 432], total: 6557 },
    { name: "Disc", color: "blue", men: [71.3, 143], yards: [547, 377, 147, 507, 322, 143, 401, 173, 415, 421, 511, 412, 536, 178, 358, 321, 134, 414], total: 6317 },
    { name: "Disc/Plow", color: "combo", yards: [521, 344, 147, 507, 322, 143, 383, 173, 394, 398, 511, 380, 497, 178, 358, 281, 134, 369], total: 6040 },
    { name: "Plow", color: "white", men: [69.4, 132], women: [75.7, 145], yards: [521, 344, 125, 478, 315, 133, 383, 152, 394, 398, 486, 380, 497, 152, 351, 281, 127, 369], total: 5886 },
    { name: "Points", color: "gold", men: [66.9, 125], women: [71.7, 136], yards: [478, 301, 112, 466, 309, 107, 353, 142, 364, 365, 361, 347, 455, 111, 311, 266, 102, 352], total: 5302 },
    { name: "Cultivator", color: "green", men: [62.6, 117], women: [67.0, 118], yards: [315, 280, 91, 368, 297, 107, 248, 132, 269, 242, 290, 291, 429, 96, 267, 248, 84, 242], total: 4296 },
  ],
};

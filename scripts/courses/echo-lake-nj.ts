import type { CourseCard } from "../build-course-sql.ts";

/**
 * Echo Lake Country Club, Westfield, NJ: GolfPass scorecard. Par 71. Every tee matches its rating (Faxon: women's).
 */
export const course: CourseCard = {
  slug: "echo-lake-country-club-westfield-nj",
  name: "Echo Lake Country Club",
  city: "Westfield", state: "NJ", timezone: "America/New_York", added: "2026-11-30",
  attribution: "Entered by The Maroon from the GolfPass scorecard page (looked up by Claude for the owner, 2026-11-30)",
  note: "Looked up 2026-11-30 (GolfPass). Men's handicaps; men's ratings, women's for White and Faxon.",
  par: [4, 5, 3, 4, 4, 4, 3, 4, 4, 4, 5, 5, 4, 3, 4, 4, 3, 4],
  strokeIndex: [13, 11, 17, 5, 3, 1, 15, 9, 7, 10, 6, 8, 4, 12, 2, 16, 18, 14],
  tees: [
    { name: "Championship", color: "black", men: [74.3, 132], yards: [393, 500, 140, 478, 395, 422, 172, 427, 443, 425, 546, 582, 457, 241, 458, 425, 184, 428], total: 7116 },
    { name: "Jones", color: "blue", men: [73.2, 130], yards: [393, 500, 140, 440, 395, 422, 172, 427, 403, 425, 536, 582, 417, 203, 433, 425, 164, 428], total: 6905 },
    { name: "Echo Lake", color: "green", men: [71.5, 128], yards: [377, 490, 130, 440, 369, 375, 148, 383, 403, 386, 536, 538, 417, 203, 433, 380, 164, 398], total: 6570 },
    { name: "Ross", color: "silver", men: [69.5, 124], yards: [352, 478, 120, 415, 349, 350, 138, 370, 376, 365, 504, 509, 390, 181, 385, 337, 144, 387], total: 6150 },
    { name: "White", color: "white", men: [67.4, 120], women: [73.6, 128], yards: [342, 468, 115, 362, 333, 334, 128, 324, 366, 351, 496, 438, 345, 169, 355, 327, 125, 365], total: 5743 },
    { name: "Faxon", color: "red", women: [71.7, 127], yards: [288, 395, 92, 332, 281, 327, 110, 314, 332, 303, 421, 426, 334, 151, 345, 300, 118, 353], total: 5222 },
  ],
};

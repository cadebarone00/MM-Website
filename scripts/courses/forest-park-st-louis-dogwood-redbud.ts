import type { CourseCard } from "../build-course-sql.ts";

/**
 * Forest Park, St. Louis, MO (27 holes: Dogwood, Redbud, Hawthorn): Dogwood/Redbud = the Dogwood nine then the
 * Redbud nine, from the two GolfPass nine-hole cards (their 18-hole totals match: 6314 / 5754 / 5141 / 4431). No ratings
 * or 18-hole handicaps are listed. Hawthorn's card wasn't found, so the Hawthorn pairings aren't added.
 */
export const course: CourseCard = {
  slug: "forest-park-st-louis-dogwood-redbud",
  name: "Forest Park - Dogwood/Redbud (St. Louis)",
  city: "St. Louis", state: "MO", timezone: "America/Chicago", added: "2026-11-30",
  attribution: "Entered by The Maroon from the GolfPass scorecard page (looked up by Claude for the owner, 2026-11-30)",
  note: "Looked up 2026-11-30 (GolfPass, two nines). No ratings or handicap row listed; Hawthorn nine not found.",
  par: [5, 3, 4, 4, 3, 4, 4, 3, 5, 4, 4, 3, 4, 5, 3, 4, 4, 4],
  tees: [
    { name: "Black", color: "black", yards: [507, 201, 331, 351, 178, 370, 438, 131, 633, 357, 416, 171, 395, 524, 205, 430, 347, 329], total: 6314 },
    { name: "Yellow", color: "yellow", yards: [473, 167, 300, 301, 134, 355, 384, 117, 569, 316, 385, 149, 361, 510, 189, 413, 331, 300], total: 5754 },
    { name: "Blue", color: "blue", yards: [437, 144, 270, 275, 120, 298, 326, 102, 495, 295, 363, 121, 338, 467, 154, 372, 298, 266], total: 5141 },
    { name: "White", color: "white", yards: [371, 118, 241, 225, 104, 220, 307, 85, 452, 252, 285, 103, 309, 419, 105, 333, 257, 245], total: 4431 },
  ],
};

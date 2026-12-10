import type { CourseCard } from "../build-course-sql.ts";

/**
 * Pinehurst Resort, Pinehurst, NC: The Cradle (Gil Hanse, 2017), the 9-hole par-3 short course. One tee; no rating
 * (GolfPass and Pinehurst's own page agree on every hole).
 */
export const course: CourseCard = {
  slug: "pinehurst-the-cradle-nc",
  name: "Pinehurst The Cradle",
  city: "Pinehurst", state: "NC", timezone: "America/New_York", added: "2026-12-09",
  attribution: "Entered by The Maroon from Pinehurst's course page and the GolfPass scorecard page (looked up by Claude for the owner, 2026-12-09)",
  note: "Looked up 2026-12-09 (Pinehurst + GolfPass). 9 holes, par 27, one tee, unrated.",
  par: [3, 3, 3, 3, 3, 3, 3, 3, 3],
  strokeIndex: [1, 5, 3, 6, 2, 7, 8, 4, 9],
  tees: [
    { name: "The Cradle", color: "white", yards: [113, 85, 66, 127, 56, 58, 92, 80, 112], total: 789 },
  ],
};

import type { CourseCard } from "../build-course-sql.ts";

/**
 * Montclair Golf Club (36 holes as four nines), West Orange, NJ: 1st/2nd = the First nine then the Second nine, from
 * GolfPass's nine-hole cards. No ratings or 18-hole handicap row listed for this pairing.
 */
export const course: CourseCard = {
  slug: "montclair-golf-club-first-second-nj",
  name: "Montclair Golf Club - 1st/2nd Nines",
  city: "West Orange", state: "NJ", timezone: "America/New_York", added: "2026-11-30",
  attribution: "Entered by The Maroon from the GolfPass scorecard page (looked up by Claude for the owner, 2026-11-30)",
  note: "Looked up 2026-11-30 (GolfPass nine-hole cards). No ratings or handicap row listed.",
  par: [4, 4, 4, 4, 3, 5, 4, 3, 4, 5, 3, 4, 4, 3, 4, 4, 4, 4],
  tees: [
    { name: "Blue", color: "blue", yards: [387, 386, 410, 420, 165, 557, 326, 157, 416, 568, 158, 473, 358, 200, 437, 371, 321, 394], total: 6504 },
    { name: "Blue/White", color: "combo", yards: [361, 386, 397, 411, 165, 557, 315, 157, 396, 565, 158, 440, 354, 190, 437, 371, 321, 386], total: 6367 },
    { name: "White", color: "white", yards: [361, 365, 397, 411, 154, 529, 315, 146, 396, 565, 144, 440, 354, 190, 425, 368, 315, 386], total: 6261 },
    { name: "Green", color: "green", yards: [342, 352, 351, 402, 148, 445, 263, 124, 372, 510, 133, 415, 348, 155, 370, 283, 307, 365], total: 5685 },
    { name: "Green/Silver", color: "combo", yards: [342, 325, 351, 355, 105, 445, 263, 124, 372, 510, 94, 363, 297, 155, 370, 283, 240, 365], total: 5359 },
    { name: "Silver", color: "silver", yards: [315, 325, 351, 355, 105, 405, 260, 124, 330, 462, 94, 363, 297, 148, 281, 283, 240, 305], total: 5043 },
  ],
};

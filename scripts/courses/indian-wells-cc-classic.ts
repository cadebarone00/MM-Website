import type { CourseCard } from "../build-course-sql.ts";

/**
 * Indian Wells Country Club, Indian Wells, CA (Palm Springs area), Classic course: GolfPass scorecard. Par 72. Ratings matched by length:
 * White/Gold = the list's White/Red Combo (5819), Gold = its Red (5665). Women's ratings are for a par 73, so not stored.
 */
export const course: CourseCard = {
  slug: "indian-wells-country-club-classic-ca",
  name: "Indian Wells CC - Classic",
  city: "Indian Wells", state: "CA", timezone: "America/Los_Angeles", added: "2026-11-30",
  attribution: "Entered by The Maroon from the GolfPass scorecard page (looked up by Claude for the owner, 2026-11-30)",
  note: "Looked up 2026-11-30 (GolfPass). Men's handicaps and ratings, matched by length; combos and Silver unrated.",
  par: [4, 4, 4, 3, 5, 3, 4, 5, 4, 4, 4, 4, 3, 5, 3, 4, 4, 5],
  strokeIndex: [6, 14, 2, 12, 8, 18, 16, 10, 4, 1, 3, 13, 7, 17, 15, 9, 5, 11],
  tees: [
    { name: "Black", color: "black", men: [71.6, 129], yards: [388, 355, 382, 162, 517, 140, 338, 515, 398, 446, 398, 343, 197, 483, 163, 354, 398, 501], total: 6478 },
    { name: "Black/White", color: "combo", yards: [373, 355, 373, 162, 517, 140, 338, 498, 379, 426, 369, 343, 173, 483, 163, 331, 381, 501], total: 6305 },
    { name: "White", color: "white", men: [69.8, 126], yards: [373, 337, 373, 145, 491, 128, 326, 498, 379, 426, 369, 315, 173, 438, 133, 331, 381, 479], total: 6095 },
    { name: "White/Gold", color: "combo", men: [68.5, 122], yards: [360, 337, 356, 145, 464, 128, 326, 481, 354, 412, 320, 315, 151, 438, 133, 331, 367, 401], total: 5819 },
    { name: "Gold", color: "gold", men: [67.8, 119], yards: [360, 319, 356, 117, 464, 113, 305, 481, 354, 412, 320, 299, 151, 414, 115, 317, 367, 401], total: 5665 },
    { name: "Gold/Silver", color: "combo", yards: [277, 319, 290, 117, 415, 113, 305, 405, 354, 412, 320, 299, 123, 414, 115, 317, 320, 401], total: 5316 },
    { name: "Silver", color: "silver", yards: [277, 255, 290, 117, 415, 83, 245, 405, 282, 331, 240, 250, 123, 414, 106, 253, 320, 401], total: 4807 },
  ],
};

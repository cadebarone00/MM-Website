import type { CourseCard } from "../build-course-sql.ts";

/**
 * Pine Needles Lodge & Golf Club, Southern Pines, NC: GolfPass scorecard. Par 71. The hole card doesn't match the rated
 * lengths (Medal 7025 vs 7015, Ross 6450 vs 6436 …), so no tee was rated at first; newest ratings added by name or length on 2026-11-30 (see note).
 */
export const course: CourseCard = {
  slug: "pine-needles-southern-pines-nc",
  name: "Pine Needles",
  city: "Southern Pines", state: "NC", timezone: "America/New_York", added: "2026-11-30",
  attribution: "Entered by The Maroon from the GolfPass scorecard page (looked up by Claude for the owner, 2026-11-30)",
  note: "Looked up 2026-11-30 (GolfPass). Men's handicaps; ratings by length/name match. Ratings 2026-11-30 (owner: use the newest data): newest published rating put on the matching tee (same name, or closest length) where the card's yardage is within about 1.5% of the rated length; the rest stay unrated.",
  par: [5, 4, 3, 4, 3, 4, 4, 4, 4, 5, 4, 4, 3, 4, 5, 3, 4, 4],
  strokeIndex: [11, 5, 17, 9, 7, 1, 3, 15, 13, 4, 12, 14, 16, 2, 6, 18, 8, 10],
  tees: [
    { name: "Medal", color: "black", men: [73.5, 135], yards: [505, 475, 145, 400, 220, 455, 450, 365, 380, 525, 415, 435, 210, 450, 535, 180, 460, 420], total: 7025 },
    { name: "Ross", color: "blue", men: [70.6, 126], yards: [485, 440, 135, 385, 180, 410, 405, 355, 370, 480, 375, 350, 185, 400, 485, 170, 440, 400], total: 6450 },
    { name: "Regular", color: "white", men: [68.5, 120], yards: [470, 435, 125, 335, 170, 375, 365, 320, 350, 460, 345, 325, 160, 395, 465, 165, 415, 375], total: 6050 },
    { name: "Executive", color: "gold", men: [66.8, 115], yards: [455, 410, 115, 315, 120, 315, 345, 300, 260, 440, 315, 310, 135, 375, 455, 130, 370, 330], total: 5495 },
    { name: "Forward", color: "red", women: [68.6, 119], yards: [420, 375, 110, 265, 115, 305, 315, 290, 250, 350, 290, 250, 125, 335, 395, 120, 330, 300], total: 4940 },
  ],
};

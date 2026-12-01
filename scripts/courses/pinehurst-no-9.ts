import type { CourseCard } from "../build-course-sql.ts";

/**
 * Pinehurst Resort, Pinehurst, NC: No. 9 from GolfPass. Par 72. The hole card doesn't match the rated lengths (Gold 7139 vs
 * 7118, Blue 6655 vs 6601 …), so no tee was rated at first; newest ratings added by name or length on 2026-11-30 (see note).
 */
export const course: CourseCard = {
  slug: "pinehurst-no-9-nc",
  name: "Pinehurst No. 9",
  city: "Pinehurst", state: "NC", timezone: "America/New_York", added: "2026-11-30",
  attribution: "Entered by The Maroon from the GolfPass scorecard page (looked up by Claude for the owner, 2026-11-30)",
  note: "Looked up 2026-11-30 (GolfPass). Men's handicaps; ratings by length/name match. Ratings 2026-11-30 (owner: use the newest data): newest published rating put on the matching tee (same name, or closest length) where the card's yardage is within about 1.5% of the rated length; the rest stay unrated.",
  par: [4, 3, 4, 5, 4, 4, 4, 5, 3, 5, 4, 3, 4, 4, 5, 4, 3, 4],
  strokeIndex: [5, 13, 7, 1, 3, 11, 9, 15, 17, 10, 14, 18, 6, 2, 12, 8, 16, 4],
  tees: [
    { name: "Gold", color: "gold", men: [74.2, 135], yards: [419, 190, 405, 575, 435, 425, 420, 535, 175, 515, 425, 180, 435, 415, 550, 360, 220, 460], total: 7139 },
    { name: "Gold/Blue", color: "combo", yards: [419, 180, 405, 575, 395, 415, 420, 535, 160, 485, 425, 160, 395, 415, 535, 325, 220, 460], total: 6924 },
    { name: "Blue", color: "blue", men: [71.6, 134], yards: [390, 180, 365, 545, 395, 415, 375, 505, 160, 485, 390, 160, 395, 400, 535, 325, 195, 440], total: 6655 },
    { name: "Blue/White", color: "combo", yards: [370, 165, 365, 545, 375, 415, 375, 490, 140, 455, 390, 145, 355, 400, 535, 280, 195, 440], total: 6435 },
    { name: "White", color: "white", men: [69.6, 125], yards: [370, 165, 325, 530, 375, 390, 355, 490, 140, 455, 340, 145, 355, 375, 500, 280, 175, 415], total: 6180 },
    { name: "White/Green", color: "combo", yards: [305, 165, 325, 500, 340, 390, 355, 490, 120, 420, 340, 145, 355, 335, 500, 280, 155, 385], total: 5905 },
    { name: "Green", color: "green", yards: [305, 135, 305, 500, 340, 365, 325, 455, 120, 420, 315, 130, 325, 335, 480, 250, 155, 385], total: 5645 },
    { name: "Green/Red", color: "combo", yards: [305, 105, 305, 500, 265, 315, 250, 455, 120, 360, 315, 130, 325, 315, 480, 250, 140, 340], total: 5275 },
    { name: "Red", color: "red", yards: [270, 105, 265, 415, 265, 315, 250, 385, 90, 360, 290, 100, 280, 315, 405, 200, 140, 340], total: 4790 },
    { name: "Red/Yellow", color: "combo", yards: [270, 105, 265, 275, 265, 315, 220, 305, 90, 275, 290, 100, 215, 315, 300, 200, 140, 250], total: 4195 },
    { name: "Yellow", color: "yellow", men: [59.5, 97], women: [61.9, 101], yards: [230, 100, 220, 275, 205, 220, 220, 305, 90, 275, 230, 100, 215, 210, 300, 150, 140, 250], total: 3735 },
  ],
};
